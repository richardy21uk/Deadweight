// ============================================================ SALVAGE: earn it in fights, spend it in the workshop
const SALV = { jackal: 60, warden: 110, goliath: 220, mawler: 120, bilehorn: 120, tyrannus: 420 };
const UPG = {
  armour: ['Core armour', 'Every section takes 10% more damage before it fails', .1], plates: ['Heavy plating', 'Armour plates hold on 25% longer', .25], melee: ['Servo fists', 'Punches, slams and the blade hit 10% harder', .1], gun: ['Main gun feed', 'Main gun does 12% more damage', .12], lance: ['Lance focus', 'Plasma lance does 15% more damage', .15], missiles: ['Missile racks', 'Two more missiles a volley, 8% faster reload', .08], cooling: ['Heat sinks', 'Heat drains 14% faster', .14], reactor: ['Reactor tuning', 'Core cannon charges 20% faster', .2], engine: ['Drive train', 'Walk 5% faster, turn 5% faster', .05]
}, UCOST = [60, 120, 200, 310, 450];
const PAINTS = [['Factory', null, null, null, 0], ['Night watch', 0x15181c, 0x3a3f46, 0x2fb6c9, 0], ['Harbour red', 0x8c1d1a, 0xc9c5ba, 0x1c1c1e, 0], ['Desert', 0xa98a5a, 0x5e4c33, 0x2a2620, 120], ['Toxic', 0x2c3a1c, 0x14160f, 0xa8e020, 120], ['Arctic', 0xd5dbe0, 0x7d8b98, 0xe0641a, 120], ['Royal', 0x33205c, 0xb79a4a, 0xe8dcc0, 200], ['Corgi', 0xc87a35, 0xf2e8da, 0x2a1c14, 200]];
const save = { salvage: 0, up: {}, paint: 0, paints: [0, 1, 2], best: 0 };
try { const d = JSON.parse(localStorage.getItem('dw_save') || '{}'); save.salvage = Math.max(0, +d.salvage || 0); for (const k in UPG) save.up[k] = clamp(Math.floor(+d.up?.[k] || 0), 0, 5); save.paint = PAINTS[d.paint] ? +d.paint : 0; if (Array.isArray(d.paints)) save.paints = [...new Set([0, 1, 2, ...d.paints.filter(i => PAINTS[i])])]; } catch (e) { for (const k in UPG) save.up[k] ??= 0; }
const keep = () => { try { localStorage.setItem('dw_save', JSON.stringify(save)); } catch (e) { } };
const lvl = k => Net.on ? 0 : save.up[k] || 0, upg = k => 1 + lvl(k) * UPG[k][2];      // online fights are always stock, so nobody buys a win
let earned = 0; function earn(n) { if (Net.on || G.state === 'menu' || settings.mode === 'free') return; save.salvage += n; earned += n; G.payT = 1.6; G.payN = (G.payT > 0 ? G.payN || 0 : 0) + n; keep(); }
const paintOf = (sp, i) => { const p = PAINTS[i]; return p && p[1] !== null ? { ...sp, A: p[1], B: p[2], C: p[3] } : sp; };
function shopHtml() {
  $('shopCash').textContent = save.salvage + ' salvage'; const u = $('shopUp'); u.innerHTML = Object.entries(UPG).map(([k, [n, d]]) => { const l = save.up[k] || 0, c = UCOST[l]; return `<button data-u="${k}" ${l >= 5 || c > save.salvage ? 'disabled' : ''}><b>${n}</b><span>${d}</span><i class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</i><em>${l >= 5 ? 'Maxed' : c + ' salvage'}</em></button>`; }).join('');
  $('shopPaint').innerHTML = PAINTS.map((p, i) => { const own = save.paints.includes(i), sp = paintOf(CHASSIS[settings.mech], i), h = c => '#' + c.toString(16).padStart(6, '0'); return `<button data-p="${i}" class="${save.paint === i ? 'sel' : ''}" ${!own && p[4] > save.salvage ? 'disabled' : ''}><i class="sw"><i style="background:${h(sp.A)}"></i><i style="background:${h(sp.B)}"></i><i style="background:${h(sp.C)}"></i></i><b>${p[0]}</b>${own ? '' : `<em>${p[4]} salvage</em>`}</button>`; }).join('');
}
function openShop(mid) { $('shop').hidden = false; $('shopT').textContent = mid ? `Wave ${G.wave} cleared` : 'Workshop'; $('shopGo').textContent = mid ? `Drop back in for wave ${G.wave + 1}` : 'Done'; G.shopMid = mid; shopHtml(); }
function closeShop() { $('shop').hidden = true; if (G.shopMid) { G.shopMid = false; G.state = 'play'; lastT = performance.now(); lockMouse(); G.player.refit(); } else if (G.state === 'menu') menuScene(); }
function initShop() {
  $('shop').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.u) { const k = b.dataset.u, l = save.up[k] || 0, c = UCOST[l]; if (l < 5 && c <= save.salvage) { save.salvage -= c; save.up[k] = l + 1; S.buy(); } } else if (b.dataset.p) { const i = +b.dataset.p; if (!save.paints.includes(i)) { if (PAINTS[i][4] > save.salvage) return; save.salvage -= PAINTS[i][4]; save.paints.push(i); S.buy(); } save.paint = i; } else return; keep(); shopHtml(); };
  $('shopGo').onclick = closeShop; for (const b of document.querySelectorAll('[data-shop]')) b.onclick = () => { initAudio(); openShop(false); };
}
