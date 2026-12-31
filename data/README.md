# Startlisten für die Datenbank

Importdateien für *Datenbank → CSV importieren* (nur App-Admins). Bereits vorhandene Einträge mit exakt gleichem Namen (bei Medikamenten: Handelsname + Dosis) werden beim Import übersprungen, Einträge mit anderer Schreibweise dagegen nicht.

| Datei | Inhalt |
|---|---|
| `krankheiten-volkskrankheiten.csv` | 89 häufige Vorerkrankungen mit gängigen Abkürzungen und Suchbegriffen, nach Organsystemen geordnet. Am 31.12.2026 um 36 Einträge ergänzt. |
| `medikamente-oesterreich.csv` | 3956 in Österreich zugelassene Präparate der meistverordneten Wirkstoffgruppen (Details unten) |

Format: Semikolon-getrennt, UTF-8, Kopfzeile `Name;Abkürzung/Beschreibung` (Medikamente: `Handelsname;Wirkstoff;Dosis`). Mit *CSV exportieren* erzeugt die App dasselbe Format.

**Medizinische Inhalte vor dem Import fachlich prüfen.** Medikamentenlisten nur aus verlässlichen Quellen übernehmen, nicht ausdenken.

## Medikamentenliste Österreich

Stand: Oktober 2026, maschinell erstellt und stichprobenartig geprüft. Ergänzungen vom 31.12.2026 (150 und 908 Einträge): siehe unten.

**Quellen**

- Präparate, Wirkstoffe, ATC-Codes und Vertriebsstatus: [medikamio.com/de-at](https://medikamio.com/de-at/wirkstoffe/index). Die Seite führt die in Österreich zugelassenen Arzneimittel mit Gebrauchsinformation.
- Insuline: Medikamio und das Register der Europäischen Arzneimittel-Agentur ([EMA](https://www.ema.europa.eu/en/medicines)). Diese Präparate sind EU-weit zugelassen.
- Auswahl der Wirkstoffgruppen: die zehn meistverordneten Gruppen laut [Statistischem Handbuch der österreichischen Sozialversicherung 2024](https://www.sozialversicherung.at/cdscontent/load?contentid=10008.791265&version=1740566437) (Verordnungen 2023: Blutdruck/RAS, Lipidsenker, Antidepressiva, Diabetes, Schmerzmittel, Gerinnungshemmer, Psycholeptika, Antibiotika, Atemwege, Magenschutz). Dazu kommen für den Rettungsdienst wichtige Gruppen: Betablocker, Diuretika, Calciumantagonisten, weitere Herzmittel, Schilddrüse, Gicht, Antiepileptika, Parkinson, Kortison, NSAR, Antiemetika, Antihistaminika, Osteoporose, Prostata/Blase, Opioid-Substitution.

**Regeln**

- Nur Präparate, die nicht als eingestellt gekennzeichnet sind.
- Weggelassen wurden:
  - Tierarzneimittel
  - Salben, Augentropfen und Nasensprays (außer Fentanyl-Nasenspray gegen Durchbruchschmerzen)
  - Grippemittel-Kombinationen
  - Starterpackungen
  - Ampullen und Infusionen, außer Spritzen und Pens, die Patienten selbst anwenden: Heparine, GLP-1, Denosumab und Insuline.
- Generika mit Wirkstoffnamen werden zum Wirkstoff zusammengefasst, z. B. „Bisoprolol Sandoz 5 mg“ und „Bisoprolol Krka 5 mg“ zu `Bisoprolol;Bisoprolol;5 mg`. Kombinationen stehen als `Ramipril/HCT`.
- Markennamen bleiben einzeln (`Concor;Bisoprolol;5 mg`), auch wenig verbreitete. So lässt sich auch ein unbekannter Name auf einer Packung zuordnen.
- Die Darreichungsform steht nur beim Namen, wenn sie für die Doku zählt: `retard`, `Tropfen`, `Saft`, `Zäpfchen`, `Pflaster`, `Inhalation`, `Dosieraerosol`.
- Insuline stehen ohne Dosis, weil die Einheiten von Patient zu Patient verschieden sind.

**Erste Ergänzung vom 31.12.2026: fehlende Wirkstoffe**

- 150 Einträge mit bisher fehlenden Wirkstoffen: Adrenalin (Autoinjektoren, Nasenspray), Digitoxin, Metildigoxin, Flecainid, Propafenon, Sotalol, Sildenafil, Tadalafil, Vardenafil, Avanafil, Clonazepam, Phenytoin, Theophyllin, Fondaparinux, Methotrexat, Tirzepatid, Linagliptin und Vildagliptin (als Einzelwirkstoff).
- Quelle: amtliches Arzneispezialitätenregister des BASG ([Medikamente Info Austria](https://medikamente.basg.gv.at/de/medicinal-products/)), Suche nach ATC-Code. Es ist täglich aktuell und vollständiger als Medikamio, für weitere Ergänzungen deshalb zuerst dort nachsehen. Unter *Erweiterte Suche* zeigt *Einstellung in Verkehr bringen gemeldet* die auslaufenden Präparate.
- Es gelten die Regeln oben. Präparate mit gemeldeter Einstellung fehlen, außer Digimerck-Tabletten: Sie sind das einzige Digitoxin-Präparat, und Patienten können sie noch zu Hause haben.
- Selbst angewendete Spritzen und Pens stehen mit der Dosis pro Anwendung, Fertigspritzen ohne feste Dosis mit der Konzentration (`Metoject;Methotrexat (MTX);50 mg/ml`).

**Zweite Ergänzung vom 31.12.2026: Abgleich mit dem BASG-Register**

- Der ganze Bestand wurde mit dem Register verglichen, und zwar für alle Wirkstoffgruppen, die die Liste abdeckt. 908 Einträge kamen dazu, u. a. Schlaf- und Beruhigungsmittel, Antidepressiva, Antipsychotika, Antiepileptika, Insuline, Antidiabetika, Lungenhochdruck und Blasenmittel.
- Berichtigt: `Tramal Tropfen` enthält nur Tramadol. Bei `Riltrava Aerosphere` wurde eine doppelte Zeile mit falscher Dosis entfernt.
- **Veraltete Einträge bleiben bewusst stehen:** 456 Einträge waren am 31.12.2026 nicht mehr im Register (z. B. Adalat, Coversum, Dolormin), bei 79 war die Einstellung gemeldet. Patienten können noch alte oder ausländische Packungen haben.
- Nicht aufgenommen: 86 nachrangige Präparate (Hustenmittel, Vitamine, Raucherentwöhnung, rezeptfreie Kombinationen).
- Nicht verglichen: Wirkstoffgruppen außerhalb der Liste, z. B. Krebs-, Immun- und HIV-Mittel, Verhütung.

**Grenzen**

- Die Liste enthält nicht alle Wirkstoffe, nur die oben genannten Gruppen. Fehlende Präparate können über *Vorschlagen* ergänzt werden.
- Nicht jeder Eintrag ist noch erhältlich, siehe *Veraltete Einträge* oben.
- Bei einzelnen Präparaten fehlte in den Quelldaten die Stärke im Namen. Sie stehen ohne Dosis in der Liste, z. B. `Novalgin`.
- Offensichtliche Fehler in den Quelldaten wurden korrigiert, z. B. fehlende Wirkstoffe bei Sacubitril/Valsartan.
