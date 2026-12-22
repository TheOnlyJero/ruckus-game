# Lobby menu icons

Draw over any of these PNGs (same file name, same size, transparent background) and the lobby shows your art. Nothing else needs changing.
They are shown 1:1 (no scaling) on a colour card, so draw them at the size below. The card colours come from `GAME_MODES` in `src/menu/lobbyModes.js`.

| file | size | where it shows |
|---|---|---|
| `mode_versus.png`, `mode_horde.png`, `mode_training.png`, `mode_locked.png` | 64x64 | the big picture on the GAME MODES cards |
| `mode_versus_s.png`, `mode_horde_s.png`, `mode_training_s.png`, `mode_locked_s.png` | 24x24 | the same picture, small, in the GAME MODE bar in the lobby |
| `play_bot.png` | 64x64 | PLAY screen, VERSUS: VS BOT card |
| `play_two.png` | 64x64 | PLAY screen, VERSUS: 2 PLAYER card |
| `play_online.png` | 64x64 | PLAY screen: ONLINE card, in VERSUS and in HORDE |
| `play_solo.png`, `play_coop.png` | 64x64 | PLAY screen, HORDE: SOLO and CO-OP cards |
| `net_host.png`, `net_join.png`, `net_local.png` | 64x64 | multiplayer screen: HOST, JOIN and NO INTERNET cards |
| `net_2p.png`, `net_3p.png`, `net_4p.png` | 64x64 | HOST screen: 2, 3 and 4 PLAYERS cards |

A new game mode: add an entry to `GAME_MODES` in `src/menu/lobbyModes.js`, add its icon names to `ICON_FILES` there, drop the PNGs here, then run `node tools/make_pwa.js`.
After changing a PNG, run `node tools/make_pwa.js` once so phones that already installed the game pick up the new file.
