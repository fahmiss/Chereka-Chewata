# Chereka Chewata — Tasks & Roadmap

Working tracker for what's shipped and what's next. Check items off as they land,
and add new ones at the top of **Open** as they come up. Keep entries specific
enough to act on (file/area + why), not vague.

_Last updated: 2026-12-26._

---

## Open

### Entertainment category split (2026-12-25)

- [x] Separate Ethiopian and international entertainment in Impostor, Taboo, Quiz, Man Negn, and Bomb
- [x] Hide categories that still have too few cards, keep leftover generic entertainment where it fits
- [x] Preserve card IDs and migrate stale category selections
- [x] Import the cleaned Ethiopian Movies & TV batch and show those decks once they are large enough
- [x] Import and validate the Ethiopian Music batch
- [x] Import and validate 60 Ethiopian Celebrities & Influencers cards across five games
- [ ] Expand Ethiopian Celebrities & Influencers in Bomb before enabling the category
- [x] Import and validate the Global Movies & TV expansion
- [x] Import and validate the Global Music expansion
- [x] Import and validate the Global Celebrities & Influencers expansion
- [ ] Deploy and playtest the entertainment expansion

### Playtest fixes (2026-12-25)

- [x] Replace Gembar’s automatic Impostor/Taboo inheritance with a curated silent-acting library
- [x] Avoid repeating the previous Impostor starter on Random Start rematches
- [x] Pick a new random starter for Two-Impostor round two
- [x] Let any Man Negn player, including solved or out, privately review others

### Pre-launch legal checklist (2026-12-24)

- [ ] Review whether the standalone beta must name a legal operator, address, or registration details
- [ ] Confirm whether Telegram alone is enough as the support and privacy contact under applicable law
- [ ] Decide whether any age restriction or children notice is required before publishing one
- [ ] Record the actual copyright holder internally before making a stronger public ownership claim
- [ ] Confirm Vercel, Supabase, and Telegram log retention for provider records
- [ ] Decide seller identity requirements before any later store listing

### Quieter surfaces (2026-12-23)

- [x] Flatten decorative card, button, and icon-disk gradients
- [x] Remove colored glows and heavy shadows; keep photo fades and selected borders
- [x] Put back a few still cream specks on empty dark screens, without glow or a star wallpaper

### Feedback, consent, and Gembar name (2026-12-23)

- [x] Show Feedback received only after the server confirms the note
- [x] Queue feedback locally when offline or upload fails, then retry without duplicates
- [x] Make the Home consent banner more compact
- [x] Spell the forehead game Gembar in player-facing English

### Home Screen install prompt (2026-12-23)

- [x] Suggest adding the web app to the Home Screen on phones, after the first visit or a finished game
- [x] Keep an Add to Home Screen row in Settings until the web app is already installed
- [ ] Physical-device checks on iPhone Safari and Android Chrome

### Amharic review lock (2026-12-23)

- [x] Keep Amharic strings in the repo for native review
- [x] Show Amharic as Coming soon on the language gate and Settings
- [x] Skip the first-launch language prompt while Amharic is locked
- [x] Keep the public app in English until that review is signed off

### Play and Start lag after offline caching (2026-12-24)

- [x] Let online Play and Start continue without scanning every cached file
- [x] Keep the full offline inventory for Settings, and check it on open, download, and update
- [x] Stop the 30-second background cache scan; online/offline only flips the Settings flag
- [x] Clear leftover caches from older deploys when the service worker activates

### Hybrid offline gameplay (2026-12-23)

- [x] Keep online play available with no mandatory download
- [x] Cache the web shell and resources as they are used
- [x] Add optional Essential and Full downloads with sizes from the production manifest
- [x] Keep native builds bundled and hide web download controls there
- [ ] Physical-device checks: iOS Safari/PWA, Android Chrome/PWA, native airplane mode, storage eviction

### Large-screen layout (2026-12-23)

- [x] Keep phone widths full-bleed; from 768px center a 720px column
- [x] Size home, language, game-details heroes and Gimbar landscape play to that column
- [ ] Optional later: wider iPad home grid, Gimbar laptop controls, PC-specific input

### Football content and Quiz difficulty (2026-12-23)

- [x] Expand recognizable football players across Impostor, Taboo, Man Negn, Insider, and Quiz
- [x] Check existing decks for missing players and abbreviated-name duplicates
- [x] Prioritize Premier League players, modern stars, football legends, and African stars
- [x] Keep Gimbar to mimeable football mannerisms rather than inherited player names
- [x] Audit Quiz difficulty across all categories, relative to each subject
- [x] Review Quiz distractors, factual accuracy, and duplicate questions
- [x] Expand Bomb with club, league, nationality, position, and career-history challenges that keep large answer pools

### Gameplay layout consistency (2026-11-01)

- [x] Carry the approved hierarchy to the other 13 games: gameplay content leads, turn details stay compact, and concise instructions sit beside the actions
- [x] Add opt-in scrolling/centering to SessionShell while keeping footer controls outside the content scroll
- [x] Quiz: scroll questions and answer choices together; keep the active player and score compact
- [x] Mizan: compact team scores, scrollable dial layouts and private peek, and remeasure drag origin after scrolling
- [x] Ewnet: emphasize questions and voting choices; show the truth and its explanation before bluffs and standings
- [x] Taboo/Mesob: compact timers, clearer action groups, readable central words/slips and smaller-screen scrolling
- [x] Deduction games: quieter voter/turn headers, stronger public activity headlines, and scrollable private role/question content
- [x] Keep Gimbar's landscape tap controls and Tikus Dinich's hidden deadline, constant sounds and surprise ending intact
- [x] Browser walkthrough of the 13 updated games, including Quiz/Ewnet scoring, Mesob/Taboo controls, deduction handoffs, and targeted 320 × 568 private-card/dial checks; type check and web export pass

### Approved Man Negn layout (2026-11-01)

- [x] Apply the approved gameplay preview: compact player/guess context, large purple brush “Who am I?”, concise instructions, and Yes/No guidance beside the actions
- [x] Preserve existing buttons, Yes feedback, private review, and two-chance rules; keep the main content scrollable on smaller screens

### Gameplay audit implementation (2026-10-31)

- [x] Man Negn: group adjudication keeps identity hidden after a first miss
- [x] Quiz: equal rounds per player, matched difficulty and rotating rematch starter
- [x] Shared full-reset control explicitly says Restart entire game and warns about lost scores
- [x] Ewnet: unique fact decks, history/report filtering, known-truth submission scoring and 3-round quick mode
- [x] Shared button layout and wrapping for narrow screens
- [x] Skippable/replayable Mizan, Mesob and Insider practice examples
- [x] Background privacy cover for Ewnet entry/votes, other private votes and Mesob slip entry
- [x] Expand Ewnet and Man Negn to 80 entries each; add fact provenance and stronger validation
- [ ] Native-speaker review before enabling any new Amharic content
- Discovery/home changes and device/offline/audio-pipeline work excluded from this batch by request.

