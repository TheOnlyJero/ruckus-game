# RUCKUS online relay (Cloudflare Workers, free plan)

This is what lets phones find each other: **HOST** a room for 2, 3 or 4 players on one, **JOIN** on the others, and the games on the same Wi-Fi show up in the list.
It only passes messages between the players; the fight itself runs on the host's device.

## Deploy it once (about 5 minutes, no credit card)

1. Make a free account at https://dash.cloudflare.com/sign-up
2. On a computer with Node installed, in this folder:

       cd relay
       npx wrangler login          # opens the browser, click Allow
       npx wrangler deploy

3. It prints an address like `https://ruckus-game.YOURNAME.workers.dev`. Open it in a browser: it should say "RUCKUS relay is running."
4. Put that address in `src/net/config.js` as a websocket address (https becomes wss, add /ws at the end):

       export const RELAY_URL = 'wss://ruckus-game.YOURNAME.workers.dev/ws';

5. Commit and push. Done: the GitHub Pages game now has working ONLINE.

## Good to know
- Everyone sees every open game. Games from your own Wi-Fi (same public IP) are marked NEAR and listed first.
- The relay only introduces the two phones. Once matched, the game tries a direct phone-to-phone link (WebRTC): on the same Wi-Fi that uses no relay messages at all. A small tag at the bottom left of the match says DIRECT or RELAY. If the direct link can't open (some Wi-Fi networks block phones from seeing each other), the match runs through the relay instead, with less traffic.
- Free plan limits: 100,000 requests a day (WebSocket messages count 1 for every 20 messages). Going over never charges you; the relay just stops answering until midnight UTC.
- To try it locally: `npx wrangler dev` then open the game with `?relay=ws://127.0.0.1:8787/ws`.

## Updating the relay on a computer (needed once for 3 and 4 player rooms)
The first version of the relay only paired 2 players. Rooms for 3 or 4 need this newer `worker.js`. You already have a deployed worker, so just deploy over it (same name, same address; nothing in `src/net/config.js` changes):

    cd relay
    npx wrangler login      # only if it asks
    npx wrangler deploy

If you skip this, the game still works for 2 players and says "RELAY IS OLD: 2 PLAYERS ONLY" when someone tries to host a bigger room.
The LAN server (`node server/lan.js`) has the new protocol built in.

## Updating the relay from a phone (no computer, no npx)
The repo has a GitHub Action (`.github/workflows/deploy-relay.yml`) that runs `wrangler deploy` for you. One-time setup, all in the phone browser:
1. Cloudflare dashboard > your profile > **API Tokens** > Create Token > template **Edit Cloudflare Workers** > copy the token.
2. Cloudflare dashboard > **Workers & Pages**: your **Account ID** is shown in the right-hand column (or in the page address).
3. GitHub repo > **Settings > Secrets and variables > Actions > New repository secret**: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. GitHub repo > **Actions > Deploy relay > Run workflow**. From then on it also runs by itself whenever `relay/` changes on `main`.

Quick alternative with no GitHub secrets: Cloudflare dashboard > Workers & Pages > `ruckus-game` > **Edit code**, paste `relay/worker.js`, **Deploy**.
