# MONOPOLY WITH FRIENDS

[Play on Vercel](https://monopolywfriends.vercel.app)

A San Francisco property game for 2–8 friends. Buy neighborhoods, collect rent and trade on a rotating 3D board.

## Play locally

Use Node 24. Run `npm ci`, then `npm run dev`. Open the **Network** URL printed by Vite on every device connected to the same Wi-Fi. Use that URL on the host phone too so the invite link works for friends. Vite proxies game sockets to PartyKit on port 1999.

1. Choose **Create game** and share the link or four-letter code. Each player needs a separate browser profile or device.
2. Pick a name and an available pawn color. Tap **Continue** to share up to three stories or **Skip stories** to leave them out. You can edit stories in the lobby. With two players each story appears with the writer’s name. With three or more, each landing unlocks a story for everyone except its author while stories last. Guess the author once for a $20 cash bonus, skip, or leave the story until later. Guesses are private. A wrong answer costs nothing. No response is required to continue the game.
3. Once everyone saves or skips, the host taps **Start game**. Each player starts with $800. Tap a tile to check its price, rent and owner. Drag horizontally to rotate, vertically to tilt, or pinch to zoom. On desktop use the wheel to zoom or focus a tile and use the arrow keys. The round arrow resets the view.
4. Roll and buy the neighborhood you land on or pass. Rent goes to the owner automatically. Passing Demo Day pays $100. A Waymo ride costs $40.
5. Open **Properties** on your turn to upgrade, sell or offer cash for another player’s property. Each $80 upgrade adds 75% of the original game rent, rounded to the nearest dollar. You can upgrade twice. The seller can accept or decline. The buyer can cancel a pending offer.
6. When cash runs short, the bank buys back properties at half their cost including upgrades, cheapest first. Players who still cannot pay are out. The last solvent player wins, or the highest net worth wins after 12 rounds. Net worth includes cash and the full purchase and upgrade values. Ties share the win.

## How neighborhood prices work

The board uses a December 2026 snapshot of average monthly one-bedroom asking rents. Divide by 80 and round to the nearest dollar for base rent. For the game purchase price, divide the same monthly figure by 24 and round to the nearest even dollar. This preserves the roughly 30% base rent relative to price and makes half-price sales exact. Game prices are not real estate sale prices.

The links below point to changing market pages. The dollar figures are fixed in [src/rules.ts](src/rules.ts) so every player gets the same prices. For Zumper, use the one-bedroom apartment average under “Compare rent prices”. Chinatown uses the Apartments.com one-bedroom average.

| Neighborhood and source | Monthly 1BR | Game price | Base rent |
| --- | ---: | ---: | ---: |
| [Hayes Valley](https://www.zumper.com/rent-research/san-francisco-ca/hayes-valley) | $4,412 | $184 | $55 |
| [Tenderloin](https://www.zumper.com/rent-research/san-francisco-ca/tenderloin) | $2,185 | $92 | $27 |
| [North Beach](https://www.zumper.com/rent-research/san-francisco-ca/north-beach) | $4,597 | $192 | $57 |
| [SoMa](https://www.zumper.com/rent-research/san-francisco-ca/soma) | $4,329 | $180 | $54 |
| [Pacific Heights](https://www.zumper.com/rent-research/san-francisco-ca/pacific-heights) | $4,240 | $176 | $53 |
| [Mission](https://www.zumper.com/rent-research/san-francisco-ca/mission) | $4,095 | $170 | $51 |
| [Castro](https://www.zumper.com/rent-research/san-francisco-ca/castro) | $4,497 | $188 | $56 |
| [Haight-Ashbury](https://www.zumper.com/rent-research/san-francisco-ca/haight-ashbury) | $4,145 | $172 | $52 |
| [Noe Valley](https://www.zumper.com/rent-research/san-francisco-ca/noe-valley) | $4,203 | $176 | $53 |
| [Dogpatch](https://www.zumper.com/rent-research/san-francisco-ca/dogpatch) | $4,793 | $200 | $60 |
| [Chinatown](https://www.apartments.com/rent-market-trends/chinatown-san-francisco-ca/) | $2,515 | $104 | $31 |
| [Marina](https://www.zumper.com/rent-research/san-francisco-ca/marina) | $5,250 | $218 | $66 |
| [Nob Hill](https://www.zumper.com/rent-research/san-francisco-ca/nob-hill) | $4,195 | $174 | $52 |
| [Presidio](https://www.zumper.com/rent-research/san-francisco-ca/presidio) | $4,225 | $176 | $53 |
| Sunset | $3,924 | $164 | $49 |
| Golden Gate Park (neighboring areas) | $4,020 | $168 | $50 |
| [Bernal Heights](https://www.zumper.com/rent-research/san-francisco-ca/bernal-heights) | $3,402 | $142 | $43 |
| Richmond | $4,080 | $170 | $51 |

The Sunset and Richmond each use the rounded, unweighted mean of their three subareas. Golden Gate Park uses the mean of Inner Sunset and Inner Richmond as a nearby estimate.

- Sunset uses [Inner](https://www.zumper.com/rent-research/san-francisco-ca/inner-sunset) ($3,945), [Central](https://www.zumper.com/rent-research/san-francisco-ca/central-sunset) ($4,026) and [Outer](https://www.zumper.com/rent-research/san-francisco-ca/outer-sunset) ($3,800).
- Richmond uses [Inner](https://www.zumper.com/rent-research/san-francisco-ca/inner-richmond) ($4,095), [Central](https://www.zumper.com/rent-research/san-francisco-ca/central-richmond) ($3,995) and [Outer](https://www.zumper.com/rent-research/san-francisco-ca/outer-richmond) ($4,150).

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

- `npm run test:vercel:group` connects four sockets to production and checks voluntary stories, host reconnect, turn advancement, correct and incorrect guesses and skipping.
- `npm test` covers optional stories, colors, permissions, rent, trades, upgrades, bankruptcy and complete games with 2, 3, 4 and 8 players.
- `npm run test:live` exercises onboarding, seat recovery and four live sockets. Run it while `npm run dev` is running. Set `TEST_HOST` if using a different address from `localhost:5173`.
- `npm run build` type-checks the project and builds the production client.
