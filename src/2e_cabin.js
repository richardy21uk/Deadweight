// ============================================================ CABIN: every machine talks in a voice of its own. Vanguard is calm and formal, Bulwark slow, blunt and heavy,
// Striker quick and cheeky. Each line is recorded three ways; the caption shows the words that were said
const CABIN = {
  drop: ['Vanguard online. All systems nominal. Good hunting, pilot.', 'Bulwark awake. Armour sealed. Let them come.', 'Striker is hot and humming! Try to keep up.'],
  warning: ['Brace for impact.', 'Big hit coming. Stand firm.', 'Incoming! Move, move!'],
  down: ['Target destroyed.', 'It stays down.', 'Scratch one!'],
  down2: ['Clean kill, pilot.', 'One less.', 'Ha! Did you see that?'],
  lost: ['Core breach. I am sorry, pilot.', 'Core is gone. We held as long as we could.', 'No, no, no! We are losing her!'],
  clear: ['Area clear. Beginning repairs.', 'The line held. Repairs started.', 'All clear! Patch up, quick.'],
  victory: ['The city is safe. Well done, pilot.', 'Nothing got past us. Nothing.', 'And that is how it is done!'],
  apex: ['Category five contact. This one is different.', 'Category five. Finally, a real fight.', 'Category five? Oh, this is going to be good.'],
  kaiju: ['Kaiju contact, closing.', 'Kaiju. Heavy footsteps. I feel them.', 'Kaiju inbound! Here we go!'],
  mechs: ['Hostile mechs, dropping in.', 'Enemy steel on the ground.', 'Bad guys dropping in!'],
  clearsky: ['Skies clearing.', 'Weather is clearing.', 'Hey, blue sky!'],
  cloudy: ['Cloud is building.', 'Clouds coming over.', 'Clouds rolling in.'],
  showers: ['Showers moving in.', 'Rain soon.', 'Bit of rain on the way.'],
  rain: ['Heavy rain inbound. Good for the coolant.', 'Heavy rain. Runs right off us.', 'Here comes the rain. Free cooling!'],
  storm: ['Storm front inbound. Watch for lightning.', 'Storm coming. We are the tallest thing here.', 'Storm! Watch out for the lightning.'],
  fog: ['Fog rolling in. Lock range is dropping.', 'Fog. They cannot see us either.', 'Fog! Can not see a thing out there.'],
  snow: ['Snow inbound. Watch your footing.', 'Snow. Step heavy.', 'Snow! Careful, we are going to slide.'],
  ash: ['Ashfall detected. Cooling will suffer.', 'Ash in the vents. Running hot.', 'Ash in the air. Watch the heat!'],
  surge: ['Electrical surge. Rerouting.', 'Lightning strike. Still standing.', 'Ow! Lightning hit us!'],
  la: ['Left arm destroyed.', 'Left arm is gone. We have another.', 'We lost the left arm!'],
  ra: ['Right arm destroyed. Main gun offline.', 'Right arm gone. Main gun gone.', 'Right arm is off! No main gun!'],
  ll: ['Left leg actuator failure.', 'Left leg failing. Keep walking.', 'Left leg is busted!'],
  rl: ['Right leg actuator failure.', 'Right leg failing. Keep walking.', 'Right leg is busted!'],
  hd: ['Cockpit integrity critical.', 'Cockpit is cracking. Cover it.', 'They are aiming at you! Protect the cockpit!'],
  restart: ['Reactor restarted.', 'Reactor is back.', 'And, we are back!'],
  shutdown: ['Overheat. Reactor shutting down.', 'Too hot. Shutting down.', 'Too hot, too hot! Shutting down!'],
  coolant: ['Coolant flushed.', 'Vents open. Cooling down.', 'Ahh, that is better.'],
  core: ['Core cannon, firing.', 'Opening the core.', 'Core cannon! Light them up!'],
  burrow: ['Contact is below street level. Keep moving.', 'It is under us. Keep walking.', 'It is under the road! Keep moving!'],
  sites: ['Three sites to protect. They are marked on your canopy.', 'Three buildings to guard. Marked. None of them fall.', 'Three places to save. I have marked them for you!'],
  hospital: ['The hospital is under attack.', 'They are hitting the hospital.', 'They are at the hospital! Go, go!'],
  power: ['The power station is under attack.', 'They are hitting the power station.', 'The power station! Get over there!'],
  shelter: ['The shelter is under attack.', 'They are hitting the shelter. People inside.', 'The shelter! There are people in there!'],
  nohospital: ['The hospital is gone.', 'Hospital is down.', 'We lost the hospital.'],
  nopower: ['We have lost the grid. Radar is down.', 'Power is out. No radar.', 'Lights out! Radar is dead.'],
  noshelter: ['The shelter is down.', 'The shelter fell. Make them pay.', 'The shelter is gone. Oh no.'],
  jets: ['Air wing is on the target. Keep it busy.', 'Jets coming. Hold it still for them.', 'Friendly jets, coming in fast!'],
  canopy: ['Canopy breach. Seal your helmet.', 'The glass is gone. Helmet on.', 'Canopy is open! Hold on!'],
  corelow: ['Core integrity critical.', 'Core is failing. Not yet. Not yet.', 'Core is almost gone! Do something!'],
  shbreak: ['Shield is down.', 'Shield broken.', 'Shield popped!'],
  shback: ['Shield restored.', 'Shield is back.', 'Shield is up again!'],
  blind: ['Its aim is gone. Watch the breath.', 'It is half blind now. Watch the fire.', 'It can not see! Watch that breath!'],
  rage: ['Energy spike. It is speeding up.', 'It is angry now. Good.', 'Uh oh, it is getting faster!'],
  nogun: ['It has lost its gun. It is coming to you.', 'No gun left. It will come to us.', 'No more gun! It is charging in!'],
  react: ['Reactor surge detected.', 'Its reactor is running hot.', 'Its reactor is going crazy!'],
  missiles: ['Missiles inbound.', 'Missiles. Brace.', 'Missiles! Dodge, dodge!'],
  heat: ['Heat rising.', 'Running hot.', 'Getting toasty in here!'],
  parry: ['Perfect block.', 'Blocked.', 'Nice block!']
};
const CAB = { who: ['vanguard', 'bulwark', 'striker'], buf: {}, src: null, until: 0, last: {}, pri: false };
const cabMech = () => Math.max(0, CAB.who.indexOf((G.player?.type) || settings.mech));
// what other parts of the game have to say, by the words they used to use
const CABKEY = { 'kaiju-down': 'down', 'mech-down': 'down', 'stay-down': 'down', 'mech-lost': 'lost', 'wave-clear': 'clear', 'wave-kaiju': 'kaiju', 'wave-mechs': 'mechs', execution: 'down2' };
async function cabLoad() { if (!A.ctx) return; const m = cabMech(); for (const k in CABIN) await cabClip(m, k); }
function cabClip(m, k) { // the promise is what's kept, so a line asked for while it is still decoding isn't lost
  const id = CAB.who[m] + '_' + k; if (CAB.buf[id]) return CAB.buf[id]; const b64 = (window.DW_VOICE || {})[id]; if (!b64 || !A.ctx) return Promise.resolve(null);
  return CAB.buf[id] = (async () => { try { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return await A.ctx.decodeAudioData(b.buffer); } catch (e) { return null; } })();
}
// a short chirp from the panel, so you know who is about to speak
const CABPIP = [[[760, 0], [1010, .07]], [[150, 0], [112, .09]], [[1250, 0], [1580, .045], [1900, .09]]];
const CABHI = new Set(['drop', 'lost', 'victory', 'apex', 'kaiju', 'mechs', 'sites', 'clear']);
function say(k, pri = false) {
  k = CABKEY[k] || k; pri ||= CABHI.has(k); if (k === 'down' && Math.random() < .45) k = 'down2'; const L = CABIN[k]; if (!L) return; const m = cabMech(), now = performance.now() / 1000; if (CAB.last[k] && now - CAB.last[k] < (pri ? 3 : 7)) return; if (now < CAB.until && (!pri || CAB.pri)) return; CAB.last[k] = now; CAB.until = now + 2.2; CAB.pri = pri; caption(L[m], 3); if (!settings.voice || settings.sfx < 1 || !A.ctx) return;
  cabClip(m, k).then(b => { if (!b || !A.ctx) return; try { CAB.src?.stop(); } catch (e) { } const t = A.ctx.currentTime + .17, s = A.ctx.createBufferSource(), g = A.ctx.createGain(), r = A.ctx.createGain(); CABPIP[m].forEach(([f, d]) => tone(null, { type: m === 1 ? 'triangle' : 'sine', f, f2: f, dur: m === 1 ? .1 : .055, vol: m === 1 ? .16 : .05, delay: d })); s.buffer = b; g.gain.value = .95; r.gain.value = .07; s.connect(g); g.connect(A.sfx); g.connect(r); r.connect(A.rev); s.start(t); A.mus.gain.setTargetAtTime(settings.music / 100 * .26, t, .08); A.mus.gain.setTargetAtTime(settings.music / 100 * .5, t + b.duration, .4); CAB.src = s; CAB.until = now + b.duration + .35; });
}
const voice = say, loadVoice = () => { };
