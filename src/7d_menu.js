// ============================================================ MENU: one screen at a time. Home, match setup, online and the lobby
const MODES = { siege: ['Siege', 'Hold the city against ten waves'], duel: ['Duel', 'One opponent, your pick'], free: ['Demolition', 'No enemies, just you and a city'], online: ['Online', 'Fight your friends'] };
const UI = { view: 'home', from: null, seq: 0 }, VIEWS = { home: 'vHome', setup: 'vSetup', online: 'vOnline', lobby: 'vLobby' };
const TIPS = ['Arms come off. Take the gun arm first and half the fight is over.', 'Heat is your real health bar. Press C to flush coolant.', 'Raise a block just as the warning ring closes and you parry.', 'F is a rocket punch. Let it recharge and it is a leap.', 'Hold Shift with W to run. Give yourself room to stop.', 'You can pick up girders with G and swing them.', 'Buildings stop shells. They do not stop coilguns.', 'Press V to see your mech from outside.'];
const colHex = v => '#' + v.toString(16).padStart(6, '0'), shortName = k => CHASSIS[k].name.split(' ').pop();
function loadText(t, tip) { $('loading').innerHTML = `<div class="ld"><b>${t}</b><span>${tip || pick(TIPS)}</span></div>`; }
function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 3200); }
function view(v, focus = true) {
  UI.view = v; for (const k in VIEWS) $(VIEWS[k]).hidden = k !== v; $('menu').scrollTop = 0; mechCard();
  if (v === 'setup') { const m = MODES[settings.mode]; $('suT').textContent = m[0]; $('vSetup').classList.toggle('duel', settings.mode === 'duel'); $('suD').textContent = m[1] + '.'; $('foeRow').hidden = settings.mode !== 'duel'; $('diffRow').hidden = settings.mode === 'free'; diffNote(); }
  if (v === 'online') { const off = onClaude(); $('netOff').hidden = !off; $('netOn').hidden = off; netBusy(''); if (!settings.name) { settings.name = pick(['Rivet', 'Anvil', 'Gantry', 'Ballast', 'Piston', 'Girder', 'Mooring', 'Keel']) + ' ' + (1 + Math.random() * 98 | 0); saveSettings(); } $('netName').value = settings.name; }
  if (v === 'lobby') drawLobby();
  if (focus) ({ home: $('modes').querySelector(`[data-v="${settings.mode}"]`), setup: $('go'), online: $('hostGo'), lobby: $('lbGo') })[v]?.focus({ preventScroll: true });
}
const diffNote = () => { $('diffD').textContent = DIFF[settings.diff].d + '.'; };
function goBack() { if (UI.view === 'setup' || UI.view === 'online') { if (!$('netBusy').hidden) return stopNet(); netMsg(''); view('home'); } }
// rebuild what stands behind the menu, keeping the menu itself on screen
let sceneT = 0; function menuRebuild(why, wait = 40) { clearTimeout(sceneT); const s = UI.seq; if (why) { $('busy').textContent = why; $('busy').hidden = false; } sceneT = setTimeout(() => { if (s === UI.seq && G.state === 'menu') menuScene(); $('busy').hidden = true; }, wait); }
function mechCard() {
  const k = settings.mech, C = CHASSIS[k], f = save.fit[k]; $('mcN').textContent = C.name; $('mcR').textContent = C.role + (settings.test ? ', test mode' : ''); $('mcD').textContent = C.desc; $('mcB').innerHTML = [['Speed', C.speed / 30], ['Armour', C.hp / 1.6], ['Boost', C.boost.p / C.boost.cd / 36], ['Weight', C.tons / 3000]].map(([n, v]) => `<span>${n}</span><i style="--v:${Math.round(clamp(v, .08, 1) * 100)}%"></i>`).join(''); $('mcW').textContent = [SLOTS.gun[f.gun], SLOTS.left[f.left], SLOTS.sho[f.sho]].map(a => a?.[0]).filter(Boolean).join(', ');
}
function mechStep(d) { settings.mech = MECHS[(MECHS.indexOf(settings.mech) + d + MECHS.length) % MECHS.length]; saveSettings(); S.beep(700, .05, .08); mechCard(); menuRebuild(''); sendMe(); }
const fillSel = (id, o, key, fn) => { const e = $(id); e.innerHTML = Object.entries(o).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); e.value = settings[key]; e.onchange = () => fn(e.value); };

