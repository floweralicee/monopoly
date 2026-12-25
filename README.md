# MONOPOLY WITH FRIENDS

[Play on Vercel](https://monopolywfriends.vercel.app)

A San Francisco property game for 2–8 friends. Buy neighborhoods, collect rent and trade on a rotating 3D board.

## Play locally

Use Node 24. Run `npm ci`, then `npm run dev`. Open the **Network** URL printed by Vite on every device connected to the same Wi-Fi. Use that URL on the host phone too so the invite link works for friends. Vite proxies game sockets to PartyKit on port 1999.

1. Choose **Create game** and share the link or four-letter code. Each player needs a separate browser profile or device.
2. Pick a name and an available pawn color. Tap **Continue** to share up to three stories or **Skip stories** to leave them out. You can edit stories in the lobby. Each submitted story appears with the writer’s name during a turn and never requires a response.
3. Once everyone saves or skips, the host taps **Start game**. Each player starts with $800. Tap a tile to check its price, rent and owner. Drag horizontally to rotate, vertically to tilt, or pinch to zoom. On desktop use the wheel to zoom or focus a tile and use the arrow keys. The round arrow resets the view.
4. Roll and buy the neighborhood you land on or pass. Rent goes to the owner automatically. Passing Demo Day pays $100. A Waymo ride costs $40.
5. Open **Properties** on your turn to upgrade, sell or offer cash for another player’s property. Each $80 upgrade adds $40 rent, up to twice. The seller can accept or decline. The buyer can cancel a pending offer.
6. When cash runs short, the bank buys back properties at half their cost including upgrades, cheapest first. Players who still cannot pay are out. The last solvent player wins, or the highest net worth wins after 12 rounds. Net worth includes cash and the full purchase and upgrade values. Ties share the win.

## Publish

The live game is at [monopolywfriends.vercel.app](https://monopolywfriends.vercel.app). Use this same URL for every player.

Sign in with `vercel login`. On a new checkout run `vercel link --project series-m --scope floweralicees-projects --yes`. Run `npm run deploy` to publish the client and WebSocket function together. The production project needs a **private** Vercel Blob store connected with OIDC. The linked project already has one. Development uses local storage through PartyKit and never reads the production store.

## Rules and storage

- [src/rules.ts](src/rules.ts) contains the board, prompts, tokens and limits.
- [party/game.ts](party/game.ts) validates actions and builds each player's view.
- [api/ws.ts](api/ws.ts) handles production WebSockets. Each instance watches its active rooms and uses conditional writes to avoid losing simultaneous actions. Rooms stop accepting players and actions 24 hours after creation. Blob storage cleans up expired data separately, at the UTC midnight following a day since the last write.
- [party/server.ts](party/server.ts) provides the local development equivalent. The server runs independently of the host. The active player needs to reconnect to continue if they leave.
- Reopen the same link in the original browser to recover your seat. The seat key is in local storage. Clearing site data or closing a private session loses access to that seat.
- Anyone with the code can join an open lobby. Only share it with friends. The host can review and remove submitted stories before play.

## Verify

Run `npm run test:vercel` with [uv](https://docs.astral.sh/uv/) and Google Chrome with WebGL 2 enabled. Two mobile-sized sessions use different colors, skip stories and play a complete game with touch gestures, a reload, a purchase, an upgrade, a trade and final standings. Set `GAME_URL` to override the site under test or `TEST_STORY=1` to test one optional story.

- `npm run test:vercel:group` connects four sockets to production and checks skipping stories, host reconnect and turn advancement.
- `npm test` covers optional stories, colors, permissions, rent, trades, upgrades, bankruptcy and complete games with 2, 3, 4 and 8 players.
- `npm run test:live` exercises onboarding, seat recovery and four live sockets. Run it while `npm run dev` is running. Set `TEST_HOST` if using a different address from `localhost:5173`.
- `npm run build` type-checks the project and builds the production client.
