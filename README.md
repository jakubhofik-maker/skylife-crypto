# Skylife Crypto - Přehled projektu a Dokumentace

Tato aplikace slouží ke sledování cen 4 herních kryptoměn z GTA V Roleplay (LifeInvader, Fleeca, Merryweather, Pegassi), vizualizaci jejich cenového rozpětí a automatickému doporučování těžby/obchodování na základě historických dat.

Aplikace běží jako statický web na **GitHub Pages** a jako databázi využívá **Firebase Cloud Firestore**.

---

## Struktura projektu

Projekt se skládá z následujících souborů:

* **[index.html](index.html)**: Obsahuje strukturu webové stránky, načítá Firebase SDK a styly.
* **[styles.css](styles.css)**: Zajišťuje design celé aplikace (temný režim, glassmorphism, responzivní mřížku, animace a vzhled range barů).
* **[app.js](app.js)**: Hlavní kód aplikace v JavaScriptu. Řeší:
  * Připojení k Firebase Firestore a poslech změn v reálném čase.
  * Lokální zálohu (localStorage), pokud Firebase není připojen.
  * Analýzu cen (výpočet min/max, změny v % a doporučení k těžbě/nákupu/prodeji).
  * Vykreslování obsahu a chování formulářů / administrace.
* **[config.js](config.js)**: Konfigurační soubor, ve kterém jsou uloženy API klíče a Project ID tvého Firebase projektu.
* **[update_prices.py](update_prices.py)**: Python skript určený pro tvůj těžební rig. Slouží k automatickému odesílání cen do databáze.

---

## Jak funguje doporučovací algoritmus?

Algoritmus v [app.js](app.js) funguje na základě **poměru aktuální ceny k historickému minimu a maximu**:

1. Z celé historie cen pro danou měnu se vybere **historické minimum (Min)** a **historické maximum (Max)**.
2. Vypočítá se **procentuální pozice aktuální ceny** v tomto rozmezí:
   $$\text{Pozice \%} = \frac{\text{Aktuální cena} - \text{Min}}{\text{Max} - \text{Min}} \times 100$$
3. **Pravidla pro doporučení**:
   * **TĚŽIT NÝNÍ / KOUPIT**: Pokud je cena v dolních 25–30 % rozpětí (je v propadu / levná). Těžba kryptoměny v hlubokém propadu se nejvíce vyplatí.
   * **PRODAT**: Pokud je cena v horních 80 % rozpětí (je na svém vrcholu / drahá).
   * **DRŽET (Hold)**: Pokud je cena stabilní uprostřed rozmezí.
4. **Doporučení k těžbě (v horních kartách)**: Web porovná pozice všech měn a jako **nejvýhodnější k těžbě** označí tu měnu, která má nejnižší procentuální pozici (je nejhlouběji ve svém propadu).

---

## Jak provádět změny v budoucnu

### 1. Změna výchozích kryptoměn
Pokud bys chtěl změnit výchozí sledované kryptoměny, otevři soubor **[app.js](app.js)** a uprav pole `DEFAULT_COINS` na začátku souboru:
```javascript
const DEFAULT_COINS = [
    { symbol: "ZKRATKA", name: "Název Kryptoměny", icon: "název-ikony" }
];
```
*Ikony využívají knihovnu [Lucide Icons](https://lucide.dev/icons) – jako název ikony můžeš použít cokoliv z jejich webu (např. `car`, `gem`, `landmark`, `users`, `coins`, `cpu` atd.).*

*Upozornění: Pokud změníš výchozí mince v kódu, tvůj prohlížeč si může stále pamatovat ty staré v paměti cache. Pro zobrazení změn vymaž lokální úložiště (např. přes Administrace -> Resetovat na výchozí).*

### 2. Zabezpečení Firebase databáze
Aktuálně jsou pravidla nastavená jako plně veřejná:
```javascript
allow read, write: if true;
```
Pokud bys chtěl zápis zabezpečit, můžeš ve Firebase změnit pravidla tak, aby zapisovat mohl pouze někdo se specifickým heslem/klíčem, případně nastavit Firebase Authentication (vyžadovalo by přihlašování na webu). Pro účely herního trackeru je však současné nastavení plně dostačující a bezpečné.

### 3. Automatizace odesílání cen z Pythonu
Skript **[update_prices.py](update_prices.py)** můžeš volat přímo z tvého hlavního těžebního skriptu.
V Pythonu stačí zavolat:
```python
import subprocess

# Spustí náš skript a předá mu měnu a novou cenu
subprocess.run(["python", "update_prices.py", "LIFE", "128.11"])
```
Nebo můžeš kód z funkce `send_price_to_firebase` zkopírovat a vložit přímo do svého těžebního skriptu, aby odesílal data sám.

---

## Nahrání změn na GitHub
Kdykoliv upravíš soubory ve svém počítači a budeš je chtít nahrát na svůj živý web, spusť v příkazovém řádku tyto příkazy:
```bash
git add .
git commit -m "Popis změn, které jsem udělal"
git push origin main
```
Během minuty se web na internetu sám aktualizuje.