### Man Negn vertical slice (2026-10-31)

- [x] 2–5 player setup with six offline identity categories
- [x] Private pass-the-phone reveal that hides each player's own identity
- [x] Yes/No turn loop, two-chance guessing, elimination, and finish order
- [x] Adaptive wide and square original artwork
- [ ] Expand the identity deck after playtesting and add reviewed Amharic facts

### Ewnet weys Saks vertical slice (2026-10-31)

- [x] Original sourced fact deck with 30 offline questions across seven categories
- [x] 3–8 player setup with 5 / 7 / 10 round choices
- [x] Private bluff entry, duplicate/truth protection, private voting, scoring and final leaderboard
- [x] Original cast illustration matching the current Chereka art direction
- [ ] Expand to 100+ reviewed questions and add Amharic content after native-language review

### Game screens redesign (2026-10-29)
- [x] Type: Bricolage now carries the display/body roles app-wide
      (`src/theme/typography.ts`); eyebrows moved off Space Mono, which is
      kept for timers/scores only. Outfit + Plus Jakarta Sans uninstalled
- [x] Game details: full-bleed scene hero, brush title, numbered steps in
      the game colour, honey Play button
- [x] Shared in-game moments (2026-10-30): `PassPhoneCard` (seat-coloured
      initial, brush name, progress pips), `HoldCore` on every hold-to-reveal,
      timers in the game colour, `GlyphDisk` for Bomb, detective intros, Quiz
      intro, pause and verdicts. Reveals stay in the game colour (not honey)
- [x] Setup screens: brush game title on Quick Setup, 16pt gutters, players
      step rows match the Players tab; "Last group" is now "Saved players"
- [x] Results headers: shared `ResultHero` (cast scene band + brush
      headline) replaces the mascot on all 11 results screens. `caught` when
      the group exposes someone (Impostor, Liar, Wink Killer, Insider),
      `celebrate` for every other ending
- [x] Mascot removed from every in-game, dialog, loading, language and
      Players screen. `MoonFace` remains only as the art fallback in
      `GameCard` / game details for future games, and `MoonMark` is unused
