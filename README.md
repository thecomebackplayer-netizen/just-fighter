# Just Fighter

Thirteen friends. Four places. Zero dignity.

A funny 3D anime fighting game for phones held sideways, set in Samobor: the park behind the museum, the bar Vanda, Trg kralja Tomislava, and the terrace of the restaurant Zlatna kapljica. Nobody gets hurt, the worst that happens is nap time.

## Play it

Phones cannot start the game straight from the files, a browser needs to get it from a web address.

- **On a computer:** install [Node.js](https://nodejs.org), open a terminal in this folder, run `npm install` once and then `npm start`. Open the address it prints.
- **On phones:** put the contents of the folder `website/` on any web host that uses https (Netlify, Cloudflare Pages and similar have free plans). Anybody with that address can play, no account needed. **Play a friend** makes an invite link. Two phones on mobile data sometimes cannot reach each other directly; a relay server (TURN) of your own in `tools/web/relay.json` solves that.

Two phones connect directly to each other. A public server (PeerJS) only introduces them, so the two players' phones can see each other's internet address.

## Controls

| | Phone | Keyboard |
| --- | --- | --- |
| Move, jump, duck | left thumb | W A S D |
| Tap | blue button | J |
| Kick | orange button | K |
| Grab | green button | L |
| Trick (hold towards them for the second one) | purple button | I |
| Mega (when the yellow bar is full) | yellow button | O |
| Block | hold away from them | hold away from them |

New here? Pick **Quick fight**, then **Practice**: ten short lessons.

## Where things are

| | |
| --- | --- |
| `src/` | the game, no build step |
| `src/js/roster.js` | names, colours, lines, health and every move |
| `src/js/sim.js` | the rules of the fight: whole numbers only, 60 steps a second, identical on both phones |
| `src/js/ai.js`, `lessons.js` | computer opponents, practice lessons |
| `src/js/netcode.js`, `transports.js` | online play |
| `src/js/view/` | everything you see: fighters, movement, the four places, effects |
| `src/js/audio.js` | all sound and music, made by the browser, no sound files |
| `website/` | the finished website, made by `npm run web` |
| `tools/` | balance check (`node tools/balance.mjs 40 hard`), balance suggestions (`node tools/tune.mjs`), textures |
| `test/` | automatic checks |

After a change to `src/assets/fighters.json` run `node tools/pack_fighters.mjs`. After a change to the rules, raise `PROTO` in `netcode.js`, so that an old and a new copy refuse to fight each other. Then run `npm run web`.

## Checks

- `npm test`: online rules, repeatability, junk input, and that every fighter can do every lesson
- `node test/ui.mjs`, `node test/touch.mjs wide`, `node test/practice.mjs`, `node test/replay.mjs`, `node test/gang.mjs`: walk through the game on phone-sized screens (need Chrome, see `test/shot.mjs` for its path)
- `node test/duo.mjs tab`: two browsers play a full online match

## Privacy

The photos of the friends, and everything measured from them, are not in this repository. The tools that shaped the faces are left out for the same reason. The game stores only settings, your nickname, your record and a score book (nicknames of friends and results), on the player's own phone. Phones exchange button presses, a nickname, the chosen fighter, and which ready-made shout was picked. Everything received is checked and shown as plain text.

## Credits

three.js and PeerJS (MIT), the fonts Bangers and Baloo 2 (SIL Open Font License), body shapes from MakeHuman (CC0), movement recordings from the CMU motion capture database (mocap.cs.cmu.edu, created with funding from NSF EIA-0196217). Full texts in `src/vendor/LICENSES.txt`.
