# Bisszyt – Kundenreise (so ist sie gebaut)

Regel: **erst Wert, dann Konto, dann Karte.** Niemand sieht einen Preis, bevor er die App an 2 Tagen benutzt hat.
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
| Nutzungstag 2–3 | Einmal pro Tag schliessbare Karte „Lea, teste Bisszyt 7 Tage gratis“ mit echten Zahlen (Tage genutzt, Fänge) | Sanfte Einladung, kein Druck |
| Erster Fang | „Petri Heil, Lea!“ → teilen / Kollegen einladen | Freude = Weiterempfehlung |
| Nutzungstag 3 | Profilfrage (Foto, Lieblingsplatz) | Community-Profil |
| Nutzungstag 4 | Persönlicher Gate: „Grüezi Lea! … an 4 Tagen genutzt … nächstes gutes Fenster“ + Pläne | Entscheidung mit eigenem Nutzen vor Augen |
| Test starten | Google/E-Mail-Anmeldung → Zahlungsmittel → CHF 0 heute | Reibungsarm |
| Test Tag 5 | Banner + Push: „Dein Test endet am …, danach … – heute kündbar“ | Fairness, weniger Rückbuchungen |
| Tag 7 | Gewählter Plan beginnt | |
| Laufend | Push mit Namen: Abendvorschau, Sturmwarnung; Community; Cashback 15 % | Bleiben |

Nicht verwendet: falsche Streichpreise, Countdown-Timer, versteckte Kündigung, erfundene Bewertungen.

Wann was sichtbar ist: Einladungskarte und Gate erscheinen **nur**, wenn der Server Zahlungen (`billing`) bzw. den Paywall (`PAYWALL=on`) meldet. Bis dahin ist alles offen.
