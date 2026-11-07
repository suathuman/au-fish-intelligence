# Bisszyt – Kundenreise (so ist sie gebaut)

Regel: **erst Wert, dann Konto, dann Karte.** 3 Kennenlern-Tage ohne Preis und ohne Testkarte; die Phasen („So läuft’s bei Bisszyt“: 1 Kennenlernen · 2 Pro testen · 3 Weiterfischen) stehen im Willkommen und in den Einstellungen, mit „Du bist hier“.
Code: `src/components/Welcome.tsx`, `Tour.tsx`, `TrialInvite.tsx`, `Gate.tsx`, `TrialBanner.tsx`, `src/lib/journey.ts`.

| Moment | Was der Kunde sieht | Ziel |
|---|---|---|
| Einladungslink `/r/CODE` | Willkommen zeigt „Einladung aktiv – CHF 5 Guthaben bei der ersten Zahlung“ | Vertrauen, Grund zu bleiben |
| Willkommen 1/3 | Logo, „Wissen, wann sie beissen.“, 4 Belege (MeteoSchweiz, BAFU, Eawag, swissBATHY3D, 36 Seen), „Ohne Konto und ohne Karte“ | Versprechen + Glaubwürdigkeit in 5 Sekunden |
| Willkommen 2/3 | „Wo fischst du?“ – Standort → nächstes Ufer, Karte oder Beispielplatz Au | Persönlicher Ort = sofort echter Wert |
| Willkommen 3/3 | „Worauf fischst du?“ (Egli/Hecht/Zander/Alles) + Vorname (optional) | Einsatz → Bindung; Name für die Begrüssung |
| Erster Blick | Live-Panel mit „Guten Morgen, Lea“ | Das „Wow“: heute, mein Platz, mein Fisch |
| Tour (6 Schritte, überspringbar) | Score · beste Stunden · Montage · Tiefe · Community · Mitteilungen (iPhone: Tipp „Zum Home-Bildschirm“) | Jeder Teil verstanden, Erinnerung erlaubt |
| Nutzungstag 1 | Alles offen, kein Preis | Gewohnheit |
| Nutzungstag 2 | Nur die App – kein Preis, keine Testkarte | Erst kennenlernen |
| Nutzungstag 3 | Eine schliessbare Karte „Heute ist dein letzter Kennenlern-Tag 🎣 – morgen kannst du Pro 7 Tage gratis testen, musst aber nicht“ + „So läuft’s bei Bisszyt“ | Fair ankündigen, kein Druck |
| Erster Fang | „Petri Heil, Lea!“ → teilen / Kollegen einladen | Freude = Weiterempfehlung |
| Nutzungstag 3 | Profilfrage (Foto, Lieblingsplatz) | Community-Profil |
| Nutzungstag 4 | Persönlicher Gate: „Grüezi Lea! … an 4 Tagen genutzt … nächstes gutes Fenster“ + Pläne | Entscheidung mit eigenem Nutzen vor Augen |
| Test starten | Google/E-Mail-Anmeldung → Zahlungsmittel → CHF 0 heute | Reibungsarm |
| Test Tag 5 | Banner + Push: „Dein Test endet am …, danach … – heute kündbar“ | Fairness, weniger Rückbuchungen |
| Tag 7 | Gewählter Plan beginnt | |
| Laufend | Push mit Namen: Abendvorschau, Sturmwarnung; Community; Cashback 15 % | Bleiben |

Nicht verwendet: falsche Streichpreise, Countdown-Timer, versteckte Kündigung, erfundene Bewertungen.

Wann was sichtbar ist: Einladungskarte und Gate erscheinen **nur**, wenn der Server Zahlungen (`billing`) bzw. den Paywall (`PAYWALL=on`) meldet. Bis dahin ist alles offen.

## Jeder fischt anders („Mein Fischen“)
- **Patent pro See** (Willkommen Schritt 3, Montage-Karte, Einstellungen): „mit Patent“ / „ohne Patent“. Seen ohne Freiangelei für Erwachsene → automatisch „mit Patent“.
- **Ohne Patent** empfiehlt die App nur, was die amtlichen Freiangel-Texte erlauben (`src/fishing/freeRules.ts`): z. B. Zürichsee nur Naturköder, Bodensee nur mit festem Zapfen. Wo der Text Kunstköder nicht regelt (Greifensee, Thunersee …), gilt das als „nicht verifiziert“ und wird nicht empfohlen. Gibt es für den Zielfisch keine erlaubte Methode (z. B. Zander ohne Patent), sagt die Karte das ehrlich + Link zum Patent.
- **Methoden**: Naturköder, Gummifisch/Jig, Finesse, Hardbaits, Köderfisch – nur diese werden empfohlen.
- **Zielfische**: alle Arten des Sees mit Status heute (offen/Schonzeit, Mindestmass, Tageslimit); Bisszeit nur für Egli, Hecht, Zander (ehrlich vermerkt).
- **Eigene Ruten** mit Wurfgewicht → „Passt zu deiner Rute: …“. Alles bleibt auf dem Handy.

