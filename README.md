# Deadweight

First-person giant mech game for the browser. Pilot a 75 metre mech through destructible cities and fight kaiju, enemy mechs or your friends.

**Play:** https://richardy21uk.github.io/Deadweight/ (once GitHub Pages is on: Settings, Pages, deploy from `main`, `/ (root)`)

## Online

Pick Online, press Host a match, then pause (Esc) and copy the join link. Up to four pilots, first to five kills. The host's tab has to stay open and visible.

Players find each other with PeerJS. The relay for networks that block direct connections is the DogDays one on metered.ca, set by `NET_RELAY` in `src/7c_net.js`.

## Changing it

`index.html` is built, so edit the files in `src/`, then run `npm install` once and `npm run build`. That joins the sources (`build.sh`) and packs the engine, fonts and game into one file (`release.mjs`).

| File | What it holds |
| --- | --- |
| `0_head.html` | Page, menus and styles |
| `1_core.js` | Settings, renderer, input |
| `1b_post.js` | Ambient shading, reflections, light shafts, mist, motion blur |
| `2_audio.js`, `2b_sound.js`, `2c_guns.js` | Synthesised sound, music, guns and weather |
| `2f_bank.js`, `6s_mix.js` | Recorded effects, roars and music: loading, playback and which clip goes with what |
| `2e_cabin.js` | The cockpit voice: what each mech's computer says, and when |
| `2d_voices.js` | Kaiju voices, wet sounds, machinery, city ambience |
| `3_fx.js`, `3b_blast.js` | Particles, debris, beams, fireballs, arcs, shockwaves |
| `4a_plan.js` | City plans: street layout, what stands on each block, landmarks, exploding tanks, the big wheel |
| `4_city.js`, `4b_fine.js` | Cities, collapse, fine damage, rubble |
| `4c_sky.js` | Sun, moon, sky, time of day, weather |
| `4d_street.js` | Vehicles, emergency services, people, trees, street furniture |
| `4f_ruin.js` | Collapse: cracking bodies, dust fronts, frayed edges, glass waves, rubble mounds |
| `5_rigs.js` | Mech and kaiju models, walk cycle |
| `5e_inside.js` | Furnished rooms behind every wall, and the people in them |
| `5f_human.js` | Sculpted people: the one on the windscreen, and the sculpting tool |
| `5g_rooms.js` | Close-up furniture and people indoors |
| `6_units.js`, `6b_melee.js`, `6c_salvage.js` | Weapons, AI, melee, workshop |
| `6d_cine.js` | Entrances, finisher camera, difficulty, key bindings, prompts |
| `4e_cull.js` | Skips distant and off-screen street detail |
| `5a_flesh.js`, `5a_fleshgore.js` | Kaiju: sculpted skin, breathing, necks; blood, gibs, dismemberment |
| `5d_crawl.js` | Kaiju on four legs: lizard gait, rearing up, neck and forelimbs |
| `5b_helm.js` | Mech heads, eye lamps and chest doors |
| `5b_mech.js`, `5c_live.js` | Mech models; pistons, fingers, vents and other moving parts |
| `6e_body.js` | Movement that adapts to buildings, turning a shoulder to fit gaps, hand contact, stumbles, wall impacts |
| `6f_foes.js` | Climber, burrower, flyer, mech squad tactics, boss phases |
| `6g_defend.js` | Siege sites, enemies that attack them, end report |
| `6h_arsenal.js` | Incinerator, scattergun, hull shield, grapple hook |
| `6i_lizard.js` | Bites, forepaw slams, gallop charge |
| `6j_field.js` | Siege run: refits, air strikes, wounded kaiju, ranks |
| `6k_run.js` | Pace throttle, running, skidding to a stop, shoulder barge |
| `6l_rocket.js` | Rocket punch, momentum steering, people hitting the canopy |
| `6m_weapons.js` | Gauss, howitzer, lasers, particle cannon, left-arm guns, shoulder weapons |
| `6n_hangar.js` | The three hangars, loadouts, shop panel, weapons range |
| `6p_fall.js` | Knockdowns, getting up, collapses, flinches and idle gestures |
| `4g_clouds.js` | Ray-marched clouds, far mountains and the far-shore city |
| `4h_bridge.js` | The strait bridge: deck, towers, cables, traffic, and the viaduct that can be knocked down |
| `6o_fuse.js` | Draws each machine as a few merged skins, and builds every shader before the fight |
| `7_cockpit.js`, `7c_net.js` | Cockpit and HUD, online play |
| `7b_hud.js` | The heads-up display: one strip, one alert, one prompt |
| `7d_menu.js` | Main menu, match setup, online lobby, keyboard and gamepad navigation |
| `8_game.js` | Modes, waves, main loop |

Cockpit voice clips live in `voice/` as `<mech>_<line>.ogg`, one set per mech. The words are in the table at the top of `src/2e_cabin.js`. They were recorded with Kokoro TTS (Apache-2.0).

Sound effects, roars and music live in `bank/`. They are synthesised by the scripts in `tools/audio` (`make.py`, `music.py`, `battle.py`). `4i_bay.js` is the bay, `5b_joint.js` the mech shoulders, `6q_lock.js` target lock and look-around, `6r_path.js` how enemies find their way.

 Run the build after changing any.