// ---- fullscreen. Holding on to Esc means the first press pauses the game instead of dropping out of fullscreen
async function fullscreen() { const d = document; try { if (d.fullscreenElement) await d.exitFullscreen(); else { await d.documentElement.requestFullscreen({ navigationUI: 'hide' }); navigator.keyboard?.lock?.(['Escape']).catch(() => { }); } } catch (e) { toast('Your browser blocked that. Press F11 instead.'); } }
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; for (const b of document.querySelectorAll('[data-fs]')) b.textContent = on ? 'Exit fullscreen' : 'Fullscreen'; if (!on) navigator.keyboard?.unlock?.(); });

// ---- the lobby
function copyText(t, b) { const say = ok => { const l = b.querySelector('b'); if (ok) { b.dataset.t ||= l.textContent; l.textContent = 'Copied'; clearTimeout(b._t); b._t = setTimeout(() => { l.textContent = b.dataset.t; delete b.dataset.t; }, 1800); } else toast('Copying was blocked. The code is ' + Net.code); }; try { navigator.clipboard.writeText(t).then(() => say(true), () => say(old())); } catch (e) { say(old()); } function old() { const i = $('linkT'); i.hidden = false; i.value = t; i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } i.hidden = true; return ok; } }
const copyInvite = e => copyText(Net.link || Net.code, e.currentTarget), copyWord = () => Net.link ? 'Copy link' : 'Copy code';
function pilotRow(k, live) {
  const i = Net.info[k], me = +k === Net.id, hst = +k === 1, sp = paintOf(CHASSIS[i.m], i.p), sc = Net.last?.[k], won = Net.last && Net.lastWin === +k, png = me ? '' : Net.ping[k] ? `${Net.ping[k]} ms` : '', sub = [shortName(i.m), live ? '' : SLOTS.gun[i.g]?.[0], png].filter(Boolean).join(', ');
  const st = live ? `<em>${Net.score[k] || 0} ${Net.score[k] === 1 ? 'kill' : 'kills'}</em>` : `<em class="${hst || Net.ready[k] ? 'ok' : ''}">${hst ? 'Host' : Net.ready[k] ? 'Ready' : 'Not ready'}</em>`;
  return `<div class="pl"><i style="background:${colHex(sp.A)}"></i><div><b>${i.n}${me ? ' (you)' : ''}</b><span>${sub}${!live && sc !== undefined ? `. Last match: ${won ? 'won with ' : ''}${sc}` : ''}</span></div>${st}${Net.host && !me ? `<button data-kick="${k}" aria-label="Remove ${i.n}">Remove</button>` : ''}</div>`;
}
function drawLobby() {
  if (!Net.room) return; const L = Object.keys(Net.info), n = L.length, rd = L.filter(k => +k !== 1 && Net.ready[k]).length, h = Net.host; $('lbT').textContent = h ? 'Your match' : `${Net.info[1]?.n || 'Host'}'s match`; $('lbCode').textContent = Net.code; if (!$('lbCopy').dataset.t) $('lbCopy').querySelector('b').textContent = copyWord(); $('lbP').textContent = `Pilots, ${n} of 4`;
  $('lbList').innerHTML = L.map(k => pilotRow(k)).join('') + (n < 4 ? `<div class="pl none">${n < 2 ? 'Waiting for friends to join' : `Room for ${4 - n} more`}</div>` : ''); $('lbHost').hidden = !h; const tn = TIMES_UI[Net.time], wn = WEATHER_UI[Net.weather];
  $('lbInfo').hidden = h; $('lbInfo').textContent = `${MAPS[Net.map].name}. ${Net.time === 'map' ? '' : tn + '. '}${Net.weather === 'auto' ? '' : wn + '. '}First to ${Net.goal} kills wins.`;
  const go = $('lbGo'), me = Net.ready[Net.id]; if (h) { go.textContent = 'Start match'; $('lbSay').textContent = n < 2 ? 'You can start alone. Friends can still join while you play.' : rd === n - 1 ? 'Everyone is ready.' : `${rd} of ${n - 1} ready. You can start anyway.`; } else { go.textContent = me ? 'Ready. Waiting for the host' : 'Ready up'; $('lbSay').textContent = me ? 'Press again if you need more time.' : 'You can still change your mech and loadout.'; } go.setAttribute('aria-pressed', !!me); go.style.opacity = !h && me ? .75 : 1; $('lbLeave').textContent = h ? 'Close match' : 'Leave match';
  if (h) { for (const b of $('lbMaps').children) mark(b, b.dataset.v === Net.map); $('lbGoal').value = Net.goal; $('lbTime').value = Net.time; $('lbWeather').value = Net.weather; } function mark(b, s) { b.classList.toggle('sel', s); b.setAttribute('aria-pressed', s); }
}
function drawPause() { const on = Net.on; $('paT').textContent = on ? `First to ${Net.goal} kills` : 'Paused'; $('linkBox').hidden = !on; $('toLobby').hidden = !(on && Net.host); $('quitB').textContent = HG.range ? 'Back to hangar' : !on ? 'Quit to menu' : Net.host ? 'Close match for everyone' : 'Leave match'; if (!on) return; $('paCode').textContent = Net.code; if (!$('copyLink').dataset.t) $('copyLink').querySelector('b').textContent = copyWord(); $('paList').innerHTML = Object.keys(Net.info).sort((a, b) => (Net.score[b] || 0) - (Net.score[a] || 0)).map(k => pilotRow(k, true)).join(''); }
function netBusy(t) { $('netBusy').hidden = !t; $('netPick').hidden = !!t; $('netBusyT').textContent = t; if (t) $('netStop').focus(); }