- [ ] Verify on iPhone home-screen web app: gap under the tab bar. Cause:
      black-translucent standalone mode sizes `height: 100%` to screen minus
      status bar; fixed with a `display-mode: standalone` 100vh rule in
      `public/index.html` + `app/+html.tsx` (can't be emulated in Chrome)

### Home v2 + palette (2026-10-30)
- [x] Tab bar removed: Players and Settings open from Home header icons
      (count badge on Players) and push with a back button; spec §14.1 updated
- [x] Full-bleed home hero (`hero-home.jpg`), compact Play again / Tonight's
      pick row, a short `hook` line on every game card
- [x] Espresso neutrals replace the violet-tinted darks (`tokens.ts`,
      splash, web shell, manifest). App icon tile stays navy by design.
      If it doesn't land, next option is a near-neutral warm charcoal
- [x] Home polish: hero ~40% of screen, art thumbnail in the pick row,
      one-line card hooks
- [x] In-round cards restyled (Taboo, Bomb, Most Likely, Would You Rather,
      Quiz, Gimbar, Mizan): brush hero words in the game colour via
      `type.brushHero` / `type.brushTitle`; Most Likely strips the repeated
      "Who is most likely to" from English prompts
- [x] Language gate restyled (still behind `featureFlags.languageSelection`)
- [x] Gimbar + Mizan checked on device (2026-10-30)
- [ ] Gimbar tilt doesn't register on device — paused via
      `GIMBAR_TILT_SUPPORTED = false` (tap halves only); fix the motion
      reading in `src/components/gimbar/useTilt.ts`, then flip it back
- [x] Mizan teams: team members listed under each score (psychic lit),
      handoff note names the guessing teammates
- [x] Taboo + Mesob: every team scoreboard lists its players (describer lit);
      separate roster blocks removed, `TeamRoster` deleted
- [x] Moon mascot retired (2026-10-30): Bomb explosion is a drawn spark
      burst + brush BOOM! with shake and a heavy haptic; art fallbacks use
      `GlyphDisk`; `MoonFace`, `MoonMark`, `gameMoonExpression` and
      `assets/mascot/` (21 files, 4.3 MB) deleted; spec §18.8 rewritten
- [x] Home grid: Bomb takes the wide slot; order re-shuffled so warm cards
      (Liar, Taboo, Bomb) never touch
- [ ] Players saved-group screen: device check of keyboard on the add row

### Home redesign follow-ups (2026-10-29)
Home is rebuilt on the new design (brush titles in Knewave, labels in
Bricolage Grotesque, illustrated `GameCard`s, cast hero band). Still open:
- [x] Real scenes for all 12 games plus the hero cast band (2026-10-29).
      Wide cuts in `<game>.jpg`, two-up cuts in `<game>-half.jpg`; mapped in
      `GAME_ART` (`src/components/brand/gameArt.ts`). The moon-mascot
      fallback in `GameCard` now only covers future games
- [x] Per-game colour identity (2026-10-29): scenes are graded toward each
      game's accent at export (shadows/mid-tones only, faces keep lamp warmth)
      and cards carry a stronger accent ground, glow and border
- [ ] Better colour identity: regenerate scenes with the coloured light baked
      in ("the whole room is lit by <accent> light; only faces catch warm
      lamp light") — punchier than the export grade
- [x] Final logo + icon (2026-10-30): transparent wordmark, crescent mark
      rebuilt onto every icon size (iOS 1024, Android adaptive + monochrome,
      splash, favicon, PWA 192/512, apple-touch 180); manifest bumped to v=3
- [ ] Carry the new type + card language to setup / session screens (still
      Outfit + Plus Jakarta Sans)
- [ ] Device check: Knewave line height / slant clipping on Android

### New games follow-ups (2026-10-26)
- [ ] Device check of Gimbar tilt on a physical iPhone and Android phone
- [x] Dedicated mascot expressions for the five new games (2026-10-27)
- [ ] Amharic decks for Gimbar act cards and Mizan spectra
- [ ] `SecondaryButton`/`PressableScale` ignores `flex: 1` passed via
      `style` (applied to the inner view), so “half” buttons in older games
      do not share row width. New games wrap them in a flex `View`.

### Native-speaker Amharic review (2026-10-15)
Every deck's Amharic is best-effort, not native-reviewed — including the 164
taxonomy-fill items (2026-08-15), the 150 new Quiz questions, and the 82 new
Bomb prompts (2026-10-15). Worth one pass by a native speaker before a store
launch; Quiz answers and explanations are the most fact-sensitive.
The 220 English-only cards added on 2026-10-16 and 2026-10-29 also need
translation and native review before Amharic or Mixed content returns.

### Shared UI kit extraction (2026-08-04)
Primary/secondary buttons and setup chrome exist. Extract player chips, toggle,
and secret-card shell into `src/components/ui` as other games land.

### Settings leftovers (2026-08-04)
- [x] Sound *effects* (cue audio) — shipped as cross-game cues, 2026-08-07
      (Impostor intentionally silent; see Shipped)
- [x] Privacy / terms placeholders — in-app copy dialogs (2026-08-06)

### Who’s the Liar? polish after first playtest (2026-08-04)
Vertical slice is playable. Follow-ups once someone runs a real table:

- [ ] Optional answer / discussion timers in the session UI (options persist)
- [ ] Optional scoring on result
- [x] Grow English pairs toward 150+ — now 153 (17 per category), 2026-08-05

### Taboo polish after first playtest (2026-08-05)
- [ ] Manual team editor (random balanced split is MVP)
- [x] Grow deck toward 300+ — now 303, Friends 20 → 119, 2026-08-06
- [ ] Strict-language mode

### Who’s Most Likely polish after first playtest (2026-08-05)
- [ ] Optional digital voting mode
- [ ] Grow prompts toward 300+
- [x] Couples / close-friends tags — landed as the general tags system, 2026-08-15

### Would You Rather polish after first playtest (2026-08-05)
- [ ] Optional debate timer
- [ ] ~~Group split counters~~ — dropped with the move to a single tapped
      verdict (2026-08-05). Revisit only if per-player tapping comes back.

### Store listing / EAS profiles (deferred)

Icons + splash are branded. Skip EAS build profiles until a store submit is real.

### Feedback, analytics, and beta monitoring (2026-12-23)

- [x] Schema, RLS, ingest function, and private local admin dashboard
- [x] Consent, install id, offline queue, Settings feedback, richer card reports
- [x] Gameplay session tracking, playtime, sampled result ratings, first-party errors
- [ ] Deploy the Expo/Vercel app only after explicit approval
- [ ] Physical-device checks for consent, offline queue flush, and report upload

### Telegram contact (2026-12-23)

- [x] Settings and Feedback open @cherekachewatabot
- [x] Bot replies to /start and stores incoming messages for the command center
- [x] Show the Settings/Feedback buttons on the live web build
- [x] Restyle the local command center and shorten the login code
- [x] Physical check: message the bot from Telegram and confirm it lands in the command center

### Analytics + remote report upload (deferred)

---

## Shipped

### Complete non-card Amharic interface pass (2026-11-04)

- Localized the remaining catalog, how-to, setup, session, result, dialog, and
  shared interface copy for every playable game through the existing i18n
  architecture.
- Preserved all game mechanics and content decks; no file under `content/`
  changed.
- Added architecture mapping, terminology notes, gender-language flags, and
  narrow-device review guidance in `docs/i18n-interface-completion.md`.

### Who's Most Likely To Amharic interface Batch 5 (2026-11-03)

- Localized the catalog, how-to, prompt/discussion actions, countdown, and
  zero/one/many session results through the existing `useT()` architecture.
- Kept physical simultaneous pointing, countdown timing, prompts, skipping,
  reporting, and rematches unchanged; no content-deck files changed.
- Avoided duplicating the English-style lead-in before complete Amharic/Mixed
  questions; mapping and native-review notes live in
  `docs/i18n-batch5-most-likely.md`.

### Taboo Amharic interface Batch 4 (2026-11-03)

- Localized the Taboo catalog, how-to, round-ready, active timer/card controls,
  turn summary, result explanations, replay actions, and empty states through
  the existing `useT()` architecture.
- Preserved team assignment, describer rotation, scoring, sudden death,
  pause/resume, deck exhaustion, and rematch behavior; no content-deck files changed.
- Added the mapping and native-review checklist in `docs/i18n-batch4-taboo.md`.
- Typecheck, content validation, party-rule tests, and web export pass. Amharic
  terminology and narrow-device layout still require native sign-off.

### Current-generation celebrity content (2026-10-29)

- Added 53 English-only items designed for younger/current players: 12 each
  for Impostor and Taboo, 11 Quiz questions, 6 Most Likely prompts, 4 Liar
  pairs, 4 Would You Rather dilemmas, and 4 Bomb prompts.
- Ethiopian/current names include Rophnan, Betty G, Jemberu Demeke, Kassmasse,
  Hana Girma, Veronica Adane, Yared Negu, Abdu Kiar, Liya Kebede, and Ruth
  Negga, alongside recognizable African/global names such as Tyla, Tems,
  Burna Boy, Zendaya, and Taylor Swift.
- Quiz facts use artist, UN, Academy, Grammy, and Television Academy sources;
  avoided gossip, follower counts, current chart positions, and relationships.
- Per product direction, this pass remains English-only.

### Ethiopian English content expansion (2026-10-29)

- Added 40 English-only, Ethiopia-connected items across all seven core decks:
  6 each for Impostor, Who’s the Liar, Taboo, Most Likely, Would You Rather,
  and Bomb, plus 4 source-backed Quiz questions.
- Broadened representation beyond the existing food/coffee cluster with Gadaa,
  Irreecha, Harar Jugol, Tiya, Konso, languages, music, transport, markets,
  family voice notes, proverbs, regional dishes, and everyday Addis humor.
- Quiz additions use UNESCO sources and carry a 2026-10-29 verification date.
- Per product direction, this pass did not add or change Amharic fields.

### Sound pass: loudness, web playback, signatures, Bomb fixes (2026-10-28)

- Web sounds now play through one Web Audio context unlocked by the first
  tap (`src/theme/webAudio.ts`, `useSoundEffect.web.ts`). Timer-fired sounds
  (Bomb explosion, time-up, countdown beats, results) were being dropped by
  mobile Safari's tap-only rule for `<audio>`.
- Bomb: fuse and explosion load with the session, so the fuse ticks the
  instant it is lit and the boom always plays. Fuse is now a 4-second loop
  (179 KB, was 36 s / 779 KB) whose loop point sits on a tick.
- Every WAV normalized to one loudness per role; code volumes use
  `SOUND_VOLUME` roles instead of per-call numbers.
- Gimbar: pass is a whoosh (was the Quiz wrong-answer buzz) and the
  forehead 3-2-1 has beats. Mizan's reveal has its own masinko-and-krar cue.
- Each game except Impostor opens with a signature motif. All new sounds are
  synthesized in `scripts/generate-sound-kit.mjs` (krar, kebero, washint,
  tsenatsel and masinko models on qenet scales), so nothing needs licensing.
  Re-run that script after any other sound script; it also normalizes.

### New-game fixes and mascots (2026-10-27)

- Mizan Teams: a match only ends after both teams have had the same number
  of turns. Team B always gets its answer turn, and a tie at the target
  plays another pair of turns. The reveal screen says why play continues.
- Wink Killer: any winked-out player can be brought back from the Out list
  (not only the latest), so a Killer marked out by mistake stays catchable.
- Five new mascot expressions (`gimbar`, `mesob`, `mizan`, `wink`,
  `insider`) generated from the existing moon renders as style references,
  cut out to transparent 512px PNGs, and used on Home and game details.
- Mizan rules copy rewritten around a worked example.

### Five new games: Gimbar, Mesob, Mizan, Wink Killer, Insider (2026-10-26)

- **Gimbar** (heads-up charades): phone sideways on the forehead, card text
  rotated for the room. Native builds tilt to answer via `expo-sensors`
  (screen down = got it, up = pass; re-arms only after returning upright).
  Web and phones without motion use full-screen left/right tap halves. Turn
  summary lets players flip a misread card; per-player standings.
  Deck = 55 new act-it-out cards plus every Taboo target and Impostor word.
- **Mesob** (Fishbowl): players privately write slips (or let the deck pick),
  two random teams, three rounds (describe / one word / act) over the same
  slips. Time left when the basket empties carries into the next round.
- **Mizan** (spectrum guessing): psychic peeks at a hidden target on an SVG
  dial, gives one clue; guessers drag the needle. 4/3/2-point bands. Teams
  mode (first to target, opponents steal 1 with a left/right call) or
  Together mode (fixed rounds, co-op score). 77 original spectrum cards.
- **Wink Killer**: private role deal (1–2 Killers, optional public Detective
  with 3 guesses), then a live board for wink-outs (undoable) and
  accusations. A mis-tapped Killer never ends or reveals the game.
- **Insider**: public Master, secret Insider, Impostor word deck, 3/5/7-minute
  quiz clock (time out = everyone loses), then group or private vote with one
  runoff. Master rotates on rematch.
- Shared building blocks for these five: `createPlayerSetup`,
  `createGameSession`, `HoldToReveal`, `PlayerPicker`, `Scoreboards`,
  `useCountdown` (+ keep-awake during timers). `GAME_SETUP_SPECS` in
  `useGameSetup` drives the shared setup screens for them.
- New accents added to `tokens.ts` (Gimbar, Mesob, Mizan, Wink Killer,
  Insider); mascots reuse existing expressions until dedicated art exists.
- New dependencies: `expo-sensors` (config plugin with motion permission
  text), `expo-keep-awake`.
- Verified: typecheck, content validation, a Node simulation of every new
  machine, and a full browser walkthrough of each game on the web export.
  Tilt itself needs a check on a real iPhone and Android phone.

### Curated English content across all seven games (2026-10-16)

- Reviewed two external candidate batches (382 cards), skipped exact and
  near-duplicate concepts plus weak game fits, and added 127 English-only cards:
  Impostor 26, Liar 15, Taboo 18, Most Likely 25, Would You Rather 25,
  Bomb 10, and Quiz 8.
- Kept current category IDs and Family/Friends-only social levels. Roughly
  half the additions are Ethiopia-connected; football additions are mainly
  global. Verified retained Quiz answers against authoritative sources and
  recorded source links and review dates.
- No new category UI was added; proposed Music, Movies & TV, and Celebrations
  categories remain ideas for later review.

### Quiz and Taboo sound pass (2026-10-16)

- Quiz now has its own short correct and incorrect cues instead of borrowing
  sounds from Taboo and Liar. Both are preloaded for answer feedback.
- Taboo has a dedicated last-three-seconds tick and refreshed warning,
  time-up, correct, and violation cues with a softer percussive edge.
- Shared audio mode setup is cached after the first successful preparation.
  Bomb and Impostor sound choices are unchanged.

### Web game-surface and setup polish (2026-10-16)

- Prevented accidental text selection on the web game surface while preserving
  selection in player-name fields.
- Family and Friends now start selected in all six social games; Quiz keeps its
  separate difficulty defaults, and Spicy stays locked.
- Made home-screen icon metadata explicit and refreshed its cache references.
  After an iPhone still previewed the fallback “C”, switched the Apple touch
  icon link to a new filename (without a query string) to bypass Safari's
  previously cached icon lookup; the conventional root icon remains available.
  Settings now uses the same moon mascot as Home and previews upcoming Amharic
  menus and cards without an “English build” label.

### Spicy content preview locked (2026-10-16)

- Shows Spicy as Coming soon on each social game's content screen while Family
  and Friends stay selectable. The release flag blocks Spicy cards in all six
  social-game deck loaders, including direct or stale setup selections.
- Retains the Spicy decks and consent flow for a later content-reviewed release.

### Home-screen web launch (2026-10-16)

- Added the manifest and iOS standalone links to the SPA HTML template that
  Expo actually exports. The existing manifest and home-screen icons now let
  installed web shortcuts launch without the browser toolbar.
- Web installation can cache the app shell for a later offline start. Optional
  Essential and Full packages are saved only after the player asks.

### Tighter Liar, Most Likely, and Bomb loops (2026-10-15)

- Who’s the Liar drops the empty discussion screen. The speaking order stays on
  the table, and the next action is Choose the Liar (or Start private voting).
- Who’s Most Likely To keeps the prompt on screen through the 3-2-1-POINT
  countdown.
- Tikus Dinich no longer pauses the fuse. The deadline is wall-clock, so
  backgrounding the app cannot stall the explosion.

### English-only public build + session/home P1 pass (2026-10-15)

- Hid the first-launch and Settings language selectors behind product feature
  flags. Existing Amharic interface strings and bilingual deck fields remain in
  source; the public build now consistently forces English until native review.
- Added one shared in-game menu across all seven games with rules, sound,
  vibration, restart-round confirmation, return-to-game, and guarded end-game actions.
- Added a Home **Play again** shortcut that remembers the last-started game and
  returns to its preserved quick setup.
- Split game session views into lazy web chunks, trimmed unused font weights,
  resized the Bomb result artwork, and halved the long fuse WAV sample rate.
  The static web export fell from roughly 14 MB to 8.8 MB.

### Quiz deck to 210, Bomb deck to 136 with first Spicy set (2026-10-15)

- Quiz: 60 → 210 questions, 15 added per category (5 easy / 5 medium / 5 hard),
  so each category now has 21 and each difficulty 70. A 30-question Compete
  game now uses about 1/7 of the deck instead of half. New questions stick to
  durable facts (no current champions or records) and keep Ethiopian content
  spread across Sports, Football, Food, Entertainment, History and Nature as
  well as Ethiopia & Culture.
- Bomb: 54 → 136 prompts (family 73 · friends 43 · spicy 20). Spicy was
  selectable before but had zero cards; it now has a dating / exes / couples
  set in the same tone as the other decks' Spicy cards. Animals & Nature
  deliberately has no Spicy prompts.
- Removed the untracked `scripts/_am_export/` one-off scripts after confirming
  all 180 Most Likely and 170 Would You Rather translations already match the
  live decks.

### Quiz + onboarding fixes (2026-08-20)

- Quiz setup skips the shared Family / Friends / Spicy step and goes straight
  to review — Quiz uses knowledge difficulty instead.
- Quiz Pass & Play no longer shows a "Pass the phone" screen between
  questions; nothing is secret, so it advanced like Compete mode already did.
  The dead handoff phase and component were removed.
- Language gate: the option list now scrolls with Continue pinned in a footer,
  fixing an unreachable Continue button on shorter screens.

### Quiz seventh playable game (2026-08-15)

- Added an equal-weight mode choice before setup: Pass & Play for no-name,
  no-score casual trivia and Compete for 2–12 named players, round-robin turns,
  +1 scoring, ties, and a final leaderboard.
- Added mode-aware quick setup with multi-select categories, Easy / Medium /
  Hard / Mixed knowledge difficulty, and 10 / 20 / 30 total questions.
- Added a state-machine session flow with locked answer selection, randomized
  four-choice positions, explicit answer reveal, optional bilingual explanation,
  setting-aware sound/haptics, Pass & Play handoff pacing, rematches, and
  non-automatic advancement.
- Bundled 60 EN/AM questions: six per category and 20 per difficulty, including
  Ethiopian content both in Ethiopia & Culture and across Football, Sports,
  Entertainment, and Food & Drink.
- Added recent-question preference, safe exhaustion recycling, local card
  reports, Quiz-specific content validation, and optional source metadata.
- Added the owner-provided curious Quiz moon as a clean transparent mascot for
  Home, game detail, mode choice, handoff, and results.

### Filled the categories left empty by the taxonomy migration (2026-08-15)

- Added 164 new items (English + best-effort Amharic) across the 14 categories
  that had 0 cards after the taxonomy migration: Impostor `sports` (20) +
  `ethiopia_and_culture` (20); Liar `football` (15) + `random` (15); Taboo
  `football` (20) + `ethiopia_and_culture` (20); Most Likely
  `entertainment_pop_culture` (15) + `football` (15) + `random` (15) — the
  last of which was missed in the original migration note below and only
  found via a post-fill audit; Would You Rather `entertainment_pop_culture`
  (12) + `football` (12) + `sports` (12) + `random` (12), same audit catch;
  Bomb `football` (6).
- New decks total: Impostor 292, Liar 201, Taboo 370, Most Likely 225, Would
  You Rather 218, Bomb 54 (was 252/171/330/180/170/48).
- **Amharic on the new items is best-effort, not native-reviewed** — worth a
  native-speaker pass before these are treated as ship-quality, same caveat
  as the rest of the deck.
- `npm run validate:content` and `npm run typecheck` both clean after this
  pass (typecheck has unrelated pre-existing failures in `app/game/[gameId]/mode.tsx`
  and `src/domain/quiz/*` from separate in-progress Quiz-game work — not
  touched here).

### Standardized category taxonomy across all six games (2026-08-15)

- Replaced each game's independent, inconsistent category list with a shared
  11-name vocabulary (Everyday Life, Food & Drink, Entertainment & Pop
  Culture, Football, Sports, Places & Travel, School & Work, People &
  Relationships, Ethiopia & Culture, Animals & Nature, Random) — a category id
  like `food_and_drink` now means the same thing, and gets the same icon, in
  every game that has it.
- Re-mapped all ~1,151 existing content items (Impostor 252, Liar 171, Taboo
  330, Most Likely 180, Would You Rather 170, Bomb 48) to the new categories.
  Item `id`s were left untouched (recent-history / exclusion logic is keyed by
  id, never by category).
- Ethiopian content stays distributed across normal topic categories (Tibs in
  Food & Drink, Ethiopian musicians in Entertainment, Addis traffic in
  Ethiopia & Culture) rather than being siloed into one bucket — see
  `CONTENT.md` § Category taxonomy.
- Added an optional `tags?: string[]` field to every content item type for
  sub-topic markers that don't warrant their own category — former top-level
  categories like Friends/Family/Diaspora/Weddings/Absurd/Deep became tags
  under a broader category instead (e.g. Liar's `friends` category → `people_and_relationships`
  + `tags: ["Friends"]`). Would You Rather's `absurd_choices`/`deep_choices`
  (tone, not topic) were individually re-sorted into topical categories with
  an `Absurd`/`Deep` tag.
- Consolidated five separate per-game category-icon maps in
  `app/game/[gameId]/setup/categories.tsx` into one shared `CATEGORY_ICONS`
  map — this also fixes a pre-existing bug where Would You Rather had no icon
  map of its own and silently borrowed Impostor's.
- `scripts/validate-content.mjs` now cross-checks every item's `category_id`
  against that game's `content/categories/*.json` registry and fails the
  build on an orphaned/misspelled id (previously this passed silently and
  just made items unreachable in the UI).
- Fixed `src/content/categories.ts` (`getCategoryName`) to include Bomb's
  categories — it previously covered the other five games only.

### Tikus Dinich sixth playable game (2026-08-07)

- Added a low-friction named-player hot-potato flow: public category, random
  starter, short hidden randomized fuse, and physical answer-and-pass play.
- The app does not track handoffs, lives, eliminations, or a winner. The group
  sees who starts and knows who held the phone when it exploded.
- Added an offline looping fuse cue and explosion effect; both follow the
  app-level Sound setting and the fuse cue stops while paused.
- Added quick setup, shared player/category/content screens, session routing,
  report/history support, a bomb icon/accent, game details, and home catalog row.
- Added the owner-provided nervous crescent mascot holding a lit cartoon bomb; its
  lower silhouette is rounded so only the true right-side crescent horn reads
  as a point, and no separate mechanic badge is used on the home card.
- Bundled 48 English/Amharic category prompts across eight offline groups.
- Product decision: the locked five-game MVP is now a six-game lineup.

### Most Likely countdown clarity (2026-08-07)

- Promoted the physical-pointing countdown to a dedicated full-focus screen
  with room-scale numerals, per-beat motion, synchronized haptics, and offline
  `3 · 2 · 1` / `POINT!` audio cues that follow the Sound setting.

### Cross-game sound cues (2026-08-07)

- Added Taboo warning/final-count/time-up cues plus Correct and Violation
  feedback; Skip remains quiet.
- Added a neutral private-reveal cue for every Liar player plus verdict and
  distinct outcome cues. Impostor remains intentionally sound-free after
  playtesting; its private reveals, accusation, and results use motion/haptics.
- Centralized foreground audio setup and setting-aware effect playback. Home
  game cards and Settings already use vibration-aware shared press haptics.

### Two-Impostor mode restored with full resolution (2026-08-07)

- Added a 1/2 Impostor setup control; two unlocks at the product-spec minimum
  of 8 players and automatically returns to one if the group drops below 8.
- A caught Impostor still gets a final guess. Correct wins for the Impostor
  team; incorrect eliminates that player and starts a second clue, discussion,
  and vote cycle with the remaining players.
- Crew wins only after both Impostors are caught and both guesses are wrong.
  Eliminated players are excluded from later clues, accusations, and votes.
- Updated result copy for plural Impostors and removed the feature from the
  README's out-of-scope list. This section supersedes the 2026-08-06 cut note.

### Game-detail mascot continuity (2026-08-07)

- Replaced the generic game glyph medallion on every game-detail hero with the
  matching expressive moon used by that game's home card.
- Centralized the game-to-expression mapping in `gameMoonExpression.ts` so the
  catalog and detail screens stay visually consistent as mascot art evolves.
- Kept mascots out of setup and core play surfaces; this is a navigation and
  identity cue, not added gameplay decoration.
- Made the detail back button fall back to Home when there is no navigator
  history, avoiding the development-only unhandled `GO_BACK` warning.

### Home library density pass (2026-08-07)

- Kept the crescent mascot as the single home hero and strengthened the wordmark with an intentional portrait lockup.
- Reworked playable games into compact horizontal rows with expressive mascot
  poses, restrained accent washes, and clear navigation affordances.
- Gave each game a purposeful expression of the same crescent mascot without redundant mechanic badges.
- Added transparent masked, detective, pointing, and thinking expressions; Taboo reuses the established shushing pose.
- Simplified playable rows to mascot, full title, and chevron; descriptions and
  session metadata now live on the detail screen, where they do not compete
  with long titles in the home library.

### Amharic decks for all five games (2026-08-07)

Every playable deck now has Amharic fields + category `name_am`:

- Liar 171 · Taboo 330 · Most Likely 180 · Would You Rather 170 · Impostor 252
- Content language EN / Amharic / Mixed applies across all five games
- Native-speaker QA still welcome on tone and phrasing

### Brand icons + Impostor Amharic content (2026-08-06)

- Regenerated `assets/icon.png`, splash, adaptive Android foreground/background/
  monochrome, and favicon from MoonMark geometry (midnight + honey crescent +
  three orbit dots). No EAS profiles yet.
- All 252 Impostor words have `word_am` / `hint_am`; categories have `name_am`.
- Content language EN / Amharic / Mixed unlocked in language gate + Settings.
- Impostor secrets / results use Ethiopic type when content language is am/mixed.
- Other games remain English decks for now.

### Playtest pass 1 cleared (2026-08-06)

Owner playtested on a real phone — all five games okay; no blocking issues
reported. Further polish is elective until the next table finds friction.

### Impostor one shared clue screen (2026-08-06)

After the last role reveal, one clues screen shows who starts + full order.
No per-player “Next player” loop — table gives clues verbally, then
**Start discussion**. Spec §3 Steps 4–5 updated.

### Spicy decks grown (2026-08-06)

Spicy restored in UI, then English decks padded so the tier is playable:

- Impostor 8 → 30 · Liar 2 → 20 · Taboo 0 → 27 · Most Likely 2 → 29 ·
  Would You Rather 24 → 44
- Tone: dating / exes / confessions / social awkwardness (PG-13), not explicit

### Settings about dialogs (2026-08-06)

- Settings About: Privacy + Terms placeholder dialogs (local-only copy).
- Spicy briefly cut then restored the same day.

### 3D MoonFace mascot unlocked (2026-08-06)

§18.8 now allows the soft 3D nightcap mascot for personality moments; flat
`MoonMark` stays the logo. `MoonFace` loads PNGs from `assets/mascot/`
(ready / secret / caught / delighted / loading / comingSoon) on Home, boot,
pass-the-phone, Impostor accusation/results, Liar/Taboo finals, and locked
game details. Style sheet kept in `design-reference/`.

### Flat MoonFace character system (2026-08-06)

Superseded the same day by the 3D unlock above. Brief flat SVG experiment
(Ready / Secret / Caught / Delighted) lived briefly before the product lock
changed.

### Taboo deck exhaustion: fair resolution + no frozen turn (2026-08-06)

Two bugs on the same path. Owner's call was "let the trailing team finish its
turn, then compare."

**1. Matches could be won on a turn advantage.** `beginPlaying` responded to an
empty deck by jumping to `final` and crowning `leadingWinner()` — bypassing the
equal-turns guarantee that the normal ending path enforces. Team A could win
having played one more turn than Team B.

**2. Mid-turn exhaustion froze the turn.** `markCorrect` / `markSkip` /
`markViolation` / `discardCard` all drew via `withNextCard`, which sets
`currentCard: null` while leaving `phase: 'playing'`. Every action then guards
on `!session.currentCard`, so nothing worked until the timer expired.

Fix — new `deckExhausted` flag on the session plus `withNextCardOrRecycle()`:

- Spec §2.6 permits card repeats *only* when the deck is exhausted. That
  allowance is now spent exactly once, to cover the turn the trailing team is
  owed, so no match ends on a turn advantage.
- Mid-turn draws recycle instead of freezing; if even that yields nothing the
  turn closes to `turn_summary` rather than locking up.
- `applyTurnAndAdvance` settles the match once the deck has been recycled and
  turns are equal — checked *before* the sudden-death branch, so the game can't
  open a sudden death there are no cards for.
- If the trailing team truly can't be given its turn, the result is a **tie**:
  comparing scores over unequal turns is the thing being fixed.

Not runtime-verified (no test runner in the repo) — desk-checked across equal
turns, owed turn, mid-turn exhaustion, and the sudden-death collision.

### Two-Impostor mode cut from MVP (2026-08-06)

The app shipped a mode that README "Out of scope" and spec §3.6 both say should
wait for one-Impostor to be stable — and its resolution was genuinely wrong, not
just simplified.

§3.6 requires a second clue-and-vote cycle when a caught Impostor guesses wrong,
and that regular players win *only* after both Impostors are caught.
`machine.ts` did `winner: correct ? 'impostor' : 'crew'`, so a wrong guess ended
the round with the crew winning while the second Impostor sat undetected. Roles
were assigned correctly for two; the round never accounted for the second one.

- New `TWO_IMPOSTOR_ENABLED = false` in `src/domain/impostor/types.ts`, applied
  in `createImpostorSession`'s count clamp. Sessions are always 1 Impostor.
- The 1/2 `Segmented` control is gone from the Impostor quick setup.
- `assignRoles` keeps its two-Impostor support and `impostorCount` stays
  `1 | 2`, so the mode returns by flipping one flag and restoring one block.
- Dropped the now-unused `note` prop from `QuickControlBlock` rather than
  leaving a speculative API behind.

### Taboo deck 150 → 303, Friends tier 20 → 119 (2026-08-06)

Taboo was the only game where a legitimate setup quietly broke: a Friends-only
group had **20 cards**, and `beginPlaying` responds to an exhausted deck by
jumping to `final` and crowning `leadingWinner()` — so the match ended early
with a possibly-undeserved winner rather than an error.

- +153 cards, 33–34 per category across all 9. Family 184 · Friends 119.
- Weighted to the gap: ~2/3 of the new cards are Friends.
- Taboo's `friends` tier means *harder / more niche to describe* (the existing
  Kitfo, Tej, Dulet), not risqué — new cards follow that reading. No Spicy
  written; that tier is still locked and may be cut.
- Existing IDs untouched; the growth diff is purely additive (2295 insertions,
  0 deletions).

**Fixed 3 pre-existing duplicate targets** (all in the original 150). The same
word existed in two categories, and `excludedCardIds` de-dupes by card id, not
by word — so with all categories selected (the default) the same target could
come up twice in one session with a different forbidden list:

- `taboo_everyday_life_027` Backpack → Suitcase (kept in `school`)
- `taboo_places_043` Stadium → Post office (kept in `sports`)
- `taboo_school_071` Teacher → School bell (kept in `jobs`)

IDs preserved so recent-card history and local reports still resolve. All 303
targets are now unique.

### Would You Rather is tap-to-choose, not physical + countdown (2026-08-05)

**Product-spec override — §7.4 and §7.5 steps 3-4 are superseded for this game.**
The spec locks "simultaneous physical choice" with left/right pointing and an
optional 3-second countdown. Owner's call: the ceremony was too much ritual for
the simplest launch game.

- The room argues out loud, then **someone taps the option they agreed on**.
  One verdict per dilemma — no per-player input, so no pass-the-phone.
- Re-tapping the other side changes the verdict, so misreading the table costs
  one tap instead of being a dead end.
- `countdown` phase and `countdownValue` are gone. `WouldRatherPhase` is now
  `choice | discuss | ended`, with `chosen: 'a' | 'b' | null` on the session.
  `beginCountdown` / `tickCountdown` replaced by `chooseSide(side)`.
- Setup and how-to-play copy no longer mention pointing or counting down.

Still true to §7.5 step 3 — no neutral answer, the group must land on one.
**Who's Most Likely To keeps physical pointing and its 3-2-1**; digital voting
for that game is explicitly out of MVP scope (README), so the two games now use
different input models on purpose.

Note: this removes the natural home for the open "group split counters" idea —
a single verdict has no split to count. If that comes back, it needs per-player
tapping, which is the model this change deliberately rejected.

### Who's the Liar? deck 90 → 153 pairs (2026-08-05)
Was the thinnest real deck and the closest game to the hero. Now 17 per
category across all 9, hitting the 150+ launch target from CONTENT.md.

- Family 81 · Friends 70 · Spicy 2 (unchanged — **no new Spicy**, that tier is
  locked and may be cut; writing for it now would be waste).
- Existing IDs untouched and unrenumbered — they are keys in recent-card
  history and local reports. The diff is purely additive: 567 insertions, 0
  deletions.
- New pairs keep the deck's signature real-vs-performed framing ("What do you
  cook to impress someone? / What do you cook when nobody is watching?") so
  answers overlap and the Liar can blend in, per CONTENT.md's rules.

### Quick setup for all five games + merged discussion screens (2026-08-05)

**Quick setup everywhere.** The Impostor overview pattern now covers every
game. `Play` opens `setup/review` for all five; defaults are already playable,
so the only required action is Start game.

- New `src/components/setup/QuickSetup.tsx` — shared chrome (drill-down link
  rows, inline controls, optional More options). All five games use it; the old
  `ReviewChrome` stat-card + Edit-pill layout is gone.
- Inline per game: Impostor — count, category hint, timer · Liar — random answer
  order · Taboo — turn length, target score · Most Likely / Would You Rather —
  session length.
- `setup/options` is now advanced-only and keeps just Impostor (voting mode,
  random start) and Taboo (skip penalty). Liar, Most Likely and Would You
  Rather have nothing left there, so the route redirects back to the overview.
- Drill-downs (players / categories / content) end in **Done → back to the
  overview** for every game, and no longer show a 01/04 progress rail — there
  is no linear journey left to be step 1 of.
- Every session's **Change setup** now returns to the overview instead of
  dropping into `setup/players`.
- Fixed: starting a game only cleared *some* other games' sessions (nobody
  cleared Would You Rather). `useStartGame()` in `review.tsx` now clears all
  four others, so a stale session can never outlive its game.