## Community (wie Fishbrain/Strava, aber einfach)
- Feed: **Ganze Schweiz | Folge ich | mein See** + Fischart-Filter; oben „Fänge der Woche“ (meiste Petri Heil in 7 Tagen).
- „Gefällt mir“ heisst **Petri Heil**. Beitrag mit Art, Länge, Methode und – auf Wunsch – Wasser/Luft/Wind/Druck zum Fangzeitpunkt (aus dem Fangbuch oder live, nur für heutige Fänge).
- Glocke mit Zähler (roter Punkt auch auf dem Community-Tab): Petri Heil, Kommentare, neue Follower.
- Profil: Fänge · Follower · folgt, „Folgen“, „Blockieren“. Teilen-Knopf → Link `/?post=ID` öffnet den Fang direkt in der App.
- Sicherheit (App Store 1.2): Community-Regeln einmal akzeptieren (Server erzwingt es), Wortfilter, Melden (auto-ausgeblendet ab 3 Meldungen), Blockieren in beide Richtungen, Kontakt in den Einstellungen (`SUPPORT_EMAIL`).
- **Für dich** (Standard): ganze Schweiz, gerankt nach Frische, mein See, meine Zielfische, Leute denen ich folge, Petri Heil; lädt endlos beim Scrollen.
- **Wo beisst es gerade?** Heutige Fänge pro See (nur Anzahl pro Art, keine Plätze) → Tipp öffnet den See-Feed.
- **Frage an alle**: Beitrag ohne Foto, Antworten = Kommentare. Kommentare mit **Antworten** (eine Ebene) und **@Name**.
- **Community-Mitteilung**: stündlicher Job bündelt Neues (Petri Heil, Kommentare, Antworten, Follower, Fänge von Gefolgten) zu einer Nachricht; nur 9–20 Uhr, mind. 5 h Abstand, max. 2/Tag, in Einstellungen abschaltbar.
- **Fangbuch › Statistik**: Rekorde pro Art, 14 Erfolge (Vielfalt, Fischtage, Frühaufsteher, Kapitale, ehrliche Schneider-Tage – bewusst kein „meiste Fische“-Rennen), eigene Muster.

## Geschenk-Codes (z. B. 3 Monate gratis)
- Erstellen: Einstellungen → „Geschenk-Codes (nur du)“ (nur für ADMIN_EMAILS sichtbar): Monate, Anzahl, Personen pro Code, Notiz → Codes `BISSXXXXXXXX` + Links `/g/CODE` kopieren.
- Einlösen: Link öffnen → Willkommen zeigt „🎁 3 Monate geschenkt“ → nach den 3 Schritten Karte „Geschenk aktivieren“ → Anmeldung → aktiv. Oder Code eintippen: Einstellungen → „Code einlösen“ (auch Einladungscodes) oder im Gate „Ich habe einen Code“.
- Regeln: ein Geschenk pro Konto, Code-Nutzungen werden gezählt (kein doppeltes Einlösen), keine Karte, endet von selbst; 5 Tage vorher Hinweis. Wer danach abonniert, startet den Test erst nach dem Geschenk.
## Konto & Profil – was ist sichtbar
- Anmeldung nur mit Google oder E-Mail-Link (kein Passwort). Neuer Google-Name öffentlich als „Vorname + Initial“ (Anna K.), änderbar.
- Öffentlich: Name, Foto, Lieblingsplatz, Beiträge, Kommentare, Follower-Zahlen. Privat: E-Mail (nie sichtbar), Telefon (nur mit Haken), Fangbuch (bleibt auf dem Handy), Patent/Methoden/Ruten (auf dem Handy).
- Im Profil-Formular steht bei jedem Feld „öffentlich“ oder „privat“. „Meine Daten herunterladen“ (JSON) und „Konto löschen“ in den Einstellungen.
