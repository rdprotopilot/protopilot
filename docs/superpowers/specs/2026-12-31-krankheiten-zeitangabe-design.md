# Zeitangabe bei Krankheiten – Design (kurz)

Stand: 2026-12-31 · Umfang: kleine Änderung an der App

## Absicht

In Krankheiten-Feldern (`{{…:@dx}}`, z. B. „P – Vorerkrankungen“, SAMPLER im Preset „Wintersport“, eingebaute Vorlage) soll man zu jeder ausgewählten Krankheit **optional** eintragen können, wann bzw. seit wann der Patient sie hat oder hatte. Im Protokoll steht dann z. B. „Arterielle Hypertonie (seit 2015)“ oder „Myokardinfarkt (03/2019)“.

## Ziele, Nicht-Ziele, Anti-Ziele

- **Ziele:** wenige Tipps am Handy; einheitliches Format; „seit …“ und Zeitpunkt (Jahr, optional Monat); Freitext für alles andere („seit 3 Jahren“, „seit Kindheit“).
- **Nicht-Ziele:** Medikamente (`@med`) und Arzneimittellisten bekommen keine Zeitangabe; keine Änderung an Datenbank, Baustein-Syntax oder Bausteinen.
- **Anti-Ziele:** Ein Tipp auf die Krankheit entfernt sie weiterhin (gewohnte Bedienung bleibt). Nichts wird zur Pflicht. Ohne Eingabe ändert sich am getippten Text nichts.

## Ansätze

1. **Kleines Fenster mit Auswahl** (gewählt): 🕑-Knopf neben jeder gewählten Krankheit öffnet ein Fenster mit „seit“/„Zeitpunkt“, Jahr (Zahlentastatur), Monat als Knöpfe (optional) und Freitext.
2. Nur ein Textfeld („Wann bzw. seit wann?“): schneller gebaut, aber mehr Tipparbeit und uneinheitliches Format.

## Entscheidungen

- **Nur bei `@dx`.** Der 🕑-Knopf erscheint direkt hinter jeder gewählten Krankheit, nicht bei „keine“/„unbekannt“.
- **Speicherung im Wert selbst:** Aus „Arterielle Hypertonie“ wird „Arterielle Hypertonie (seit 2015)“. Der Protokolltext braucht dadurch keine weitere Änderung, ältere App-Versionen zeigen den Text ganz normal. Die Zeitangabe ist die letzte Klammer am Ende. Kein Krankheitsname in der Datenbank (99) oder Startliste endet mit „)“, die Trennung ist also eindeutig.
- **Format:** „seit 2015“, „seit 03/2015“, „2019“, „03/2019“; Freitext wie eingegeben. Ist Freitext ausgefüllt, gilt er statt Jahr/Monat.
- **Fenster:** Titel „Wann? – <Krankheit>“, Art „seit“ (Vorauswahl) oder „Zeitpunkt“, Jahr (4 Ziffern, 1900 bis aktuelles Jahr, sonst Hinweis), Monat Jan–Dez (abwählbar), Freitext. Knöpfe „Übernehmen“, „Abbrechen“ und bei vorhandener Angabe „Entfernen“. Beim erneuten Öffnen ist die bisherige Angabe vorausgefüllt.
- **Doppelte Auswahl:** Eine Krankheit mit Zeitangabe gilt in den Vorschlägen als bereits gewählt.
- **Ausrollen:** neue App-Version, Eintrag unter „Was ist neu“, Testreihe, Doku (README, ARCHITEKTUR, BAUSTEINE).

## Dem Bauenden überlassen

Aussehen des 🕑-Knopfs und des Fensters im Rahmen der vorhandenen Stile (Themes, heller/dunkler Modus), Fehlermeldungstexte.
