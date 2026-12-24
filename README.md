# Series M

*Customize your own monoploy with friends*

A party game for 3–8 friends in the same room. Write three good moments and two mishaps from your year. Roll around San Francisco, guess who wrote each card, then hear the real story.

## Play locally

Use Node 24. Run `npm ci`, then `npm run dev`. Open the **Network** URL printed by Vite on every device connected to the same Wi-Fi. Use that URL on the host phone too so the invite link works for friends. Vite proxies game sockets to PartyKit on port 1999.

1. Choose **Create game** and share the link or four-letter code. Each player needs a separate browser profile or device.
2. Choose a name and emoji and write five cards, each up to 140 characters. The host can review and delete anonymous cards. Their writers must replace them before the game can start.
3. Once everyone is ready, the host taps **Start game**. Turn order is random. Tap a tile to read its effect.
4. Everyone except the author guesses privately. Once all guesses are in, the author taps **It’s me** and tells the story. Anyone can tap **Next**.
5. The last story ends the game. There are no scores or winners.

## Publish

Run `npx partykit login` and complete sign-in, then run `npm run deploy`. The deploy script builds the React client and publishes it alongside the room server. Use the resulting PartyKit URL for both hosting and joining.

## Rules and storage

- [src/rules.ts](src/rules.ts) contains the board, prompts, tokens and limits.
- [party/game.ts](party/game.ts) validates actions and builds each player's view. The roller never draws their own card. If the requested color has no eligible card, the other color is used. If only the roller's stories remain, the die passes to the next player.
- [party/server.ts](party/server.ts) persists each room, resolves movement and skipped turns, and schedules expiry 24 hours after creation. The server runs independently of the host. Rolls, guesses and reveals are manual, so anyone whose input is needed must reconnect to continue.
- Reopen the same link in the original browser to recover your seat and submitted cards. The seat key is in local storage. Clearing site data or closing a private session loses access to that seat.
- Anyone with the code can join an open lobby. Only share it with friends. The host sees submitted card text for review. During guessing the server sends each player only the current card, whether it is theirs, their own choice and the guess count. Author identity and group guesses are sent at reveal.

## Verify

- `npm test` covers every tile, moderation, hidden information, turn permissions, deck fallback, and full games with 3, 4 and 8 players.
- `npm run test:live` exercises onboarding, seat recovery and four live sockets. Run it while `npm run dev` is running. Set `TEST_HOST` if using a different address from `localhost:5173`.
- `npm run build` type-checks the project and builds the production client.
