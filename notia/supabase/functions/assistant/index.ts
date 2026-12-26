// Fonction Edge « assistant » : répond aux questions d'aide sur l'école et l'application (IA).
// Secrets à définir dans Supabase > Edge Functions > Secrets :
//   ANTHROPIC_API_KEY (clé API Anthropic)  — facultatifs : ASSISTANT_MODEL (défaut claude-haiku-5-5), ASSISTANT_LIMIT (questions par personne et par jour, défaut 30).
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement. Laisser « Verify JWT » ACTIVÉ : seules les personnes connectées peuvent poser une question.
// L'assistant ne reçoit AUCUNE note ni donnée personnelle : seulement la question, les derniers messages de la conversation,
// les informations publiques de l'école et le guide d'utilisation ci-dessous. Les questions ne sont pas enregistrées.
const BASE = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const AKEY = Deno.env.get("ANTHROPIC_API_KEY");
const MODEL = Deno.env.get("ASSISTANT_MODEL") || "claude-haiku-5-5";
const LIMIT = parseInt(Deno.env.get("ASSISTANT_LIMIT") || "30");

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const rest = (p: string, init?: RequestInit) => fetch(BASE + "/rest/v1/" + p, { ...init, headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", ...((init && init.headers) || {}) } });

const GUIDE = `GUIDE D'UTILISATION DE L'APPLICATION (Campus de l'école)
Rôles : Étudiant, Enseignant, Direction, RH, Service commercial, Autre personnel. Une personne du personnel peut recevoir des « droits étendus » de la Direction.
ÉTUDIANT
- Notes : menu « Notes » ; seules les notes publiées par les enseignants sont visibles, avec la moyenne par matière et générale.
- Relevé de notes officiel : disponible dans « Mes documents officiels » après validation par la Direction ; PDF avec numéro et QR code.
- Attestation d'inscription / de scolarité : émise par l'administration (Direction, RH ou commercial) ; elle apparaît ensuite dans « Mes documents officiels ». En cas de besoin, écrire via la Messagerie.
- Emploi du temps : menu « Emploi du temps ». Présence : l'enseignant ouvre un appel, l'étudiant signe (émargement) depuis l'application.
- Matières évaluées par compétences : pas de note chiffrée mais un niveau (« Notion maîtrisée », « Notion partiellement maîtrisée », « Notion non maîtrisée ») ; ces matières ne comptent pas dans la moyenne générale.
- Mes réalisations : l'étudiant dépose ses travaux (photos ou PDF) avec un titre et la matière ; l'enseignant de la matière et la Direction les voient et peuvent laisser un commentaire.
- Signer sa présence : l'enseignant lance la signature et affiche un code à 4 chiffres (avec un QR code) qui change toutes les 30 secondes ; l'étudiant saisit le code ou scanne le QR code, puis signe avec le doigt. Sa position est comparée à celle de l'école : une signature faite loin de l'école est marquée « à vérifier » pour l'enseignant, qui peut la confirmer ou la retirer.
- Cours et documents de l'école : menus « Cours » et « Documents ». Messagerie : écrire à la Direction ou à ses enseignants.
- Profil : photo, mot de passe, notifications. Installer l'application : « Ajouter à l'écran d'accueil » (iPhone : depuis Safari, iOS 16.4 minimum pour les notifications).
- Vérifier un document : scanner le QR code du PDF ; la page publique de vérification indique s'il est authentique et affiche les chiffres officiels. Un document modifié peut être contrôlé en déposant le PDF ou une photo sur cette page.
ENSEIGNANT : réalisations des étudiants de ses matières (voir et commenter), saisie des notes de ses matières (publier les notes pour que les étudiants les voient), appréciations par matière et appréciation générale, appel/émargement, cours, messagerie.
DIRECTION : utilisateurs et droits, matières, notes, validation des relevés, années scolaires (clôture), paramètres de l'école, cachet et signature, documents officiels émis, page « Tous les dossiers » (filtres par classe, année, mode, sexe, documents manquants), conventions de stage et d'alternance, historique.
RH / COMMERCIAL / AUTRE : attestations d'inscription, annuaire, documents, dossiers étudiants (commercial), conventions si le droit leur est accordé.
CONVENTIONS : depuis le dossier d'un étudiant ou la page « Tous les dossiers » > « Générer » ; on peut reprendre une entreprise déjà utilisée ; un aperçu est possible avant de générer.
Les documents ont le nom de l'école en filigrane. Les modèles vierges et exemples remplis sont dans « Modèles et exemples de documents ».`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ error: "Méthode non autorisée" }, 405);
  if (!AKEY) return out({ error: "L'assistant n'est pas encore activé (clé API manquante)." }, 503);
  // 1. Qui pose la question ? (le JWT est déjà vérifié par Supabase ; on récupère l'identifiant)
  const ur = await fetch(BASE + "/auth/v1/user", { headers: { apikey: KEY, Authorization: req.headers.get("Authorization") || "" } });
  if (!ur.ok) return out({ error: "Connexion requise." }, 401);
  const uid = (await ur.json()).id as string;
  if (!uid) return out({ error: "Connexion requise." }, 401);
  // 2. Corps de la requête : on garde au plus les 8 derniers messages, texte seulement
  let body: any;
  try { body = await req.json(); } catch (_) { return out({ error: "Requête invalide." }, 400); }
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-8)
    .map((m: any) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 1000) }))
    .filter((m: any) => m.content.trim());
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return out({ error: "Question vide." }, 400);
  // 3. Limite par personne et par jour
  const day = new Date().toISOString().slice(0, 10);
  const ur2 = await rest(`assistant_usage?select=n&user_id=eq.${uid}&day=eq.${day}`);
  const used = ur2.ok ? ((await ur2.json())[0]?.n || 0) : 0;
  if (used >= LIMIT) return out({ error: `Limite atteinte : ${LIMIT} questions par jour. Réessayez demain ou écrivez à l'école.` }, 429);
  await rest("assistant_usage?on_conflict=user_id,day", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ user_id: uid, day, n: used + 1 }) });
  // 4. Informations publiques de l'école
  let ecole = "";
  try {
    const sr = await rest("settings?select=data&key=eq.main&is_public=eq.true");
    const d = (await sr.json())[0]?.data || {};
    ecole = [`Nom : ${d.nom || ""}`, d.slogan && `Slogan : ${d.slogan}`, d.description && `Présentation : ${d.description}`, d.adresse && `Adresse : ${d.adresse}`, d.tel && `Téléphone : ${d.tel}`, d.email && `Courriel : ${d.email}`, Array.isArray(d.formations) && d.formations.length && `Formations : ${d.formations.join(" ; ")}`].filter(Boolean).join("\n");
  } catch (_) { /* on répond sans ces informations */ }
  const system = `Tu es l'assistant d'aide du campus numérique d'une école. Tu réponds en français, simplement, en phrases courtes (5 phrases au plus, étapes numérotées si utile), sur : l'utilisation de l'application et les informations publiques de l'école.
LIENS : quand la réponse concerne une page de l'application (notamment pour toute question personnelle : notes, relevé, emploi du temps, documents, présence, messagerie…), ajoute à la fin le lien correspondant sous la forme [[clé]], une clé par lien, 2 liens au plus. Clés possibles : notes (notes, saisie des notes), releve (relevé de notes), planning (emploi du temps), presence (présence, appel), cours, docs (documents, attestations reçues), messages (messagerie), profil (mon profil, mot de passe, photo), attestations (émission d'attestations, personnel), dossiers (tous les dossiers, personnel), validation (validation des relevés, direction), users (utilisateurs). N'utilise aucune autre forme de lien ni d'adresse.
POUR LES QUESTIONS PERSONNELLES (« quelle est ma moyenne ? », « ai-je une absence ? », « quand est mon prochain cours ? ») : ne réponds pas toi-même ; indique brièvement la page de l'application où se trouve l'information et ajoute le lien [[clé]] de cette page.
RÈGLES : tu n'as accès à AUCUNE donnée personnelle (notes, moyennes, dossiers, emploi du temps de quelqu'un) : si on te la demande, explique où la trouver dans l'application. Ne demande jamais de mot de passe ni de donnée personnelle. Si tu ne sais pas ou si la question sort du cadre (décisions de jury, situation personnelle, questions juridiques), dis-le et renvoie vers la Direction ou la messagerie de l'application ; n'invente jamais d'information, de date, de tarif ou de règle.
INFORMATIONS PUBLIQUES DE L'ÉCOLE :\n${ecole || "(non renseignées)"}\n\n${GUIDE}`;
  // 5. Appel au modèle
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": AKEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 500, system, messages: msgs }),
  });
  if (!r.ok) return out({ error: "L'assistant est momentanément indisponible. Réessayez plus tard." }, 502);
  const j = await r.json();
  const reply = (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n").trim();
  return out({ reply: reply || "Je n'ai pas de réponse. Contactez l'école.", left: Math.max(0, LIMIT - used - 1) });
});
