# Chereka Chewata — Architecture Reference

System-level overview lives in [README.md](README.md#architecture). This file goes deeper on navigation, the Impostor session machine, content boundaries, and secret-safety rules that must not regress.

Product rules and screen inventory: [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md). Visual lock: Step 7 in that spec + [`design-reference/brand-identity/`](design-reference/brand-identity/).

---

## App surfaces

One Expo app. Earliest build keeps navigation minimal:

| Surface | Purpose |
|---|---|
| Splash | Brand load; first-time → language, returning → home |
| Home | Brand hero; equal tiles for playable games; quieter coming-next rows |
| i18n | `src/i18n` — interface EN/AM; all seven games content EN/AM/Mixed |
| Game details | Short rules + Play |
| Quiz mode choice | Pass & Play or Compete, selected before Quiz setup |
| Setup chain | Players → categories → content level → options → review |
| Session | State-machine-driven gameplay screens |
| Settings | Language, sound, vibration, reduce motion, optional web offline downloads, feedback, analytics consent, legal |

No mandatory onboarding carousel. No bottom tabs with empty destinations. Packs may open as a secondary screen later.

---

## Route map

Framework route names may differ slightly; product states map roughly to:

```text
/                         splash / gate
/home
/settings
/game/[gameId]            details
/game/quiz/mode           Quiz play-mode choice
/game/[gameId]/setup/*    players | categories | content-level | options | review
/session/[sessionId]/*    handoff | reveal | play | vote | result | summary
```

### Hard rules

1. **Secret data lives in session state, not routes.** Never encode words, questions, roles, or votes in path segments or query strings.
2. **State machine over free navigation.** Gameplay screens advance by events (`NEXT_PLAYER`, `START_VOTING`, …). Arbitrary deep-links into mid-reveal are rejected or reset to a public state.
3. **Back during gameplay** opens an end-game confirmation sheet; it does not pop secretly revealed screens.
4. **Backgrounding during reveal** hides the secret immediately; the same player must reveal again.
5. **Crash resume** may restore public gameplay state only — never a revealed secret screen.

---

## Impostor round lifecycle

First vertical slice. One Impostor by default; two-Impostor mode is available
for groups of 4 or more and follows the second-cycle branch below.

```mermaid
stateDiagram-v2
    [*] --> Setup
    Setup --> Assigning : Start game
    Assigning --> Handoff : roles + word chosen

    Handoff --> Reveal : player ready
    Reveal --> Handoff : hide + next player
    Reveal --> Clues : all players seen

    Clues --> Discussion : group finishes clues (single screen)
    Discussion --> GroupAccuse : votingMode = group
    Discussion --> VoteHandoff : votingMode = private

    GroupAccuse --> AccusationReveal : tap accused
    GroupAccuse --> ImpostorWins : deadlock

    VoteHandoff --> VoteSelect : voter ready
    VoteSelect --> VoteHandoff : confirmed + next
    VoteSelect --> Resolve : all voted

    Resolve --> Runoff : tie
    Runoff --> Resolve : runoff complete
    Resolve --> AccusationReveal
    Resolve --> ImpostorWins : second tie

    AccusationReveal --> ImpostorWins : innocent accused
    AccusationReveal --> FinalGuess : impostor caught
    FinalGuess --> Clues : incorrect guess + Impostor remains
    FinalGuess --> GroupWins : incorrect guess + none remain
    FinalGuess --> ImpostorWins : correct guess

    GroupWins --> Result
    ImpostorWins --> Result
    Result --> Assigning : play again / new word
    Result --> Setup : change setup
    Result --> [*] : end game
```

Implementation:

- Rules / transitions: `src/domain/impostor/machine.ts`
- Setup draft: `SetupContext` (players persist via AsyncStorage)
- Active round: `SessionContext` + `app/session/[sessionId].tsx` → `ImpostorSessionView` (phase switch, not separate secret routes)
- Screens must not invent parallel status flags outside the machine.

## Tikus Dinich lifecycle

The category prompt and randomly chosen starter are public, but the randomized
fuse deadline remains only in session state. Players pass the phone physically;
the app does not track handoffs. There is no pause control. The fuse is a
wall-clock deadline, so backgrounding the app does not pause it.

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Playing : light hidden fuse
    Playing --> Playing : physical answer + pass
    Playing --> Exploded : fuse expires
    Exploded --> Ready : new category + random starter
```

Implementation:

- Rules / transitions: `src/domain/bomb/machine.ts`
- Setup draft: `BombSetupProvider`
- Active round: `BombSessionProvider` + `BombSessionView`

## Who’s the Liar? round lifecycle

Second vertical slice. One Liar. Group accusation by default; private voting is optional. No final guess. Answers and discussion share one screen.

```mermaid
stateDiagram-v2
    [*] --> Setup
    Setup --> Handoff : pair + Liar chosen
    Handoff --> Reveal : player ready
    Reveal --> Handoff : hide + next
    Reveal --> AnswerOrder : all seen
    AnswerOrder --> GroupAccuse : votingMode = group
    AnswerOrder --> VoteHandoff : votingMode = private
    VoteHandoff --> VoteSelect
    VoteSelect --> VoteHandoff : next voter
    VoteSelect --> Result : resolved
    VoteSelect --> Runoff : first tie
    Runoff --> Result : second tie → Liar wins
    GroupAccuse --> Result
    Result --> Handoff : rematch
```

Implementation:

- Rules / transitions: `src/domain/liar/machine.ts`
- Setup draft: `LiarSetupProvider`
- Active round: `LiarSessionProvider` + `LiarSessionView`
- Reveal must not label “You are the Liar” — both cards show only “Your question”

### Private handoff pattern (shared)

`SessionShell` supports opt-in public-content scrolling and compact context
headings. Action guidance and footer controls remain outside that scroll.
Private role/question cards scroll inside their reveal container when needed;
the existing hold, hide, background concealment and in-memory state rules still
apply. Layout changes do not advance turns or alter scoring.

Used by Impostor role reveal, Who’s the Liar question reveal, and private voting:

1. **Pass screen** — show player name only; no secrets.
2. **Reveal** — press-and-hold preferred; tap acceptable in early prototype. Initial reveal must not advance the turn.
3. **Hide + continue** — deliberate second action; then next player.
4. Prevent swipe-back to previous secrets.

## Would You Rather round lifecycle

The fifth MVP slice has no private state or player setup. Its in-memory machine
cycles through `choice → countdown → discuss`, then advances to the next unique
dilemma in the shuffled session deck. Exhausting the chosen deck ends the
session. Implementation lives under `src/domain/wouldRather/`, with the shared
route rendering `WouldRatherSessionView`.

## Quiz lifecycle

Quiz is a public-information session with two first-class play modes. Both use
the same bundled deck and answer-reveal rules; only turn identity, scoring, and
the physical handoff rhythm differ.

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Question : begin
    Question --> AnswerReveal : select one answer
    AnswerReveal --> Handoff : Pass & Play, questions remain
    Handoff --> Question : next player ready
    AnswerReveal --> Question : Compete, questions remain
    AnswerReveal --> Result : final question
    Result --> Ready : rematch
```

- Pass & Play has no player identities, scores, winner, or leaderboard.
- Compete has 2–12 named players, round-robin turns, +1 for correct answers,
  zero for incorrect answers, ties, and a final leaderboard.
- Question and answer payloads live in `QuizSessionProvider`, never routes.
- `src/domain/quiz/machine.ts` owns transitions, shuffled answer correctness,
  player rotation, scoring, safe deck recycling, and rematches.
- `content/quiz/questions.json` is offline bundled content. Recent IDs and local
  reports use the same AsyncStorage history shared by other games.

---

## Ewnet weys Saks lifecycle

Ewnet weys Saks is a private pass-the-phone bluffing game. The sourced fact,
player-written bluffs, answer authorship, votes, and scores remain in the
in-memory session provider and never enter route parameters or persistent
storage.

```mermaid
stateDiagram-v2
    [*] --> Question
    Question --> BluffHandoff
    BluffHandoff --> BluffEntry
    BluffEntry --> BluffHandoff : next player
    BluffEntry --> VoteHandoff : all bluffs submitted
    VoteHandoff --> VoteSelect
    VoteSelect --> VoteHandoff : next player
    VoteSelect --> Reveal : all votes submitted
    Reveal --> Question : next round
    Reveal --> Final : last round
```

Players cannot vote for their own bluff. Finding the truth earns two points;
each player fooled by a bluff earns its author one point.

---

## Man Negn lifecycle

Man Negn assigns one identity per player inside `ManNegnSessionProvider`.
Assignments, private reveal progress, lives, and finish order never enter route
parameters or persistent storage.

```mermaid
stateDiagram-v2
    [*] --> Handoff
    Handoff --> Reveal
    Reveal --> Handoff : next player
    Reveal --> Ask : everyone has seen the others
    Ask --> Ask : Yes
    Ask --> Ask : No / next player
    Ask --> Guess : player buzzes
    Guess --> GuessResult : group verdict, answer stays hidden
    GuessResult --> Ask : first miss / next player
    GuessResult --> Ask : solved or out / next player
    GuessResult --> Final : no active players remain
```

The reveal deliberately excludes the viewer's own assignment. Every identity
ships with a compact fact sheet so the other players can answer consistently.
The first wrong verdict never renders the assignment. `guess_result` records
the verdict in the machine and reveals the identity only for solved/out players.
`PrivateScreenGuard` conceals private input and voting on background while
preserving local drafts and selections. Returning requires named-owner confirmation.

## Content model

Bundled JSON under `content/` for the offline MVP. Shape follows the product spec §8.

```text
content/
  packs/
  categories/
  impostor/          words + hints
  whos_the_liar/     question pairs
  taboo/             target + forbidden
  most_likely/       prompts (later)
  would_you_rather/  dilemmas
  quiz/              four-choice questions + explanations
```

Common fields: `id`, `game_type`, `category_ids`, `content_level` (`family` | `friends` | `spicy`), `difficulty`, `language_support`, `active`, `premium`.

**Functionality-first rule:** English decks are populated first. Amharic / mixed UI options may exist in settings while content libraries stay English-only or marked coming later.

Loaders in `src/content/` filter by selected categories, content levels, language, `active`, and local suppressions (skipped / reported / recently played).

### Deck selection invariants

- No card repeats in a session until the eligible deck is exhausted.
- Skipped cards stay out for the rest of the session.
- Reported cards are hidden locally until review or data reset.
- Recently played cards are deprioritized across sessions.

---

## Session & storage boundaries

| Concern | Where | Lifetime |
|---|---|---|
| Active session (roles, word, votes, phase) | In-memory store (`src/domain/…`) | Cleared when round/session ends |
| Settings (UI language, content language, sound, vibration, reduce motion) | AsyncStorage | Persistent |
| Last player group | AsyncStorage | Persistent |
| Card history / reports | AsyncStorage | Persistent |
| Bundled decks | App bundle JSON | Updated with app releases |

Sensitive role payloads must be wiped when leaving the round. Do not persist Impostor identity or secret words to disk.

---

## Design system boundary

| Source | Authority |
|---|---|
| Product spec §18 (Step 7) | Locked brand decisions |
| Brand board HTML in `design-reference/` | Visual reference for lockups, UI kit, screens |
| `src/theme/tokens.ts` | Runtime values used by components |

Rules of thumb:

- Dark-first canvas (`midnight` / `void`); game colors are accents, not full-screen backgrounds.
- Primary buttons use **Lamp Honey** with midnight text, min height 56.
- Color is never the only indicator of role, selection, or result.
- Outfit for Latin display; Plus Jakarta Sans for Latin body; Space Mono for timers/chips only; Noto Sans Ethiopic for Amharic.

---

## Platform notes

- Portrait-first; one-handed pass-the-phone use.
- iOS and Android from the same Expo project (EAS Build later for store binaries).
- Screenshot / app-switcher blocking is deferred — do not reintroduce unless asked.
- Haptics and sound are independently toggleable; respect Reduce Motion.
- Native builds include gameplay content and assets. Web play stays online-first:
  the service worker caches the shell and used files, and Settings may save an
  optional Essential or Full package from `offline-manifest.json`. Play and Start
  only check that cache when the phone is offline. Do not put secret words,
  roles, or votes in that cache metadata or in route params.

---

## What not to invent

These are explicitly deferred or rejected — do not scaffold them “for later” in a way that shapes the home IA:

- Account graph / auth providers
- Bottom nav with Packs / Shop / History placeholders
- Purple as the universal CTA (superseded by Lamp Honey)
- Encoding game progress in URLs for shareability of secret games
- Backend-required play for MVP games
