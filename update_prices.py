#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""
Skylife Crypto - Pomocný skript pro nahrávání cen do Firebase.
Tento skript můžete integrovat do svého těžebního skriptu nebo ho spouštět
periodicky (např. pomocí Plánovače úloh ve Windows nebo Cronu v Linuxu).

Jak to funguje:
Skript odešle POST požadavek přímo na veřejné REST API Firebase Firestore.
Díky tomu nepotřebujete žádné složité knihovny jako `firebase-admin` ani
privátní klíče (které by se mohly omylem dostat na veřejný GitHub).

Požadavky:
pip install requests
"""

import sys
import time
from datetime import datetime
import requests

# ==============================================================================
# NASTAVENÍ (Zde vyplňte ID svého projektu ve Firebase)
# ==============================================================================
FIREBASE_PROJECT_ID = "skylife-crypto"  # Stejné Project ID jako v config.js
# ==============================================================================


def send_price_to_firebase(crypto_symbol, price):
    """
    Odešle aktuální cenu kryptoměny do Firebase Firestore databáze.
    """
    if FIREBASE_PROJECT_ID == "VAS_PROJECT_ID":
        print("[!] CHYBA: Musíte vyplnit FIREBASE_PROJECT_ID v update_prices.py na řádku 22!")
        return False

    url = f"https://firestore.googleapis.com/v1/projects/{FIREBASE_PROJECT_ID}/databases/(default)/documents/prices"
    
    # Formátování dat pro Firestore REST API
    # Firestore REST API vyžaduje striktní definici typů pro každé pole
    payload = {
        "fields": {
            "crypto": {
                "stringValue": str(crypto_symbol).upper()
            },
            "price": {
                "doubleValue": float(price)
            },
            "timestamp": {
                "timestampValue": datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
            }
        }
    }

    try:
        print(f"[i] Odesílám cenu pro {crypto_symbol}: ${price} ...")
        response = requests.post(url, json=payload, timeout=10)
        
        if response.status_code == 200:
            print(f"[+] ÚSPĚCH: Cena pro {crypto_symbol} uložena do Firebase.")
            return True
        else:
            print(f"[-] CHYBA při odesílání: Status kód {response.status_code}")
            print(response.text)
            print("[i] Ujistěte se, že máte ve Firebase zapnutou databázi Cloud Firestore")
            print("    a že máte v pravidlech (Rules) povolený zápis (Write).")
            print("    Příklad pravidel pro testování:")
            print("    rules_version = '2';")
            print("    service cloud.firestore {")
            print("      match /databases/{database}/documents {")
            print("        match /{document=**} {")
            print("          allow read, write: if true;")
            print("        }")
            print("      }")
            print("    }")
            return False
            
    except Exception as e:
        print(f"[!] Neočekávaná chyba při komunikaci s Firebase: {e}")
        return False


if __name__ == "__main__":
    # Příklad použití: python update_prices.py KAS 0.142
    if len(sys.argv) >= 3:
        symbol = sys.argv[1].upper()
        try:
            val = float(sys.argv[2])
            send_price_to_firebase(symbol, val)
        except ValueError:
            print("[!] Chyba: Zadaná cena musí být číslo.")
            print("Použití: python update_prices.py [SYMBOL] [CENA]")
    else:
        print("=== Skylife Crypto: Testovací zápis ===")
        print("Tento skript se spouští s parametry: python update_prices.py [SYMBOL] [CENA]")
        print("Příklad: python update_prices.py LIFE 128.11")
        print("\nSpouštím testovací zápis se vzorovými daty...")
        
        # Testovací zápis (pokud uživatel spustil skript dvojklikem bez parametrů)
        send_price_to_firebase("LIFE", 128.11)
        time.sleep(1)
        send_price_to_firebase("FLK", 45.65)