// ---- arrow keys and a gamepad walk any screen that is up
const topUi = () => ['help', 'settings', 'pause', 'end', 'menu'].map($).find(e => !e.hidden);
function uiMove(dx, dy) {
  const r = topUi(); if (!r) return; const a = document.activeElement, L = [...r.querySelectorAll('button,input,select')].filter(e => !e.disabled && !e.readOnly && e.offsetParent); if (!L.length) return; if (!L.includes(a)) return L[0].focus(); if (dx && a.type === 'range') { a.value = +a.value + dx * 5; a.dispatchEvent(new Event('input')); return; } if (dx && a.tagName === 'SELECT') { a.selectedIndex = clamp(a.selectedIndex + dx, 0, a.options.length - 1); a.dispatchEvent(new Event('change')); return; }
  const A_ = a.getBoundingClientRect(), ax = (A_.left + A_.right) / 2, ay = (A_.top + A_.bottom) / 2; let b = null, bd = 1e9; for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(), gx = Math.max(0, q.left - A_.right + 1, A_.left - q.right + 1), gy = Math.max(0, q.top - A_.bottom + 1, A_.top - q.bottom + 1), x = (q.left + q.right) / 2 - ax, y = (q.top + q.bottom) / 2 - ay; if (dx ? x * dx <= 2 || gx <= 0 : y * dy <= 2 || gy <= 0) continue; const d = dx ? gx + gy * 4 + Math.abs(y) * .1 : gy + gx * 4 + Math.abs(x) * .1; if (d < bd) { bd = d; b = e; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); }
}
function uiPad() {   // returns true when the press was spent on a screen
  if (!pad.on || !$('loading').hidden) return false; const r = topUi(); if (!r) return false; const s = pad.ly > .6 ? 2 : pad.ly < -.6 ? 1 : pad.lx > .6 ? 4 : pad.lx < -.6 ? 3 : 0, st = s && s !== UI.stick ? s : 0; UI.stick = s;
  if (padHit(12) || st === 1) uiMove(0, -1); if (padHit(13) || st === 2) uiMove(0, 1); if (padHit(14) || st === 3) uiMove(-1, 0); if (padHit(15) || st === 4) uiMove(1, 0);
  if (r.id === 'menu' && (padHit(4) || padHit(5))) mechStep(padHit(5) ? 1 : -1); if (padHit(0)) { const a = document.activeElement; if (r.contains(a)) { initAudio(); a.click(); } else uiMove(0, 1); } else if (padHit(1)) { if (r.id === 'help' || r.id === 'settings') r.hidden = true; else if (r.id === 'menu') goBack(); else if (r.id === 'pause') resume(); } else if (padHit(9) && r.id === 'pause') resume(); return true;
}
addEventListener('keydown', e => {
  const t = e.target, txt = t.tagName === 'INPUT' && t.type === 'text', r = topUi(); if (!r || (typeof binding !== 'undefined' && binding)) return; const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (D && !(txt && D[0]) && t.tagName !== 'SELECT' && !(t.type === 'range' && D[0])) { e.preventDefault(); uiMove(...D); }
  if (e.code === 'Escape' && r.id === 'menu') goBack();
});

