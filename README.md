# Chereka Chewata

<p align="center">
  <img src="assets/illustrations/wordmark.webp" alt="Chereka Chewata" width="320" />
</p>

> Pass the phone. Start the chaos. — ጨረቃ ጨዋታ

Chereka Chewata is a one-phone party-game app built for Ethiopian living rooms,
dorm floors, and diaspora kitchens. One shared device, no accounts required:
pass the phone, reveal secrets, argue, vote, and laugh.

**Chereka** means moon. **Chewata** means game. The identity lives after dark,
lit by lamplight rather than daylight.

**[Play the live web build →](https://chereka-chewata.vercel.app)**

The web build is a production preview of the same Expo app used for iOS and
Android development. Native store releases are not published yet.

To open the web app without browser controls, install the live site and launch
it from its home-screen icon. On iPhone: Safari → Share → Add to Home Screen →
turn on **Open as Web App** → Add. On Android: Chrome → menu → Install app (or
Install and create shortcut).

If the home-screen icon is a letter **C** (Safari’s fallback for Chereka), the
shortcut was saved without a working touch icon. Delete that icon, open
https://chereka-chewata.vercel.app in **Safari**, wait until the page finishes
loading, then Add to Home Screen again — the preview must show the yellow moon
before you tap Add. Old shortcuts never update themselves.

The website can be opened and played immediately with no download. After a first
online visit, the app shell is saved automatically, and games you actually play
can work offline later if their required files are still on the device. Optional
Essential and Full downloads live in Settings. Native builds already include the
games and do not ask for those downloads. Browsers may later clear saved files,
so offline web play is helpful rather than permanent.

## Current status

- All fourteen games are playable end to end.
- Public interface and gameplay content are currently English-only.
- Family and Friends start selected in social games; Spicy is shown as Coming soon.
- Amharic and Mixed decks remain in the repository behind feature flags for a later native-reviewed release.
- Native builds bundle all gameplay content for offline sessions.
- Web play stays available online without a download; Settings can save an
  optional offline package after sizes are read from the production manifest.
- No account is required. Secrets, votes, and player names stay on the device.
- Optional beta feedback and consented anonymous analytics post to a private ingest endpoint. The public app cannot read those submissions.
- Settings and Feedback can open the public Telegram bot @cherekachewatabot. The bot token stays on the server.
- The `main` branch deploys automatically to Vercel. Do not deploy a new web build until that is explicitly approved.

## Games

| Game | Experience | Players | Names? |
|---|---|---:|---|
| **Impostor** (hero) | Find the player who does not know the secret word | 3–15 | Yes |
| **Who’s the Liar?** | One player answers a different question; spot them | 3–15 | Yes |
| **Taboo** | Timed team word explanation with forbidden clues | 4–20 | Teams |
| **Who’s Most Likely To** | Read a prompt and point at the same time | 3+ | Optional |
| **Tikus Dinich** | Give category answers while passing a hidden fuse | 2–15 | Yes |
| **Would You Rather** | Choose between two difficult options and debate | 2+ | No |
| **Quiz** | Four-choice trivia in casual Pass & Play or scored Compete mode | 2+ | Compete only |
| **Gembar** | Heads-up charades: phone on the forehead, tilt or tap to score | 2–20 | Yes |
| **Mesob** | Three-round Fishbowl with slips the players write | 4–20 | Teams |
| **Mizan** | Spectrum guessing: one clue, one hidden point on a dial | 2–20 | Yes |
| **Wink Killer** | The phone deals a secret Killer who strikes with a wink | 4–30 | Yes |
| **Insider** | Yes/no questions against the clock, then catch who already knew | 4–12 | Yes |
| **Ewnet weys Saks** | Write believable fake answers, then find the truth | 3–8 | Yes |
| **Man Negn?** | See everyone else's identity and discover your own | 2–5 | Yes |

The familiar game names are temporary. Localized names can land later without
changing the underlying mechanics.

## Product principles

- **One phone, one room:** the app supports the conversation instead of
  replacing it.
- **Private when necessary:** roles, questions, and votes use deliberate
  pass-the-phone reveals.
- **Local-first:** bundled decks, settings, history, and reports do not require
  an account.
- **Ethiopian by substance:** culture lives in the language and cards, not in
  decorative stereotypes.
- **Safe for different groups:** social-card games use Family, Friends, and
  opt-in Spicy; Quiz uses separate knowledge difficulty.
- **Accessible by design:** large touch targets, high contrast, optional sound
  and vibration, and reduced-motion support.

## Content library

The bundled library includes offline content for every game. Earlier cards
are bilingual; the latest curated additions are English-only while the public
build remains English-only.

| Game | Cards |
|---|---:|
| Impostor | 422 words |
| Who’s the Liar? | 231 question pairs |
| Taboo | 489 cards |
| Who’s Most Likely To | 266 prompts |
| Would You Rather | 257 dilemmas |
| Tikus Dinich | 205 categories |
| Quiz | 992 questions |
| Gembar | 120 act-it-out cards + Taboo and Impostor words, minus excluded names (730 unique) |
| Mesob | Player-written slips; optional top-up from the Gembar deck |
| Mizan | 77 spectrum cards |
| Wink Killer | No cards — roles only |
| Insider | Impostor word deck |
| Ewnet weys Saks | 80 sourced fact questions; unique within a match |
| Man Negn? | 224 identities across Ethiopian icons, people, characters, animals, things, and places |

Decks live under `content/` and are validated before release. See
[`CONTENT.md`](CONTENT.md) before adding or editing cards.

## Stack

- Expo SDK 57, React Native, and TypeScript
- Expo Router for file-based navigation across iOS, Android, and web
- AsyncStorage for settings, saved groups, card history, and local reports
- Bundled JSON content for offline play
- Vercel for the static web deployment
- Supabase for optional beta feedback, consented analytics, and private admin reads

There is no gameplay backend. Active secrets remain in memory and are cleared
when a session ends. The private command center lives in `admin/` and is meant
to run locally with `npm run admin`. Enter the short login code from `admin/.env`.
It is not part of the Expo app.

## Architecture

```mermaid
flowchart TB
    subgraph Surfaces["One Expo app — iOS · Android · Web"]
        Home["Home / game library"]
        Setup["Shared setup"]
        Session["Game session state machines"]
    end

    Home --> Setup
    Setup --> Session

    Session --> Handoff["Private handoff + reveal"]
    Session --> Play["Public play"]
    Session --> Vote["Group or private voting"]
    Session --> Result["Round / session result"]

    Content["Bundled bilingual content<br/>content/"] --> Session
    Tokens["Design tokens<br/>src/theme/"] --> Surfaces
    Storage["AsyncStorage<br/>settings · groups · history · reports"] --> Surfaces

    Spec["docs/PRODUCT_SPEC.md"] -.->|rules + UX| Session
    Brand["design-reference/"] -.->|visual lock| Tokens
```

Gameplay is driven by in-memory session state machines. Secret roles, words,
questions, and votes are never stored in route parameters, deep links, or
analytics payloads. Setup choices may survive normal navigation; revealed
secrets do not.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for session lifecycles, content
boundaries, storage rules, and secret-safety requirements.

## Quick start

Requires Node.js 20+.

```bash
npm install
npm start          # Start Expo and choose a target
npm run web        # Run the web app
npm run ios        # Build and run the iOS development app (macOS + Xcode)
npm run android    # Build and run the Android development app
```

The native commands require Xcode or Android Studio. Physical-device testing
can use a local development build; Expo Go may also work for supported flows.

### Validation

```bash
npm run typecheck
npm run validate:content
npm run test:party-rules
npx expo export -p web
node scripts/build-offline-manifest.mjs
npm run test:offline
```

The production web export is written to `dist/` and deployed using
[`vercel.json`](vercel.json). The web build writes `offline-manifest.json` from
that export so Settings can show real Essential and Full download sizes.

## Project layout

```text
app/                      Expo Router screens
src/
  components/             Shared UI and game-specific views
  content/                Content loaders and localization helpers
  domain/                 Game rules, setup state, and session machines
  i18n/                   English and Amharic interface strings
  storage/                Settings, history, groups, and reports
  theme/                  Locked visual tokens
content/                  Bundled bilingual game decks
assets/                   Brand, mascot, icon, and sound assets
docs/PRODUCT_SPEC.md      Product rules and UX decisions
design-reference/         Brand-system source material
scripts/                  Content validation and asset-generation tools
vercel.json               Production web deployment configuration
```

## Sources of truth

| Document | Role |
|---|---|
| [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) | Living product specification and locked game rules |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Session machines, secrets, storage, and content boundaries |
| [`TASKS.md`](TASKS.md) | Shipped work, open polish, and deferred roadmap |
| [`CONTENT.md`](CONTENT.md) | Deck-writing and content-growth guidance |
| [`AGENTS.md`](AGENTS.md) | Repository guidance for coding agents |
| [`design-reference/brand-identity/`](design-reference/brand-identity/) | Brand-board handoff |
| [`src/theme/tokens.ts`](src/theme/tokens.ts) | Runtime implementation tokens |

Where exploratory design material and the Step 7 visual lock disagree, Step 7
and `src/theme/tokens.ts` win.

## Brand snapshot

- **Primary CTA / moon:** Lamp Honey `#FFB646`
- **Background:** Midnight `#0D0B1C` / Void `#080714`
- **Surfaces:** Plum `#1B1533` / Raised `#241C43`
- **Text:** Moonlight `#F6EFE2`
- **Type:** Outfit · Plus Jakarta Sans · Space Mono · Noto Sans Ethiopic
- **Mark:** Crescent moon with three orbiting game dots

## MVP boundaries

The current release intentionally excludes:

- User accounts and cloud sync
- Online multiplayer
- Premium pack commerce
- User-generated or remotely downloaded packs
- Digital voting for Who’s Most Likely To
- Majority Prediction mode for Would You Rather
- Native App Store and Google Play distribution

Current polish and release work lives in [`TASKS.md`](TASKS.md).
