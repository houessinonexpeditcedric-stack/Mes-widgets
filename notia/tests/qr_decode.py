#!/usr/bin/env python3
"""Lit le QR code d'un PDF (dernière page) et affiche son contenu. Usage : python3 tests/qr_decode.py fichier.pdf"""
import sys,subprocess,glob,os,tempfile
import cv2
pdf=sys.argv[1];d=tempfile.mkdtemp()
subprocess.run(['pdftoppm','-r','220','-png',pdf,d+'/p'],check=True)
pages=sorted(glob.glob(d+'/p*.png'))
img=cv2.imread(pages[-1])
h=img.shape[0]
crop=img[int(h*0.70):,:int(img.shape[1]*0.45)]   # bas de page, côté gauche
val,_,_=cv2.QRCodeDetector().detectAndDecode(crop)
print(val)