function initMenu() {
  $('modes').innerHTML = Object.entries(MODES).map(([k, [n, d]]) => `<button data-v="${k}"><b>${n}</b><span>${d}</span></button>`).join(''); $('modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; initAudio(); S.beep(700, .05, .08); settings.mode = b.dataset.v; saveSettings(); view(settings.mode === 'online' ? 'online' : 'setup'); };
  for (const b of document.querySelectorAll('[data-back]')) b.onclick = goBack; for (const b of document.querySelectorAll('[data-fs]')) b.onclick = fullscreen; $('mcP').onclick = () => { initAudio(); mechStep(-1); }; $('mcX').onclick = () => { initAudio(); mechStep(1); };
  $('go').onclick = startGame; $('mcH').onclick = () => { initAudio(); openShop(false, UI.view === 'setup'); };
  $('netName').oninput = e => { settings.name = e.target.value.slice(0, 14); saveSettings(); }; $('hostGo').onclick = () => { initAudio(); hostOnline(); }; $('joinF').onsubmit = e => { e.preventDefault(); initAudio(); joinOnline($('netCode').value); }; $('netStop').onclick = stopNet; $('lbCopy').onclick = $('copyLink').onclick = copyInvite;
  $('lbMaps').innerHTML = Object.entries(MAPS).map(([k, m]) => `<button data-v="${k}"><b>${m.name}</b></button>`).join(''); $('lbGoal').innerHTML = [3, 5, 10, 15].map(n => `<option value="${n}">${n} kills</option>`).join(''); $('lbGoal').onchange = e => setRoom({ goal: +e.target.value }); const on = (id, f) => { $(id).onclick = e => { const b = e.target.closest('button'); if (b) { S.beep(700, .05, .08); f(b.dataset.v); } }; };
  on('lbMaps', v => { if (v === Net.map) return; settings.map = v; saveSettings(); setRoom({ map: v }); }); const { cycle, ...T } = TIMES_UI, W = { ...WEATHER_UI, auto: 'City default' }; fillSel('lbTime', T, 'time', v => setRoom({ time: v })); fillSel('lbWeather', W, 'weather', v => setRoom({ weather: v }));
  $('lbList').onclick = $('paList').onclick = e => { const b = e.target.closest('[data-kick]'); if (b) kick(+b.dataset.kick); }; $('lbGo').onclick = () => { if (Net.host) openMatch(); else { Net.ready[Net.id] = !Net.ready[Net.id]; S.beep(Net.ready[Net.id] ? 900 : 500, .06, .08); sendMe(); drawLobby(); } }; $('lbLeave').onclick = () => leaveOnline(); $('toLobby').onclick = endMatch;
}