**Discussion is a moment, not a screen** (Would You Rather + Who's Most Likely
To). Both games pushed a separate discuss screen that re-rendered the same card
*smaller* and added a "Why?" / "Who got the most points?" prompt — taking the
wording away exactly when the room was arguing about it.

- One card, three states: read → count down → locked. The card never moves,
  shrinks, or gets replaced; the countdown runs as an overlay over it.
- The footer keeps the same three slots in every state (disabled while
  counting), so nothing shifts under the argument.
- Machines are unchanged — `choice/prompt → countdown → discuss` still drives
  the stage rail and skip-vs-next semantics. This is a view-only change.

Spec note (AGENTS.md override log): §14.12 lists Discussion as its own screen
in the recommended Would You Rather sequence, and the shared setup journey
implies category → content → options → review. Both are now single overviews /
single cards. §7.5 step 5 is unaffected — nothing stops the group talking, and
the app no longer instructs them to.

### Impostor quick setup (2026-08-05)
- Replaced the mandatory four-step Impostor setup journey with one ready-to-play overview.
- Players, categories, and content remain editable drill-down screens; common hint and timer controls are available inline.
- Advanced voting and starting-player choices live under More options, and Change setup returns to the overview.

### Playability hardening (2026-08-05)
- Persistent recent-card deprioritization and locally reported-card suppression
- Report controls across all five games; Settings reset clears both stores
- Active-session Android Back confirmation and disabled iOS session swipe-back
- Taboo auto-pauses when the app backgrounds
- Content-level availability counts prevent zero-card setup combinations
- Removed setup toggles whose timer/scoring behavior was not implemented
- Would You Rather deck expanded from 50 to 150 dilemmas

