# SF Wrapped

A browser party game for 3–8 friends. Write true moments, roll around San Francisco and guess who wrote each one.

## Play locally

Use Node 24 and run `npm ci` followed by `npm run dev`. Open the **Network** URL printed by Vite on devices connected to the same Wi-Fi. Start the host on this URL too, so the invite link works on other phones. Vite proxies the game sockets to PartyKit on port 1999.

Each browser profile has one seat per room. For a solo playtest, use three different browsers or profiles. A reload on the original device restores your seat. A private window loses that seat when the window closes.

## Publish

Sign in with `npx partykit login`, then run `npm run deploy`. This builds the site and uploads `dist` and the room server together. Use the resulting PartyKit URL for both hosting and joining. No separate web server or database is needed.

## Rules and storage

- `src/rules.ts` contains the board, decks, points, timing and lap options.
- `party/game.ts` handles actions, scoring and the per-player view. The host can review anonymous cards before the game. Other players only receive their own drafts and the current card. The author is named at reveal.
- `party/server.ts` persists rooms and schedules the next deadline or expiration. Rooms last 24 hours from creation. Anyone with the short code can join an open lobby, so only share it with friends.
- An unanswered guess earns neither side points. An idle turn auto-rolls after 15 seconds. Transit crosses Demo Day for credit when applicable, without chaining into another ride. Finished players still guess and react until everyone finishes.

## Verify

- `npm test`: rules, all tiles, hidden information, scoring, and full games.
- `npm run test:live`: with `npm run dev` running, exercises React onboarding and reconnect plus a four-player socket test. Override `TEST_HOST` if Vite isn't on `localhost:5173`.
- `npm run build`: type check and build for production.
