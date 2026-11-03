# Amharic Batch 5 — Who's Most Likely To

**Status:** Proposed (mapped + wired) — awaiting native review  
**Scope:** Catalog, how-to, prompt/discussion actions, countdown, session result, and empty result  
**Out of scope:** Prompt-deck translation, session-length setup controls, game mechanics, and UI restructuring

## Architecture and behavior

- Interface copy lives in `src/i18n/en.ts` and `src/i18n/am.ts` through `useT()` / `translate()`.
- Content language remains independent. No files under `content/most_likely/` changed.
- Physical simultaneous pointing remains the only vote mechanic; no digital votes or scoring were added.
- Countdown timing, haptics, sounds, skipping, reporting, prompt counts, and rematches are unchanged.
- English deck entries are fragments after “Who’s most likely to…”. Amharic and Mixed deck entries are complete questions, so the separate lead-in is hidden for those content modes to avoid duplicated or broken Amharic grammar.

## Key map

| Surface | Keys |
|---|---|
| Catalog/details | `mostLikely.name`, `mostLikely.tagline`, `mostLikely.players`, `mostLikely.duration` |
| How-to | `mostLikely.howTo.1`–`mostLikely.howTo.3` |
| Prompt/discussion | `mostLikely.promptProgress`, `mostLikely.fingersUp`, `mostLikely.readInstruction`, `mostLikely.discussInstruction`, `mostLikely.leadIn`, `mostLikely.startCountdown`, `mostLikely.nextPrompt`, `mostLikely.finishSession`, `mostLikely.skipPrompt` |
| Countdown | `mostLikely.pointTogether`, `mostLikely.pointNow`, `mostLikely.point`, `mostLikely.everyonePoints`, `mostLikely.getReady`, `mostLikely.holdChoice`, `mostLikely.chooseTogether` |
| Result | `mostLikely.session`, `mostLikely.wrap`, `mostLikely.summaryOne`, `mostLikely.summaryMany`, `mostLikely.summaryEmpty` |

Shared result controls reuse `common.playAgain`, `common.changeSetup`, and `common.anotherGame` from Batch 4.

## Dynamic placeholders

- Prompt progress preserves `{n}` and `{remaining}`.
- Multi-prompt result copy preserves `{n}`; the implementation uses separate zero, one, and many messages.

## Native-review flags

These best-effort choices need native sign-off:

- Game title: `Who's Most Likely To` → `ማን ይሆን?`.
- Lead-in: `ከሁሉ ይልቅ…` when interface is Amharic and content is English.
- “Fingers up” is rendered by meaning as `ጠቁሙ` rather than literally.
- “That’s a wrap” → `ጨርሰናል!`.
- Confirm the one/many result grammar and whether Ethiopian numerals are desired.
- Confirm the complete-question handling against every reviewed Amharic prompt before enabling Amharic content publicly.

Shared instructions use plural group address throughout.

## Narrow-screen review

Prompt and countdown layouts retain their existing scrolling and centered content. Result text uses the Ethiopic UI font.

Native sign-off should verify at 320 × 568 or the smallest supported device:

- [ ] Catalog title/tagline and all three how-to steps wrap without clipping.
- [ ] Prompt progress, instruction, and both footer actions fit.
- [ ] Long Amharic prompt text remains readable in prompt and countdown cards.
- [ ] `ጠቁሙ!`, countdown guidance, and point-now heading fit without shrinking excessively.
- [ ] Zero, one, and many result messages fit above the result artwork.

## Validation

- `npm run typecheck`
- `npm run validate:content`
- `npm run test:party-rules`
- `npx expo export -p web`
- Verify no files under `content/most_likely/` changed.
