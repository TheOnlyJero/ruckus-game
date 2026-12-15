# RUCKUS online relay (Cloudflare Workers, free plan)

This is what lets two phones find each other: **HOST** on one, **JOIN** on the other, and the games on the same Wi-Fi show up in the list.
It only passes messages between the two players; the fight itself runs on the host's device.

## Deploy it once (about 5 minutes, no credit card)

1. Make a free account at https://dash.cloudflare.com/sign-up
2. On a computer with Node installed, in this folder:

       cd relay
       npx wrangler login          # opens the browser, click Allow
       npx wrangler deploy

3. It prints an address like `https://ruckus-relay.YOURNAME.workers.dev`. Open it in a browser: it should say "RUCKUS relay is running."
4. Put that address in `src/net/config.js` as a websocket address (https becomes wss, add /ws at the end):

       export const RELAY_URL = 'wss://ruckus-relay.YOURNAME.workers.dev/ws';

5. Commit and push. Done: the GitHub Pages game now has working ONLINE.

## Good to know
- Free plan limits: 100,000 requests a day (WebSocket messages count 1 for every 20 messages). Going over never charges you; the relay just stops answering until midnight UTC.
- "Nearby" = the same public IP (same Wi-Fi). Phones on mobile data can see strangers on the same carrier address, which is fine: you only ever see open games, and only the host's colour name.
- To try it locally: `npx wrangler dev` then open the game with `?relay=ws://127.0.0.1:8787/ws`.
