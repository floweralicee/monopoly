# MONOPOLY WITH FRIENDS

[Play on Vercel](https://monopolywfriends.vercel.app)

A party game for 2–8 friends in the same room. Write two good moments and one mishap from your year. Roll around San Francisco, guess who wrote each card, then hear the real story.

## Play locally

Use Node 24. Run `npm ci`, then `npm run dev`. Open the **Network** URL printed by Vite on every device connected to the same Wi-Fi. Use that URL on the host phone too so the invite link works for friends. Vite proxies game sockets to PartyKit on port 1999.

1. Choose **Create game** and share the link or four-letter code. Each player needs a separate browser profile or device.
2. Choose a name and emoji and write three cards, each up to 140 characters. The host can review and delete anonymous cards. Their writers must replace them before the game can start.
3. Once everyone is ready, the host taps **Start game**. Turn order is random. Tap a tile to read its effect. Drag horizontally to rotate the board, vertically to tilt, or pinch to zoom. On desktop use the mouse wheel to zoom or focus a tile and use the arrow keys to rotate and tilt. The round arrow resets your view.
4. Everyone except the author guesses privately. Once all guesses are in, the author taps **It’s me** and tells the story. Anyone can tap **Next**.
5. The last story ends the game. There are no scores or winners.

## Publish

The live game is at [monopolywfriends.vercel.app](https://monopolywfriends.vercel.app). Use this same URL for every player.

Sign in with `vercel login`. On a new checkout run `vercel link --project series-m --scope floweralicees-projects --yes`. Run `npm run deploy` to publish the client and WebSocket function together. The production project needs a **private** Vercel Blob store connected with OIDC. The linked project already has one. Development uses local storage through PartyKit and never reads the production store.

## Rules and storage

- [src/rules.ts](src/rules.ts) contains the board, prompts, tokens and limits.
- [party/game.ts](party/game.ts) validates actions and builds each player's view. The roller never draws their own card. If the requested color has no eligible card, the other color is used. If only the roller's stories remain, the die passes to the next player.
- [api/ws.ts](api/ws.ts) handles production WebSockets. Each instance watches its active rooms and uses conditional writes to avoid losing simultaneous actions. Rooms stop accepting players and actions 24 hours after creation. Blob storage cleans up expired data separately, at the UTC midnight following a day since the last write.
- [party/server.ts](party/server.ts) provides the local development equivalent. The server runs independently of the host. Rolls, guesses and reveals are manual, so anyone whose input is needed must reconnect to continue.
- Reopen the same link in the original browser to recover your seat and submitted cards. The seat key is in local storage. Clearing site data or closing a private session loses access to that seat.
- Anyone with the code can join an open lobby. Only share it with friends. The host sees submitted card text for review. During guessing the server sends each player only the current card, whether it is theirs, their own choice and the guess count. Author identity and group guesses are sent at reveal.

## Verify

Run `npm run test:vercel` with [uv](https://docs.astral.sh/uv/) and Google Chrome with WebGL 2 enabled. The test uses two isolated mobile-sized browser contexts, creates a fresh production room with six synthetic stories, checks readiness, touch rotation, pinch zoom, view reset, tile taps, private guessing, a mid-game reload, reveal and advancement, and requires both players to finish. The room expires automatically. Set `GAME_URL` to override the site under test.

- `npm run test:vercel:group` connects four sockets to production and checks simultaneous submissions, a host reconnect, private guessing, reveal and the next turn.
- `npm test` covers every tile, moderation, hidden information, turn permissions, deck fallback, and full games with 2, 3, 4 and 8 players.
- `npm run test:live` exercises onboarding, seat recovery and four live sockets. Run it while `npm run dev` is running. Set `TEST_HOST` if using a different address from `localhost:5173`.
- `npm run build` type-checks the project and builds the production client.