### UI restraint pass (2026-08-05)
- Reduced ambient particles, global bloom, card glows, and decorative hairlines
- Simplified home tiles and wordmark; routine setup/game lists no longer stagger in
- Replaced repeated pill treatment with quieter labels and shortened instructional copy
- Kept motion and emphasis for meaningful reveal, countdown, selection, and dialog states

### Would You Rather vertical slice + content validation (2026-08-05)
- Category/content/options/review setup with no player-name detour
- Physical A/B choice, 3-2-1 reveal, discussion, skip, rematch, and results
- 50 curated English dilemmas across all 10 MVP categories
- `npm run validate:content` checks every bundled deck for structural errors

### Who’s Most Likely To vertical slice (2026-08-05)
Playable: optional names → categories → content → card count → prompt → 3-2-1-Point → discuss → end. 153 English prompts.

### Shared session kit + Amharic UI chrome + Taboo (2026-08-05)
- **Session kit** — `SessionShell` + `PassPhoneHandoff` under `src/components/session/` (configurable stage rails)
- **i18n** — `src/i18n/` EN/AM catalogs; Home, Language gate, Settings, session chrome use `useT()`
- **Taboo** — playable vertical slice: teams, timer, Correct/Skip/Violation, turn summary, sudden death, 150 English cards

