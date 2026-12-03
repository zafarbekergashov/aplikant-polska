# Aplikant Polska

Aplikacja do nauki do egzaminu wstępnego na aplikację adwokacką i radcowską: pojedynki 1v1, trening z botem, powtórka błędów i symulacja egzaminu.

## Funkcje

- **Pojedynek 1 na 1 online** – 10 pytań, 15 s na odpowiedź, punkty za poprawność i szybkość, podgląd odpowiedzi przeciwnika. Jeśli w ciągu 10 s nikt nie dołączy, gra rozpoczyna się z wyraźnie oznaczonym przeciwnikiem AI.
- **Zaproś znajomego** – prywatny pokój z 6-znakowym kodem lub linkiem (`?d=KOD`, `aplikantpolska://duel/KOD`).
- **Trening z botem** – poziomy Początkujący, Aplikant, Mecenas; 5/10/15 pytań; 15 s, 30 s lub bez limitu.
- **Szybki trening** – 10 pytań z podstawą prawną i wyjaśnieniem po każdej odpowiedzi.
- **Działy prawa** – 14 działów (np. prawo cywilne, postępowanie karne, ustrój zawodów prawniczych) z poziomem opanowania; zakres pytań według roku egzaminu i działu.
- **Odznaki** – 12 odznak za postępy.
- **Egzamin próbny** – arkusz 2024, 2025, 2026 lub losowy zestaw: 150 pytań, 150 minut, próg 100 pkt; mapa pytań, „Wrócę później”, wstrzymanie egzaminu, wyniki według działów. Działa offline.
- **Moje błędy** – lista błędów ze źródłem (pojedynek, egzamin, trening); pytanie znika po dwóch kolejnych poprawnych odpowiedziach.
- **Ranking** – Tydzień, Miesiąc i Ogółem (ELO), podium i Twoja pozycja. Liga Tygodniowa kończy się w niedzielę o 23:59 czasu polskiego.
- **Profil** – konto Google, nazwa wyświetlana, motyw jasny/ciemny, rozmiar tekstu, codzienne przypomnienie o nauce.
- Wyszukiwarka pytań. Rangi: Student → Aplikant → Asesor → Adwokat → Mecenas.

Wygląd: projekt Figma „Aplikant Duel – One UI Home” (granat #1C2C5B, błękit #6CABDD, Source Serif 4 + Roboto).

## Baza pytań

`www/questions.json` – 450 pytań z egzaminów z 28.09.2024, 27.09.2025 i 26.09.2026 (oficjalne zestawy i wykazy prawidłowych odpowiedzi). Każde pytanie: `id`, `year`, `category`, `branch` (jeden z 14 działów), `question`, `options {A,B,C}`, `correctAnswer`, `legalBasis`, `explanation`, `status`.

Podstawy prawne sprawdzono pod kątem nowelizacji ogłoszonych w Dzienniku Ustaw do 29.11.2026 r. Pytanie `2024-140` (art. 7 ust. 1 Prawa o adwokaturze, uchylony) ma status `outdated` i jest wyłączone z gry.

## Technologia

- Web (HTML/CSS/JS) + Capacitor 8 (Android)
- Firebase Authentication (anonimowo + Google), Realtime Database (europe-west1), plan Spark
- Reguły bazy: `database.rules.json`

## Budowa

GitHub Actions (`.github/workflows/build.yml`) przy każdym pushu na `main`:
1. buduje `Aplikant-Polska.apk` i publikuje go w zakładce **Releases**,
2. publikuje wersję przeglądarkową na GitHub Pages.

Plik AAB dla Google Play powstaje tylko wtedy, gdy w repozytorium są sekrety `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.

`keys/debug.keystore` to wyłącznie testowy klucz debug (hasło `android`) – nie służy do publikacji w Google Play.

Lokalnie:

```bash
npm ci
npx cap sync android
cd android && ./gradlew assembleDebug
```

© Zafarbek Ergashov
