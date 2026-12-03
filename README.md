# Emirates Loop

Indoor ride tracker: ride the 618 km Emirates Loop (Abu Dhabi → Dubai → Sharjah → Fujairah → Hatta → Al Ain → Abu Dhabi) on a real map, with Bluetooth speed, cadence and heart-rate sensors.

Built for one rider on a Samsung Galaxy Tab S7+ in Chrome, with a CYCPLUS speed/cadence sensor and an Amazfit Helio Strap.

## What it does

- **Sensors:** any number of Bluetooth sensors at once. Speed (CSC wheel), cadence (CSC crank), heart rate, and smart trainers (FTMS). A CYCPLUS unit in speed mode (blue light) or cadence mode (green light) is detected automatically. Sensors reconnect on their own after a dropout.
- **Real gradients:** elevation comes from the open terrain model (or the GPX file). With "Climbs slow you down" on, your sensor speed counts as flat-road effort and the route's gradient changes your virtual speed.
- **3D road view:** the road follows the real elevation. A photo-real scanned rider whose legs pedal with your cadence, detailed models for the other riders, date palms and traffic (Camry, Patrol). Landmarks at their real places (Burj Khalifa, Burj Al Arab, Sheikh Zayed Grand Mosque), dhows on the water and camels in the desert. City streets have people walking, waving UAE flags, bougainvillea in the median, zebra crossings and bus shelters. Real buildings, parks and water come from OpenStreetMap. Desert, city, oasis and Hajar mountain scenery, green distance signs in English and Arabic, and a rider whose legs follow your cadence (estimated from speed when only a speed sensor is connected).
- **Choose your ride:** when the app opens, continue where your last saved ride ended or start any of the six stages from its beginning (also under *Stages* on the Ride tab), so the 617 km loop is ridden over many sessions. Every ride begins in a roadside car park and rolls out onto the road.
- **Cinematic camera:** the road view glides from the chase view to an aerial, a side and a front view of you, then back (Settings → Display).
- **Other cyclists:** riders to catch and some who come past, plus a group in UAE green. Tuck in close behind one for a slipstream.
- **Challenges:** real climbs, plus a sprint or a 60-second cadence/speed hold every few kilometres. Inflatable arches, a 3-2-1 countdown, a gold rival on the road (a pacer, then your best), a live gap, and gold/silver/bronze medals with confetti, fanfare and XP towards your level.
- **Badges and streaks:** 30 badges (distance, every stage, climbing, long rides, streaks, challenges), shown in History.
- **Time of day:** your clock, sunrise, midday, sunset, night (lit towers, lamplight, stars), or a day passing as you ride.
- **Night-hero mode:** ride as the Shadow Falcon: the same photo-real rider in a proper costume (midnight-blue suit, black chevron yoke edged in gold, black gloves and boots with gold cuffs, a gold belt and buckle, a gold falcon on the chest, and a black cowl with glowing lenses over his own jaw) and a cape that drapes over the bag when slow and billows out behind at speed, on a gunmetal bike with glowing gold wheel rings and a headlight that lights the road, at night under the falcon signal, against comic villains (Sandstorm, The Mirage, Doctor Dune, Captain Haboob, Scorpia, The Tar Baron) who ride in their colours, taunt you and complain when you pass. Chosen at startup or in Settings. All characters are original to this app.
- **Ghost:** replays your best ride second by second.
- **Trustworthy data:**
  - Ride time comes from the clock, not the screen's frame rate, and distance from the sensor.
  - Auto-start and auto-pause.
  - The ride is saved every 5 s and offered back after a crash or reload.
  - Simulated rides never count toward your stats.
- **History:** lap progress by stage, weekly distance, records (longest, best average, fastest 10 km, most climbing), per-ride charts with heart-rate zones, calories and training load.
- **Export:** TCX for Strava or Garmin Connect, plus a full JSON backup and restore.
- **Installable:** add to the home screen from Chrome's menu and it opens full screen and works offline. Map tiles you've ridden through stay cached.
- **Graphics presets:** Battery (30 fps, no shadows), Balanced (60 fps) and Max.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (parsers, ride engine, physics, elevation, route, export)
npm run build      # type-check + production build into dist/
```

Source lives in `app/`. The old single-file app (`index.html` at the repo root) stays live until cut-over.

## Deploy

**Preview (no settings change):** copy the contents of `dist/` into a `next/` folder in the repo and push. The new app is then at `https://ky960.github.io/emirates-loop/next/`, while the old app keeps running at the root.

Both share the same origin, so the new app imports the old app's settings and rides the first time it opens. It stores everything under new keys, so the old app's data is left untouched.

**Cut-over:**
1. Set *Settings → Pages → Source* to **GitHub Actions**.
2. Run the **Deploy** workflow (Actions tab → Deploy → Run workflow). It builds `app/` and publishes it at the site root.

## Kitchen Loop