### Who’s the Liar? vertical slice (2026-08-04)
Playable end to end alongside Impostor:

- Setup — players / categories / content / options / review (game-aware screens)
- Session machine in `src/domain/liar/machine.ts`
- Private question reveal (no “You are the Liar” label)
- Answer order → answers → discussion → private vote + runoff
- Result shows both questions + Liar identity
- English deck: 90 pairs across 9 categories

### Secret-screen privacy + language gate (2026-08-04)
- **Privacy** — screenshot blocking removed (2026-08-06); re-add only if asked.
- **Language gate** — first launch → `/language` (interface EN/AM, content EN
  with Amharic/Mixed marked soon) → Home. Returning users skip. Editable later
  under Settings → Language.

### Reveal polish + Settings + deck growth (2026-08-04)
- **Pass-the-phone** — turn counter, avatar initial, clearer privacy copy.
- **Reveal** — true hold-to-unlock (~480ms ring fill); secret enters from
  `scale(0.96)` + opacity; success haptic; hide on background.
- **Settings** — Sound, Vibration, Reduce motion (persisted); Reset recent cards.
  Vibration gates all haptics; Reduce motion ORs with the OS switch.
- **Deck** — English Impostor words → ~193 (≥30 per category).

### Stronger UI redesign pass (2026-08-04)
Not polish — composition and feel:

