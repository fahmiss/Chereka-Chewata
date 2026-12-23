# Complete Amharic Interface Pass

**Status:** Implemented — awaiting native-language and narrow-device review  
**Scope:** Catalog, how-to, setup, shared session chrome, gameplay instructions, voting, results, dialogs, accessibility labels, and practice examples  
**Out of scope:** Every game content deck, game mechanics, timers, scoring rules, routing, and UI restructuring

## Architecture and content boundary

- Interface copy lives in `src/i18n/en.ts` and `src/i18n/am.ts` and is read through `useT()` or `translate()`.
- `src/i18n/gameCatalog.ts` maps every game ID to localized catalog metadata without changing the source game definitions.
- `src/domain/howToPlay.ts` now returns localized steps for every playable game.
- Shared setup, session, pass-the-phone, reporting, menu, dialog, and scoreboard components use the same locale source as game-specific screens.
- Result helpers that produce user-visible explanations receive the active interface language.
- Content language remains independent from interface language. No prompt, question, word, identity, category, trivia, or other card data under `content/` was translated or modified.

## Games covered

The completed pass covers Bomb, Would You Rather, Quiz, Gimbar, Mesob, Mizan, Wink Killer, Insider, Ewnet Weyis Saks, and Man Negn, in addition to the previously completed Impostor, Who's the Liar, Taboo, and Who's Most Likely To batches.

## Dynamic copy

All corresponding English and Amharic messages keep the same interpolation fields, including `{name}`, `{n}`, `{total}`, `{count}`, `{round}`, `{team}`, `{points}`, and time values. Player names and resolved game values are interpolated only at display time.

## Language choices and native-review flags

Shared instructions use plural or group-oriented forms. Private player screens retain direct singular address where the interaction is explicitly for one person.

The following choices need native sign-off:

- Borrowed or role-specific terms, especially `ኢምፖስተር`, `ውስጠኛ`, and `የዓይን ጥቅሻ ገዳይ`.
- The localized game names and capitalization of Ewnet Weyis Saks and Man Negn.
- A few earlier approved private-player strings use conventional masculine singular forms such as `ጥያቄህ`, `ተጭነህ`, and `ድምፅህን`. They are intentionally documented rather than silently rewritten without native review.
- The Man Negn prompt was changed to the neutral label `የ{name} ግምት` instead of a gendered direct question.
- Confirm that instructions consistently distinguish a shared phone, an individual secret, and group actions in natural spoken Amharic.

## Narrow-screen review

Existing scroll containers, multiline layouts, Ethiopic UI fonts, and responsive text behavior were preserved. Native-device review should cover the smallest supported width (about 320–360 px):

- [ ] Catalog titles, descriptions, player counts, and durations wrap without clipping.
- [ ] All how-to steps remain readable without covering the footer action.
- [ ] Setup rows and selected-value summaries fit in both languages.
- [ ] Private reveal guidance does not expose or overlap secret content.
- [ ] Long round, discussion, voting, and result messages fit above their actions.
- [ ] Dialog buttons and accessibility labels remain understandable when read aloud.

## Validation

- `npm run typecheck`
- `npm run validate:content`
- `npm run test:party-rules`
- `npx expo export -p web`
- English/Amharic key and placeholder parity check
- `git diff --check`
- Verify `git diff --exit-code -- content`
