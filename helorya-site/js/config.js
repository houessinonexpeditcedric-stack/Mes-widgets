/* HELORYA SERVICES — tous les réglages sont ici.
   Seule la clé "anon public" de Supabase va dans ce fichier. JAMAIS la clé service_role. */
window.HELORYA_CONFIG = {
  SUPABASE_URL: "https://gzkyibitwgyvnfscjjpc.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_6NYi0waaqm5koCbqkdUGDA__uvKCmJ5",
  ADMIN_EMAIL: "jasminelawson489@gmail.com", // doit être identique à celui du script SQL
  SITE_URL: "https://heloryaservices.com",
  QUOTE_URL: "https://heloryaservices.com/devis", // page de devis HELORYA (remplacer par l'adresse réelle)
  // Taux indicatifs pour l'affichage « ≈ € / FCFA » (1 € = 655,957 FCFA est fixe). Ajuster USD_EUR de temps en temps.
  USD_EUR: 0.92,
  EUR_XOF: 655.957,
  // Moyens de paiement montrés au CLIENT seulement, dans son espace, après approbation du devis.
  // Remplir avec les vrais numéros (laisser vide tant qu'ils ne sont pas confirmés).
  PAYMENT: {
    momo: [
      { op: "Celtiis Cash", number: "+229 01 44 13 01 62", name: "Gaëlle Lawson" },
      { op: "MTN MoMo", number: "", name: "" },
      { op: "Moov Money", number: "", name: "" }
    ],
    bank: { bank: "", holder: "", iban: "", bic: "" },
    note: ""
  },
  // Informations du vendeur, imprimées sur les factures. Compléter dès l'immatriculation.
  COMPANY: { name: "HELORYA SERVICES", owner: "Gaëlle Lawson", address: "Cotonou, Bénin", vatNote: "", ifu: "", rccm: "", email: "jasminelawson838@gmail.com" },
  MAX_FILES: 5,
  MAX_FILE_MB: 10
};