- **Home** — brand (moon + CHEREKA CHEWATA) is the hero; playable games share equal tiles under Play; locked games sit quieter under Coming next.
- **Motion** — enter is 240ms strong ease-out from `scale(0.97)` + rise (was 380ms); stagger 40ms; snappier press springs.
- **Segmented** — sliding thumb instead of each option painting its own border.
- **ProgressRail** — shared animated rail for setup + session stages.
- **Game details** — open steps list, no nested “how to play” card shell.
- **GameTile** — equal play surface for playable titles; compact = coming-soon row only.

### In-app dialogs replace system Alert.alert (2026-08-04)
`Alert.alert` renders as a stock OS sheet — white background, system font — which
broke the lit-room aesthetic at every confirmation moment (end game, Spicy
content warning, start errors, exhausted deck).

- `src/components/ui/Dialog.tsx` — glass `Surface` card over a scrim, centred
  (modals are the one place `transform-origin` stays centre), enters from
  `scale(0.94)` + opacity rather than `scale(0)`, `ease-out` ~220ms.
- End-game confirmation moved from a `confirmEndGame()` helper duplicated
  across all 9 session phases into `SessionShell` itself, next to the button
  that triggers it. Phases now just pass the already-confirmed action.
- Replaced in: end game, Spicy content warning (`setup/content-level.tsx`),
  start-session error (`setup/review.tsx`), exhausted-deck notice (result phase).