A phone-first conveyor puzzle game in `kitchen-loop/`, live at `https://ky960.github.io/emirates-loop/kitchen-loop/`. One self-contained page with no build step. It can be added to the home screen and opens full screen with its own icon. Progress (level, stars, mute) is kept in the browser on that device.

From level 15 each level has a challenge, in turn: **Impatient guests** (each guest's clock refills when a dish reaches them; if it runs out after about 34 s they cancel, the order goes to the back of the queue, and three walk-outs lose the level), **Covered lanes** (only the front run of each lane is shown) and **Frozen lanes** (all through the level a lane frosts over for 2 s, then freezes and thaws only after 4 more dishes are served, or straight away if every other lane is empty; the ice goes for a lane whose front a guest wants). From level 30 to 44 two are combined. From level 45 a new dish, the **hot dog**, needs two ingredients: sausages and buns are sent separately, wait on the chef's side board (up to 4 of each, each taking a belt space) and pair into hot dogs; each of these levels also has one challenge. From level 45 the scene also changes from the diner to a food truck in a park: sky, string lights, brick paving, a red truck with wheels and a HOT DOGS sign, and inside a working kitchen: extractor hood, order tickets, a deep fryer with bubbling oil, an assembly station with toppings and sauces, a roller grill with turning sausages, and a neon OPEN sign. In the truck the chef swaps her whites for a red baseball cap with a hot dog badge, a red T-shirt with short sleeves, and a mustard apron. A one-time Food truck card explains hot dogs. From level 61 a second two-ingredient dish joins: **ice cream** (a cone and a scoop, paired on the side board like hot dogs), introduced by a one-time Ice cream card. These levels have 20 orders and 4 extra belt places. From level 75 every level has both dishes plus two challenges, a pair picked at random for each level (the same pair each time it is played), shown on a three-part Challenge card. To stay fair these levels have 18 orders and guests who wait about 50% longer. Levels 91 and 94 use a second shuffle, because the first could not be won in testing. From level 55 birds join in, introduced by a one-time Watch out card: gulls fly over the park, and a dish left on the belt for about 15 s draws one: it circles for about 4 s (tap it to shoo it away), with the dish glowing red, then snatches it and drops the ingredients back at the front of the longest lane. Each snatch costs one of 3 hearts, shared with walk-outs on Impatient guests levels, and losing all 3 loses the level.

Boosters: up to level 40 every level gives one Extra space and one Clear belt. From level 41 you start with none and earn up to three as you serve, as slots fill at a quarter, half and three quarters of the dishes. You pick the first (the game pauses); the other two are random. A Boosters card at the start of every such level explains this and lists the boosters that level can give. The pool is Extra space, Clear belt and Pantry rush (for 5 s the lanes become a pantry of every ingredient; tap any to send it straight to the chef) on every level, plus the matching counter on challenge levels: Calm guests (refill and pause guest clocks for 10 s), Ice pick (melt the frozen lane) or Peek (lift the lids for 10 s). Stars are still 3 minus boosters used, at least 1. A card explains the challenge before the level starts. The level map is a 3D chain of islands in the sea (`map3d.js`, built with a bundled three.js and loaded only when the map opens): three levels per island joined by rope bridges, each area with its own islands and landmarks (diner, clock tower, windmills, lighthouse, hot dog truck, picnic, fountain, giant ice creams, waffle house, cake castles, balloons, trophy). Levels are 3D coins; the current one glows with the little chef beside it. Swipe to travel along the chain and tap a coin to play. If 3D isn't available the 2D map is used.

## Pinfall

A phone-first pin-pull puzzle game in `pinfall/`, live at `https://ky960.github.io/emirates-loop/pinfall/` once this branch is published. One self-contained page with no build step, installable to the home screen. Progress (unlocked levels, stars, coins) is kept in the browser on that device.

Tap a golden pin to slide it out, or a rope to cut it, and get the explorer to the treasure chest. The explorer walks towards the chest by themselves, so clear the way first. Lava, water and coins are simulated cell by cell. Lava burns scorpions and the explorer. Water turns lava into stone you can walk on. A thin puddle of lava (3 cells or less) cools to stone after a moment. Narrow floor grates let liquids drain but are safe to walk over. Dropping a rock (by cutting its rope or pulling the pin under it) crushes what's below. Coins are optional and decide the stars.

**Levers** work barred gates. A gate can be flipped open and shut as often as you like. It cuts through liquid and crushes anything under it as it closes, so it can also catch water or lava and let it go later. Scorpions can see the explorer through bars and walk towards them, so they can be lured onto trapdoors or under a portcullis. A lever on a narrow outlet can stop lava halfway through a pour. Lava melts gold coins. **Pins block each other:** a pin can't slide out while another pin or a shut gate lies across its way. It rattles instead.

50 levels with a rising difficulty curve that dips now and then for a breather. A new idea arrives every few levels (pins, lava, water, ropes, levers, gold, falling bars), and hints appear only when a level brings in something new. The list ends with "Hot seat", "Three levers", "Bait and switch" and "Catch the water". 20 levels are hand-made. The other 30 were built from parts by `pinfall/tools/gen.js` and kept only if the solver could win them and pulling everything at once could not. The order comes from `PF.solve`, an in-game solver that tries every sequence of moves (from cloned game states) and reports the shortest solution and how likely a random player is to win; `pinfall/tools/` holds the generator, the scoring script and `assemble.cjs`, which writes the level list and its solutions. `node pinfall/test/levels.test.cjs` plays every level headless in Chromium over several random seeds: the stored solution of every level (`test/solutions.json`) and the hand-written ones must win, and the wrong orders must not. `node pinfall/test/difficulty.cjs [level numbers]` tries every order of every subset of a level's moves and reports how many win. All characters and art are original and drawn in code.

## Map data

© OpenStreetMap contributors via OpenFreeMap and OpenMapTiles · routing by OSRM · terrain from open elevation tiles on AWS (Mapzen) · offline fallback: Natural Earth (public domain).

## Asset credits

- `app/public/env/quarry_01_1k.hdr`: "Quarry 01" HDRI by Poly Haven (CC0), via the three.js examples.
- `app/public/tex/*`: procedurally generated for this app (CC0).
- `app/public/models/*`: 3D models from Sketchfab under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each was compressed (meshopt geometry, WebP textures, some mesh simplification). The cyclist also gets a painted-on jersey, a helmet and pedalling legs in code, and the Camry's interior was dropped.
  - `cyclist.glb`: ["Rigged cyclist"](https://sketchfab.com/3d-models/rigged-cyclist-ff9f413898844f1d8ee7318f048b3619) by novusod
  - `date_palm.glb`: ["Date Palm"](https://sketchfab.com/3d-models/date-palm-11acf710e6c149daa8d6fb8cdc5d087f) by evolveduk
  - `camry.glb`: ["Toyota Camry 40"](https://sketchfab.com/3d-models/toyota-camry-40-560c174d073f4a10bb153ded41ada8c9) by Ford mondeo
  - `patrol.glb`: ["Nissan Patrol Nismo"](https://sketchfab.com/3d-models/nissan-patrol-nismo-80162fe6fadd4650a2a6c38fca3662a0) by radekstepan
  - `ped_nathan.glb`: ["Nathan Animated 003 - Walking 3D Man"](https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc) by Renderpeople
  - `ped_eric.glb`: ["Eric Rigged 001 - Rigged 3D Business Man"](https://sketchfab.com/3d-models/eric-rigged-001-rigged-3d-business-man-a46bc9f67aaa415bb4f3241eef900e7f) by Renderpeople (walks with Nathan's animation)
  - `ped_claudia.glb`: ["Claudia Rigged 002 - 3D Rigged Business Women"](https://sketchfab.com/3d-models/claudia-rigged-002-3d-rigged-business-women-c659bd0accab47c6bbe390cf822a2b92) by Renderpeople (walks with Nathan's animation)
  - `lm_burj_khalifa.glb`: ["Burj Khalifa Dubai"](https://sketchfab.com/3d-models/burj-khalifa-dubai-f8ec435f7f084037a6e7de3540c19173) by farhad.Guli
  - `lm_burj_al_arab.glb`: ["18-burj-al-arab-jumeirah"](https://sketchfab.com/3d-models/18-burj-al-arab-jumeirah-70302a0ddc804715ae3aa61db8a7d444) by Success isaac
  - `lm_zayed_mosque.glb`: ["Sheikh Zayed Mosque"](https://sketchfab.com/3d-models/sheikh-zayed-mosque-67c1e0727de44c9082d5c8987e1ffb62) by rizariyaz145
  - `dhow.glb`: ["Low Poly Ancient Dhow Ship"](https://sketchfab.com/3d-models/low-poly-ancient-dhow-ship-f25b4552dce24d379833160dd217db84) by Nisa Nurul Azizah
  - `camel.glb`: ["camel"](https://sketchfab.com/3d-models/camel-44ef2ea4b50a49e395e5e3ebbdc99f98) by omarme37
  - `rider_scan.glb` (your rider): ["Urban Cyclist With Backpack"](https://sketchfab.com/3d-models/urban-cyclist-with-backpack-9bbcb7c17ffc412c9f07c975adb2c440) by restore50 (simplified from 760k to 84k triangles; the scanned wheels and crankset replaced with turning ones, and the legs skinned in code so they pedal)
  - `hero_body.glb` (the Shadow Falcon): ["Humanoid Avatar with Rig"](https://sketchfab.com/3d-models/humanoid-avatar-with-rig-995558e2514644909c9037b0e7762855) by 3DStory (animation removed, armour recoloured from blue to dark gunmetal; posed in code to ride the bike; now only a fallback while the suit loads)
