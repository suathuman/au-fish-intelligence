# Bisszyt design rules (Stand 10.11.2026)

Reference: the Fishbrain screenshots Suat sent on 10.11.2026 are in `design/reference/fishbrain-2026-11/`
(never deployed: only `dist/` goes to Cloudflare Pages). We copy **patterns**, never Fishbrain's images,
texts, colours or logo. Their pictures show other people: never use them in the app or in marketing.

## The rule in one line
**Picture first, one short title, one number — the rest only on tap.**

## What Fishbrain does (and we do too)
| Pattern | Fishbrain screen | Bisszyt |
|---|---|---|
| Settings = plain list: icon · label · chevron | 01-settings | **not adopted** – Suat wants our settings to stay as they are (10.11.2026) |
| Profile: big round avatar, name, numbers with a small label *above*, no boxes; 2 pill buttons (white = main); small swipe cards (Stats, Life list, Streak) with title + 1 line | 02-profile | Du (`Me.tsx`, `.me-nums`, `.me-pills`, `.me-cards`) |
| Best baits: fish name big + "N catches", fish picture on the right, 3 white bait tiles with a `#1` corner tab, "See more" | 03, 05 | `BestBaits.tsx` |
| Map: edge-to-edge satellite, round floating buttons, species pills on top, bottom panel with 3 tabs "N Waters · N Catches · Best baits", catches as a 3-column photo grid | 04, 05 | `MapView.tsx` (`.mapx`, `.msheet`) |
| Tabs: active = accent colour text + small half-moon under it, no divider line | 03–07 | `.utabs` (our accent, not their red) |
| Community: Feed / Your area / Groups; post = avatar, name, "date · lake · species", Follow; photo carousel; PB badge; bar "11.7 kg 82 cm"; Like · Comment · Share | 06, 07 | Community (to do: area tab with fish tiles, PB badge, kg/cm bar) |
| Paywall: hero picture carousel with a 2-colour headline; plans: per-month price big on the right, billed amount left, struck-through 12× monthly, "Save 44%"; 7-day trial toggle; one big button; "Recurring billing. Cancel anytime" | 08, 09 | `Plans.tsx` (layout B; legality of the strike price: Suat checks) |

## Our rules
1. **Max one sentence** of help text per screen; everything else behind "Warum?", (i) or a tap.
2. **Every list item gets a picture** (fish, bait, rig, gear: `public/art/…`, Artlist AI, credited).
3. Numbers big, labels small and muted, above the number.
4. One primary action per screen = white pill. Secondary = dark pill.
5. Cards: radius 18–20, no borders where a background colour already separates.
6. Horizontal swipe rows for "more of the same" (picks, cards, tiles) instead of long vertical lists.
7. Never fake: counts are real, rules from official texts, heuristics marked as such (short).

## Done 10.11.2026
- Community: tabs Feed / Deine Gegend / Folge ich, fish picture tiles as filter, "date · lake · species" under the name, cm bar under the photo, labelled actions.
- Heute: colour legend into "Warum?", range lines as tooltips.
- Map: species pills in the catches tab.

## Done 10.11.2026 (evening)
- Header: no big page title; spot pill + round buttons. Tabs Vorhersage · Köder · Ratgeber (10-day details from the day chips).
- Scores shown 0–10 everywhere (inside 0–100), explained under the day verdict.
- Picks: chosen day, never closed/protected, only fish with a known rule, popular fish first, his rods and tackle box.
- First run: fish + methods by tapping pictures; patent question.
- League (monthly, per lake / Switzerland), badges & level ladder, rods by brand · casting weight · length.

## Done 11.11.2026
- Day comparison lists only fish that are open and have a known rule; closed, protected and rule-unknown fish sit in their own folded list "Jetzt nicht befischen". "All fish" best hours ignore them too.
- Weight (kg) on posts; PB badge live.
- Paywall: no struck-through totals and no "Spare x %" (PBV Art. 16/17 read; safe side). Badge "Tiefster Monatspreis".
- Small phones (320 px) checked in 9 languages and 5 themes.

## Done 12.11.2026 (onboarding plan, package 1)
- First run = 6 short screens (promise with picture · place · fish · methods · patent only where free angling exists · result from live data with 3 bait tiles). "Skip" on every screen; no name, no price, no notification question. Location refused → straight to the map. No data → says so, retry.
- Tour = 5 one-sentence steps (score, hours, rig, Köder tab, Community tab). Afterwards the + pulses once: "log your first catch in two taps".
- Name is asked after the first saved catch (in the saved toast). Notifications are offered from the 2nd usage day (`NotifAsk`, own sentence first; again after 14 days, then only in settings).
- Open (Suat decides): anonymous counters (package 3); one-time hints per screen and the "first steps" list (package 2).
- Speed: one language per download instead of nine, map code loaded with the map tab (first load ≈ 250 kB gzip instead of ≈ 560 kB). Page language/manifest German by default.

## Done 12.11.2026 (growth without ads, step 1)
- Public lake pages `/see/` and `/see/<lake>/` (36 lakes): closed seasons, minimum sizes, daily limits, hours, free angling, fish present, sources and the date of the text; "today" line; FAQ + structured data; sitemap.xml and robots.txt. Built by `scripts/lake-pages.mjs` after `vite build`. German only for now. Only structured fields are printed (research notes are partly English).
- `ruleOf()`: where a lake has several rules under one fish name (Walensee, Vierwaldstättersee: Felchen), the app now uses the strict side instead of the first row.

## Done 12.11.2026 (free traffic, no ads)
- Lake pages also in French (7 lakes of western Switzerland) and Italian (Lugano, Maggiore, Poschiavo) at /fr/lac/<id>/ and /it/lago/<id>/, linked both ways (hreflang), in the sitemap. `llms.txt` lists every lake page for AI assistants. Share tags (Open Graph) on the app page.
- Fangbuch: export as a table (CSV for Excel, Swiss time, blank days included) next to the backup with photos.
- Open (Suat): own domain (pages.dev subdomain carries a name unrelated to the brand), Google Search Console + Bing Webmaster sign-up and sitemap submission.