- Also swapped four hardcoded `'Outfit_900Black'` / `'SpaceMono_700Bold'`
  strings in `ImpostorSessionView.tsx` for `theme/typography.ts`'s `family`
  tokens — same fonts, one source of truth.

### Visual pass — Step 7 tokens actually implemented (2026-08-04)
The locked palette was in place but the rest of the visual system was not, so
every screen fell back to system type on flat fills.

- **Fonts now load.** `tokens.font` roles (Outfit / Plus Jakarta Sans / Space
  Mono / Noto Sans Ethiopic) are real files loaded in `app/_layout.tsx` behind
  the splash. Scale lives in `src/theme/typography.ts`.
- **Atmosphere.** `src/components/ui/Backdrop.tsx` — lamp bloom, accent bloom,
  dust, vignette. Replaces the flat `#0D0B1C` fill on every screen.
- **Surfaces.** Gradient fills + top hairline + coloured glow instead of
  `borderWidth: 1` on flat cards.
- **Icons.** `src/components/ui/Icon.tsx` (Lucide geometry) replaces the emoji
  and text glyphs (⚙︎ ✓ ↑ ↓ ✕ ••••••).
- **Motion + haptics.** `PressableScale`, staggered list entry, timer ring,
  hold-to-reveal pulse — all gated on `useReducedMotion()`.

Token note (per AGENTS.md): `src/theme/tokens.ts` was **added to, not
changed** — `overlay`, `alpha()`, `glow()`, `elevation`. Palette, type roles,
radius, space, motion and game accents are untouched.

New deps: `expo-linear-gradient`, `react-native-svg`, `expo-splash-screen`,
`@expo-google-fonts/*` (outfit, plus-jakarta-sans, space-mono,
noto-sans-ethiopic). `GameCatalogEntry` gained an `icon` field.

### Impostor voting default = group decides (2026-08-04)
- Setup option `votingMode`: `group` (default) | `private`
- Group path: discussion → tap accused (or deadlock → Impostor wins)
- Private path kept as optional anonymous pass-the-phone voting + runoff

### Impostor vertical slice (2026-08-04)
Playable one-Impostor flow end to end:

- Player setup — add / rename / reorder / defaults / last group (AsyncStorage)
- Categories, content level (Spicy acknowledgement), options, review
- Session machine in `src/domain/impostor/machine.ts`
- Pass-the-phone handoff + press-and-hold reveal (hides on background)
- Clues → discussion → accuse / optional private vote → result loop
- Accusation reveal → final guess (Correct / Incorrect) → result
- Rematch (new word, same setup), change setup, home

Routes: `app/game/[gameId]/setup/*`, `app/session/[sessionId].tsx`.
Secrets stay in memory only — never in route params.

### Project foundation (2026-08-04)
- Expo TypeScript app, README / ARCHITECTURE / TASKS / PRODUCT_SPEC
- Design tokens, Home library, English placeholder Impostor deck

---

## Locked product decisions (do not reopen without TASKS note)

- Seven playable games; Impostor remains the hero / first vertical slice.
- One shared phone; no account required; offline play required.
- Family / Friends / Spicy; Spicy off by default.
- Lamp Honey primary CTA.
- Familiar English game names for now.
