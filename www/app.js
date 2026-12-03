/* Aplikant Polska – logika aplikacji. Autor: Zafarbek Ergashov */
(() => {
'use strict';
const VER = '1.1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = window.ic;
const BR = {konst:'Prawo konstytucyjne',cyw:'Prawo cywilne',pcyw:'Postępowanie cywilne',rodz:'Prawo rodzinne i opiekuńcze',hand:'Prawo handlowe',karne:'Prawo karne',pkarne:'Postępowanie karne',kks:'Prawo karne skarbowe',wykr:'Prawo wykroczeń',adm:'Prawo administracyjne',padm:'Postępowanie administracyjne',praca:'Prawo pracy',ue:'Prawo Unii Europejskiej',ustr:'Ustrój zawodów prawniczych'};
const BR_TOP = ['cyw','karne','pcyw','adm','hand','konst'];
const YEARS = [2026, 2025, 2024];
const RANKS = [['Student',0],['Aplikant',1100],['Asesor',1250],['Adwokat',1400],['Mecenas',1600]];
const DUEL_N = 10, SEC = 15, REV = 3500, EXN = 150, EXMIN = 150, PASS = 100, WAIT_MS = 10000, CODE_TTL = 600000;
const DIFF = {pocz:{n:'Początkujący',d:'Bot odpowiada wolniej i częściej się myli',acc:[.45,.55],t:[.55,.95]},apl:{n:'Aplikant',d:'Wyrównana gra, umiarkowane tempo',acc:[.65,.75],t:[.35,.8]},mec:{n:'Mecenas',d:'Szybkie i niemal bezbłędne odpowiedzi',acc:[.88,.95],t:[.15,.5]}};
const SHADOW = {acc:[.65,.80],t:[.27,.8]};
const PL_NAMES = ['Kamila Nowak','Jakub Wiśniewski','Zuzanna Kowalczyk','Michał Lewandowski','Aleksandra Wójcik','Piotr Kamiński','Natalia Zielińska','Tomasz Szymański','Julia Woźniak','Mateusz Dąbrowski','Weronika Kozłowska','Bartosz Jankowski','Oliwia Mazur','Krzysztof Krawczyk','Magdalena Piotrowska','Paweł Grabowski','Karolina Pawłowska','Adam Michalski','Agnieszka Król','Łukasz Wieczorek'];
const SRC = {duel:'Pojedynek',exam:'Egzamin próbny',train:'Szybki trening',bot:'Trening z botem'};
const KEY = 'aplikant-polska-v1';
const def = {name:'',rating:1000,points:0,games:0,wins:0,losses:0,draws:0,correct:0,answered:0,days:[],lastDay:'',streak:0,maxStreak:0,mist:{},okIds:{},hist:[],theme:'light',size:'std',remind:'',exam:null,exams:[],xsrc:'mix',qver:0,branch:'all',year:'all',bot:{diff:'apl',n:10,sec:15},weekPts:0,weekKey:'',badges:{},lastRank:{},rtab:'all',fast:0,mecWin:0};
let S; try { S = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = {...def}; }
for (const [k, v] of Object.entries(S.mist || {})) if (typeof v !== 'object') S.mist[k] = {c:v, src:'duel', t:Date.now(), p:''};
if (typeof S.weekPts !== 'number') S.weekPts = 0;
if (!S.bot || typeof S.bot !== 'object') S.bot = {...def.bot};
if (S.rtab === 'global') S.rtab = 'all'; if (S.rtab === 'weekly') S.rtab = 'week';
if (S.cat && S.cat !== 'all' && !S.branchSet) { S.branchSet = 1; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const isNative = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
const plug = n => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n];
/* ---------- wygląd ---------- */
function applyTheme() { const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.documentElement.dataset.size = S.size === 'large' ? 'large' : 'std'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#132548' : '#6CABDD';
  const SB = plug('StatusBar'); if (SB) { SB.setOverlaysWebView({overlay:false}).catch(() => {}); SB.setBackgroundColor({color:dark ? '#132548' : '#6CABDD'}).catch(() => {}); SB.setStyle({style:dark ? 'DARK' : 'LIGHT'}).catch(() => {}); } }
applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
/* ---------- pomocnicze ---------- */
const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
const short = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[1][0] + '.' : p[0] || '?'; };
const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
const say = t => { const l = $('#live'); l.textContent = ''; setTimeout(() => l.textContent = t, 40); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);
const plural = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
const pyt = n => n + ' ' + plural(n, 'pytanie', 'pytania', 'pytań');
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const rankOf = r => { let x = RANKS[0][0]; for (const [n, m] of RANKS) if (r >= m) x = n; return x; };
const warsawDate = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Warsaw', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date(t));
function weekKey(t = Date.now()) { const d = new Date(warsawDate(t) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
function monthWeeks() { const m = warsawDate().slice(0, 7); const out = []; const d = new Date(m + '-01T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); for (let i = 0; i < 6; i++) { const k = d.toISOString().slice(0, 10); if (k.slice(0, 7) <= m) out.push(k); d.setUTCDate(d.getUTCDate() + 7); } return out; }
const fmt = ms => { ms = Math.max(0, ms); const t = Math.floor(ms / 1000); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); };
const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
const relDay = t => { const d = warsawDate(t), n = warsawDate(); if (d === n) return 'dziś'; if (d === warsawDate(Date.now() - 864e5)) return 'wczoraj'; return new Date(t).toLocaleDateString('pl-PL', {day:'numeric', month:'long'}); };
function tickPassa() { const t = warsawDate(); if (S.lastDay === t) return; const y = warsawDate(Date.now() - 864e5); S.streak = S.lastDay === y ? S.streak + 1 : 1; S.maxStreak = Math.max(S.maxStreak || 0, S.streak); S.lastDay = t; S.days = (S.days || []).concat(t).slice(-60); save(); }
/* ---------- pytania ---------- */
let Q = [], QBY = {}, BRN = {};
const playable = () => Q.filter(q => q.status !== 'outdated');
function setQ(arr) { Q = arr; QBY = {}; BRN = {}; for (const q of Q) { QBY[q.id] = q; if (q.status !== 'outdated') BRN[q.branch] = (BRN[q.branch] || 0) + 1; } }
const pool = () => playable().filter(q => (S.branch === 'all' || q.branch === S.branch) && (S.year === 'all' || q.year === +S.year));
const pickQs = n => { let p = pool(); if (p.length < n) p = playable(); return shuffle(p).slice(0, n); };
const mastery = b => { const ids = playable().filter(q => q.branch === b); return ids.length ? Math.round(100 * ids.filter(q => S.okIds[q.id]).length / ids.length) : 0; };
function track(q, pick, src) { const ok = pick === q.correctAnswer; S.answered++; if (ok) { S.correct++; S.okIds[q.id] = 1; const m = S.mist[q.id]; if (m) { m.c++; if (m.c >= 2) delete S.mist[q.id]; } } else S.mist[q.id] = {c:0, src, t:Date.now(), p:pick && pick !== '-' ? pick : ''}; return ok; }
/* ---------- odznaki ---------- */
const BADGES = [
 ['first','Pierwszy pojedynek','trophy',() => S.games >= 1],
 ['s7','Seria 7 dni','flame',() => (S.maxStreak || 0) >= 7],
 ['w10','10 wygranych','medal',() => S.wins >= 10],
 ['exam','Egzamin zdany','doc',() => (S.exams || []).some(x => x.s >= PASS && (x.n || EXN) >= 140)],
 ['fast','Błyskawica','bolt',() => S.fast > 0 && S.fast <= 2000],
 ['c100','100 poprawnych','check',() => S.correct >= 100],
 ['s30','Seria 30 dni','flame',() => (S.maxStreak || 0) >= 30],
 ['w50','50 wygranych','medal',() => S.wins >= 50],
 ['mec','Mecenas','gavel',() => S.mecWin > 0],
 ['top10','Top 10','trophy',() => !!S.top10],
 ['allbr','Wszystkie działy','cat',() => Q.length > 0 && Object.keys(BR).every(b => !BRN[b] || playable().some(q => q.branch === b && S.okIds[q.id]))],
 ['a1000','1000 odpowiedzi','history',() => S.answered >= 1000]];
function checkBadges() { let n = 0; for (const [k, l, , f] of BADGES) if (!S.badges[k] && f()) { S.badges[k] = Date.now(); n++; setTimeout(() => toast('Nowa odznaka: ' + l), 400 + (n - 1) * 2700); } if (n) save(); }
const badgeCount = () => BADGES.filter(b => S.badges[b[0]]).length;
/* ---------- Firebase ---------- */
let db = null, uid = null, off = 0, online = false, authUser = null;
const now = () => Date.now() + off;
const ready = () => !!(db && uid);
function fbInit() {
  if (!window.FB_CONFIG || !window.firebase) return;
  try {
    firebase.initializeApp(window.FB_CONFIG); db = firebase.database();
    firebase.auth().onAuthStateChanged(u => { authUser = u; if (u) { uid = u.uid; pushProfile(); checkLink(); syncQuestions(); if (['home','profile','duel','invite','rank'].includes(view)) render(); } else firebase.auth().signInAnonymously().catch(() => {}); });
    db.ref('.info/serverTimeOffset').on('value', s => off = s.val() || 0);
    db.ref('.info/connected').on('value', s => { online = !!s.val(); });
  } catch (e) { console.warn(e); db = null; }
}
function pushProfile() { if (!ready() || !S.name) return; db.ref('users/' + uid).update({name:S.name.slice(0, 24), rating:S.rating, games:S.games, wins:S.wins, points:S.points, ts:firebase.database.ServerValue.TIMESTAMP}).catch(() => {}); }
function addWeekly(p) { if (p <= 0) return; const wk = weekKey(); if (S.weekKey !== wk) { S.weekKey = wk; S.weekPts = 0; } S.weekPts += p; save(); if (!ready() || !S.name) return; db.ref('weekly/' + wk + '/' + uid).set({name:S.name.slice(0, 24), pts:S.weekPts}).catch(() => {}); }
function syncQuestions() { if (!ready()) return; db.ref('meta/qver').once('value').then(s => { const v = s.val() | 0; if (v > (S.qver || 1)) return db.ref('questions').once('value').then(qs => { const arr = qs.val(); if (Array.isArray(arr) && arr.length > 100 && arr[0].branch) { setQ(arr.filter(Boolean)); try { localStorage.setItem(KEY + '-q', JSON.stringify(arr)); } catch (e) {} S.qver = v; save(); toast('Zaktualizowano bazę pytań'); } }); }).catch(() => {}); }
/* ranking */
const LB = {}, LBP = {};
function loadLB(tab) { if (!ready()) return; const c = LB[tab]; if (LBP[tab] || (c && Date.now() - c.t < 60000)) return;
  let p;
  if (tab === 'all') p = db.ref('users').orderByChild('rating').limitToLast(500).once('value').then(s => { const a = []; s.forEach(c => { const v = c.val(); if (v && v.name) a.push({id:c.key, n:v.name, v:v.rating | 0, w:v.wins | 0}); }); return a; });
  else { const wks = tab === 'week' ? [weekKey()] : monthWeeks(); p = Promise.all(wks.map(w => db.ref('weekly/' + w).orderByChild('pts').limitToLast(300).once('value'))).then(ss => { const m = {}; ss.forEach(s => s.forEach(c => { const v = c.val(); if (!v || !v.name) return; const o = m[c.key] = m[c.key] || {id:c.key, n:v.name, v:0}; o.v += v.pts | 0; o.n = v.name; })); return Object.values(m); }); }
  LBP[tab] = 1;
  p.then(list => { list.sort((a, b) => b.v - a.v); LB[tab] = {t:Date.now(), list}; const me = list.findIndex(x => x.id === uid); if (tab === 'all' && me >= 0 && me < 10 && list.length >= 10) { S.top10 = 1; checkBadges(); } })
   .catch(() => { LB[tab] = {t:Date.now() - 45000, list:[], err:1}; })
   .then(() => { LBP[tab] = 0; if ((view === 'rank' && (S.rtab || 'all') === tab) || (tab === 'all' && ['home','profile'].includes(view))) render(); }); }
/* logowanie Google */
async function googleSignIn() {
  if (!window.firebase || !db) { toast('Logowanie wymaga internetu'); return; }
  try {
    let cred;
    if (isNative) { const FA = plug('FirebaseAuthentication'); if (!FA) { toast('Logowanie Google jest niedostępne'); return; } const r = await FA.signInWithGoogle({skipNativeAuth:true}); const tok = r.credential && r.credential.idToken; if (!tok) throw new Error('no token'); cred = firebase.auth.GoogleAuthProvider.credential(tok); }
    const auth = firebase.auth(); const cur = auth.currentUser;
    try {
      if (cred) { if (cur && cur.isAnonymous) await cur.linkWithCredential(cred); else await auth.signInWithCredential(cred); }
      else { const p = new firebase.auth.GoogleAuthProvider(); if (cur && cur.isAnonymous) await cur.linkWithPopup(p); else await auth.signInWithPopup(p); }
    } catch (e) {
      if (e && e.code === 'auth/credential-already-in-use') { const c = e.credential || cred; await auth.signInWithCredential(c); const v = (await db.ref('users/' + auth.currentUser.uid).once('value')).val(); if (v) { S.name = v.name || S.name; S.rating = v.rating || S.rating; S.games = Math.max(S.games, v.games || 0); S.wins = Math.max(S.wins, v.wins || 0); S.points = Math.max(S.points, v.points || 0); save(); } }
      else throw e;
    }
    const u = firebase.auth().currentUser; authUser = u; uid = u.uid; if (u && !S.name && u.displayName) { S.name = u.displayName.slice(0, 24); tickPassa(); save(); }
    toast('Połączono z kontem Google'); pushProfile(); if (view === 'onb') go('home', true); else render();
  } catch (e) { console.warn(e); toast('Nie udało się zalogować przez Google'); }
}
async function signOut() { try { const FA = plug('FirebaseAuthentication'); if (FA) await FA.signOut(); } catch (e) {} await firebase.auth().signOut(); toast('Wylogowano'); render(); }
/* przypomnienie */
async function setReminder(hhmm) { const LN = plug('LocalNotifications'); if (!LN) { toast('Przypomnienia działają w aplikacji na Androida'); return; }
  try { await LN.cancel({notifications:[{id:1}]}).catch(() => {}); if (hhmm) { const p = await LN.requestPermissions(); if (p.display !== 'granted') { toast('Brak zgody na powiadomienia'); return; } const [h, m] = hhmm.split(':').map(Number); await LN.schedule({notifications:[{id:1, title:'Aplikant Polska', body:'Czas na naukę – 10 pytań z podstawą prawną czeka na Ciebie.', schedule:{on:{hour:h, minute:m}, allowWhileIdle:true}}]}); }
    S.remind = hhmm; save(); toast(hhmm ? 'Przypomnienie: codziennie o ' + hhmm : 'Przypomnienie wyłączone'); render(); } catch (e) { console.warn(e); toast('Nie udało się ustawić przypomnienia'); } }
/* ---------- nawigacja ---------- */
let view = 'home', stack = [];
const TOP = ['home','duel','exam','profile'];
const NONAV = ['onb','match','result','review','invite','xq','xmap','xres','branches','mistakes','rank','badges','bot','source','privacy','about','search'];
function go(v, reset) { if (v !== view) leaveCleanup(v); if (reset || TOP.includes(v)) stack = []; else if (v !== view) stack.push(view); view = v; render(); window.scrollTo(0, 0); const h = $('#app h1'); if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); } }
function back() { const p = stack.pop(); if (p) { leaveCleanup(p); view = p; render(); window.scrollTo(0, 0); } else go('home', true); }
function render() { const f = V[view]; const nav = !NONAV.includes(view); $('#app').classList.toggle('nonav', !nav); $('#app').innerHTML = f ? f() : ''; $('#nav').style.display = nav ? '' : 'none'; if (nav) renderNav(); afterRender(); }
function renderNav() { const t = [['home','home','Start'],['duel','gavel','Pojedynek'],['exam','doc','Egzamin'],['profile','user','Profil']]; $('#nav').innerHTML = `<div>${t.map(([v, i, l]) => `<button data-go="${v}" class="${view === v ? 'on' : ''}" ${view === v ? 'aria-current="page"' : ''}>${ic(i, 24)}<span>${l}</span></button>`).join('')}</div>`; }
const V = {};
const tb = (title, opts = {}) => `<div class="tb"><button class="ib" data-act="${opts.close ? 'close' : 'back'}" aria-label="${opts.close ? 'Zamknij' : 'Wstecz'}">${ic(opts.close ? 'close' : 'back', 24)}</button><h1>${esc(title)}</h1>${opts.right || ''}</div>`;
const hdr = (t, s) => `<header class="hdr"><h1>${esc(t)}</h1>${s ? `<p>${esc(s)}</p>` : ''}</header>`;
const li = (act, icon, t, s, extra = '') => `<button class="li" ${act}><span class="ibg">${ic(icon, 22)}</span><span class="sp col"><span class="tt">${esc(t)}</span>${s ? `<span class="st">${esc(s)}</span>` : ''}</span>${extra || `<span class="chev">${ic('chev', 22)}</span>`}</button>`;
/* ---------- logowanie ---------- */
V.onb = () => `<div class="col" style="align-items:center;text-align:center;padding-top:72px;gap:14px"><div class="logo">${ic('gavel', 50)}</div><h1 class="serif" style="font-size:34px;margin:14px 0 0;color:var(--ink2)">Aplikant Polska</h1><p style="margin:0 24px;font-size:15px;color:var(--ink2);opacity:.85">Przygotowanie do egzaminu wstępnego<br>na aplikację adwokacką i radcowską</p></div>
<form class="card" id="onbf" style="margin-top:44px;display:grid;gap:14px"><label class="med" for="nm" style="color:var(--ink)">Jak mamy się do Ciebie zwracać?</label><input class="txt" id="nm" maxlength="24" placeholder="Twoje imię" autocomplete="given-name" value="${esc(S.name)}" required><button class="btn">Rozpocznij</button><div class="small mute" style="text-align:center">lub</div><button type="button" class="btn out" data-act="google">${ic('google', 20)}Kontynuuj z kontem Google</button></form>
<p class="note" style="margin-top:20px">Aplikacja nie jest oficjalnym produktem Ministerstwa Sprawiedliwości. Pytania pochodzą z publicznie udostępnionych zestawów egzaminacyjnych.</p>`;
/* ---------- start ---------- */
const BANNERS = [
 {tag:'Online', icon:'gavel', t:'Pojedynek 1 na 1', d:`Kto wie więcej? ${DUEL_N} pytań, ${SEC} sekund na odpowiedź. Szybsza odpowiedź daje więcej punktów.`, b:'Graj', go:'duel'},
 {tag:'Offline', icon:'doc', t:'Egzamin próbny', d:`${EXN} pytań, ${EXMIN} minut, próg ${PASS} pkt. Pełna symulacja egzaminu wstępnego.`, b:'Rozpocznij', go:'exam'},
 {tag:'Nauka', icon:'bolt', t:'Szybki trening', d:'10 pytań z podstawą prawną i wyjaśnieniem po każdej odpowiedzi.', b:'Ćwicz', act:'train'}];
const statsCard = () => `<div class="card" style="padding:18px 8px"><div class="stats"><div><b>${S.games}</b><span>Pojedynki</span></div><div><b>${S.wins}</b><span>Wygrane</span></div><div><b>${S.answered ? Math.round(100 * S.correct / S.answered) : 0}%</b><span>Skuteczność</span></div></div></div>`;
function passaCard() { const names = ['Pn','Wt','Śr','Cz','Pt','So','Nd']; const t = warsawDate(); const d0 = new Date(weekKey() + 'T12:00:00Z'); const set = new Set(S.days || []);
  return `<div class="card stack"><div class="row"><span class="t16">Passa</span><span class="sp"></span><span class="row" style="gap:4px;color:var(--or);font-size:14px;font-weight:500">${ic('flame', 18)}${S.streak} ${plural(S.streak, 'dzień', 'dni', 'dni')} z rzędu</span></div><div class="week">${names.map((n, i) => { const d = new Date(d0); d.setUTCDate(d.getUTCDate() + i); const k = d.toISOString().slice(0, 10); const on = set.has(k); return `<div class="${on ? 'on' : ''} ${k === t ? 'now' : ''}"><i>${on ? ic('check', 18) : ''}</i>${n}</div>`; }).join('')}</div></div>`; }
function podium(list, unit) { const p = [list[1], list[0], list[2]]; const cls = ['', 'g', 'br'], lab = ['II', 'I', 'III'], pos = [2, 1, 3];
  return `<div class="podium">${p.map((x, i) => `<div>${i === 1 ? `<span style="color:var(--gold);margin-bottom:6px">${ic('trophy', 26)}</span>` : ''}<div class="pav ${cls[i]}">${x ? esc(ini(x.n)) : '–'}<em>${pos[i]}</em></div><span class="pn">${x ? esc(short(x.n)) : '—'}</span><span class="pv">${x ? num(x.v) + ' ' + unit : '&nbsp;'}</span><div class="step ${cls[i]}"><b>${lab[i]}</b><span>MIEJSCE</span></div></div>`).join('')}</div>`; }
function myPos(tab = 'all') { const c = LB[tab]; if (!c || !uid) return 0; const i = c.list.findIndex(x => x.id === uid); return i >= 0 ? i + 1 : 0; }
V.home = () => { const c = LB.all; const mc = Object.keys(S.mist).filter(id => QBY[id] && QBY[id].status !== 'outdated').length; const pos = myPos();
  return `${hdr('Aplikant Polska', 'Egzamin wstępny na aplikacje prawnicze 2027')}<div class="abar"><button class="ib" data-go="search" aria-label="Szukaj pytań">${ic('search', 24)}</button><button class="ib" data-act="more" aria-label="Więcej opcji">${ic('more', 24)}</button></div>
<div class="stack" style="padding-bottom:16px"><div class="carousel" id="car">${BANNERS.map(b => `<section class="banner"><div class="row" style="width:100%"><span class="tag">${b.tag}</span><span class="sp"></span>${ic(b.icon, 28)}</div><h2>${b.t}</h2><p>${b.d}</p><button class="btn sky" ${b.go ? `data-go="${b.go}"` : `data-act="${b.act}"`}>${b.b}</button></section>`).join('')}</div><div class="dots" id="dots" aria-hidden="true">${BANNERS.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
${statsCard()}${passaCard()}
<div class="sh"><span>Najlepsi w rankingu</span><button data-go="rank">Pełny ranking ›</button></div>
<div class="card" style="padding:0;overflow:hidden">${c && c.list.length ? podium(c.list, 'ELO') : `<p class="note" style="padding:24px 12px">${ready() ? (c && c.err ? 'Nie udało się wczytać rankingu.' : c ? 'Ranking jest jeszcze pusty – zagraj pierwszy pojedynek!' : 'Wczytywanie rankingu…') : 'Ranking jest dostępny po połączeniu z internetem.'}</p>`}</div>
<div class="sh"><span>Nauka i postępy</span></div>
<div class="grid2"><button class="tile" data-go="badges"><span class="ibg">${ic('medal', 22)}</span><span class="col"><span class="t16">Odznaki</span><span class="small mute">${badgeCount()} z ${BADGES.length} zdobytych</span></span></button><button class="tile" data-go="branches"><span class="ibg">${ic('cat', 22)}</span><span class="col"><span class="t16">Działy prawa</span><span class="small mute">${S.branch === 'all' ? 'Wszystkie · ' + playable().length + ' pytań' : esc(BR[S.branch]) + ' · ' + (BRN[S.branch] || 0)}</span></span></button>
<button class="tile" data-go="mistakes"><span class="ibg">${ic('history', 22)}</span><span class="col"><span class="t16">Moje błędy</span><span class="small mute">${pyt(mc)}</span></span></button><button class="tile" data-go="rank"><span class="ibg">${ic('trophy', 22)}</span><span class="col"><span class="t16">Ranking</span><span class="small mute">${pos ? 'Twoja pozycja: ' + pos : 'ELO ' + num(S.rating)}</span></span></button></div>
<div><button class="link" data-go="source">Źródło pytań i zastrzeżenia</button></div></div>`; };
/* ---------- pojedynek ---------- */
let SEARCH = null;
const scopeCard = () => { const n = pool().length; return `<div class="card"><h2 class="ctitle">Zakres pytań</h2><div class="lbl">Rok egzaminu</div><div class="seg soft" role="group" aria-label="Rok egzaminu">${[['all','Wszystkie']].concat(YEARS.map(y => [String(y), String(y)])).map(([k, l]) => `<button data-year="${k}" class="${String(S.year) === k ? 'on' : ''}" aria-pressed="${String(S.year) === k}">${l}</button>`).join('')}</div>
<div class="lbl">Dział prawa</div><div class="chips">${[['all','Wszystkie działy']].concat((BR_TOP.includes(S.branch) || S.branch === 'all' ? BR_TOP : BR_TOP.slice(0, 5).concat(S.branch)).map(k => [k, BR[k]])).map(([k, l]) => `<button class="chip ${S.branch === k ? 'on' : ''}" data-br="${k}" aria-pressed="${S.branch === k}">${esc(l)}</button>`).join('')}<button class="chip" data-go="branches">Więcej…</button></div>
<p class="small mute" style="margin:14px 0 0">Wybrano ${n < DUEL_N ? n + ' pytań – za mało do pojedynku, zostaną użyte wszystkie działy' : n + ' pytań'}. Jeśli w ciągu 10 sekund nie znajdzie się przeciwnik, gra rozpocznie się z przeciwnikiem AI.</p></div>`; };
V.duel = () => { const s = SEARCH; return `${hdr('Pojedynek', 'Rywalizacja z innymi kandydatami')}<div class="abar"><button class="ib" data-go="source" aria-label="Informacje">${ic('info', 24)}</button></div>
<div class="stack" style="padding-bottom:16px"><section class="vs"><div class="vsrow"><div class="vsp"><span class="av">${esc(ini(S.name))}</span><b>${esc(S.name)}</b><span>ELO ${num(S.rating)}</span></div><span class="vsx">VS</span><div class="vsp"><span class="av w ${s ? 'pulse' : ''}">?</span><b>Przeciwnik</b><span id="srch">${s ? 'szukamy…' : 'losowy'}</span></div></div>
<h2>Kto wie więcej?</h2><p>${DUEL_N} pytań · ${SEC} s · szybsza odpowiedź = więcej punktów</p><button class="btn skyw" data-act="${s ? 'cancel' : 'find'}">${s ? 'Anuluj' : 'Szukaj przeciwnika'}</button></section>
<div class="list">${li('data-act="find"', 'globe', 'Losowy przeciwnik', 'Gra online z inną osobą')}${li('data-act="invite"', 'padd', 'Zaproś znajomego', 'Wyślij kod lub link')}${li('data-go="bot"', 'bot', 'Trening z botem', 'Początkujący · Aplikant · Mecenas')}</div>
${scopeCard()}</div>`; };
/* ---------- silnik gry ---------- */
let G = null, timers = [];
const clearTimers = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };
const ptsFor = (ok, ms, lim) => ok ? (lim ? 50 + Math.round(50 * Math.max(0, lim * 1000 - ms) / (lim * 1000)) : 100) : 0;
const hasOp = () => !!(G && G.mode !== 'train');
function makeAI(prof, label) { return {n:PL_NAMES[Math.random() * PL_NAMES.length | 0], ai:true, r:Math.max(800, S.rating + Math.round(rnd(-80, 80))), acc:rnd(prof.acc[0], prof.acc[1]), t:prof.t, label}; }
const ring = sec => `<div class="ring" role="timer" aria-label="Pozostały czas"><svg viewBox="0 0 52 52" width="52" height="52"><circle cx="26" cy="26" r="23" stroke="rgba(255,255,255,.2)" stroke-width="3" fill="none"/><circle id="arc" cx="26" cy="26" r="23" stroke="#6CABDD" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="144.5" stroke-dashoffset="0"/></svg><span id="sec">${String(sec).padStart(2, '0')}</span></div>`;
V.match = () => { if (G.mode === 'online' && M && M.shown === -1) return `${tb('Pojedynek', {close:true})}<div class="center"><section class="vs" style="width:100%"><div class="vsrow"><div class="vsp"><span class="av">${esc(ini(S.name))}</span><b>${esc(S.name)}</b><span>ELO ${num(S.rating)}</span></div><span class="vsx">VS</span><div class="vsp"><span class="av w">${esc(ini(G.op.n))}</span><b>${esc(G.op.n)}</b><span>ELO ${num(G.op.r)}</span></div></div><h2>Przeciwnik znaleziony!</h2><p>Start za <b id="cd">3</b> s</p></section></div>`;
  const q = G.qs[G.i], tr = G.mode === 'train';
  return `${tb(tr ? G.title : `Pytanie ${G.i + 1} z ${G.qs.length}`, {close:true, right:tr ? `<span class="r">${G.i + 1} / ${G.qs.length}</span>` : ''})}
${tr ? `<div class="ptrack" style="margin:0 8px 12px"><i style="width:${100 * G.i / G.qs.length}%"></i></div>` : `<section class="hud" aria-label="Wynik"><div class="hudrow"><div class="hp"><span class="av sm">${esc(ini(S.name))}</span><div class="col"><span class="nm">Ty</span><span class="sc" id="ms">${G.me}</span></div></div>${G.sec ? ring(G.sec) : `<span class="vsx" style="font-size:16px">${G.i + 1}/${G.qs.length}</span>`}<div class="hp r"><span class="av sm w">${G.op.ai ? 'AI' : esc(ini(G.op.n))}</span><div class="col"><span class="nm">${G.op.ai ? 'Przeciwnik AI' : esc(short(G.op.n))}</span><span class="sc" id="os">${G.os}</span></div></div></div><div class="track"><i style="width:${100 * (G.i + 1) / G.qs.length}%"></i></div></section>`}
<div class="qcard" style="margin-top:12px"><span class="qtag">${esc(BR[q.branch])}</span><p class="qtext" id="qt">${esc(q.question)}</p><div class="opts" role="group" aria-labelledby="qt">${['A','B','C'].map(k => `<button class="opt" data-k="${k}"><span class="k">${k}</span><span class="tx">${esc(q.options[k])}</span><span class="mk"></span></button>`).join('')}</div></div>
<div id="after" style="margin-top:12px" aria-live="polite"></div><p class="note" id="st" aria-live="polite"></p>`; };
function updHud() { const a = $('#ms'), b = $('#os'); if (a) a.textContent = G.me; if (b) b.textContent = G.os; }
function setTimer(el, lim) { const C = 144.5; const s = $('#sec'), a = $('#arc'); if (!s || !a) return; s.textContent = String(Math.max(0, Math.ceil((lim - el) / 1000))).padStart(2, '0'); a.style.strokeDashoffset = C * Math.min(1, el / lim); a.style.stroke = lim - el <= 5000 ? '#E86A6A' : '#6CABDD'; }
function markReveal(q, picked, opPick, pts) {
  document.querySelectorAll('.opt').forEach(b => { b.disabled = true; b.classList.remove('pick'); const k = b.dataset.k; if (k === q.correctAnswer) { b.classList.add('ok'); b.querySelector('.mk').innerHTML = ic('check', 22); } else if (k === picked) { b.classList.add('no'); b.querySelector('.mk').innerHTML = ic('close', 22); } });
  if (opPick && opPick !== '-' && hasOp()) { const ob = document.querySelector(`.opt[data-k="${opPick}"]`); if (ob && !ob.querySelector('.opb')) ob.insertAdjacentHTML('beforeend', `<span class="opb">${G.op.ai ? 'AI' : esc(short(G.op.n))}</span>`); }
  updHud(); const ok = picked === q.correctAnswer;
  const msg = picked === '-' ? `Koniec czasu · poprawna odpowiedź: ${q.correctAnswer}` : ok ? `Poprawna odpowiedź${G.mode === 'train' ? '' : ' · +' + pts + ' pkt'}` : `Błędna odpowiedź · poprawna: ${q.correctAnswer}`;
  let h = `<div class="fbpill ${ok ? 'ok' : 'no'}">${ic(ok ? 'check' : 'close', 20)}${msg}</div>`;
  if (G.mode === 'train') h += `<div class="basis" style="margin-top:12px"><div class="hd">${ic('book', 18)}Podstawa prawna</div><h3>${esc(q.legalBasis)}</h3><p>${esc(q.explanation)}</p></div><button class="btn" style="margin-top:12px" data-act="next">${G.i + 1 < G.qs.length ? 'Następne pytanie' : 'Zakończ trening'}</button>`;
  $('#after').innerHTML = h; say(msg); }
/* lokalnie: bot, przeciwnik AI, trening */
function startLocal(mode, qs, op, opts = {}) { clearTimers(); G = Object.assign({mode, qs, i:0, me:0, os:0, res:[], op, sec:SEC}, opts); go('match'); localQ(); }
function localQ() { const q = G.qs[G.i]; G.picked = null; G.locked = false; G.t0 = Date.now(); G.opDone = !hasOp(); G.opPick = null; const lim = G.sec * 1000;
  if (hasOp()) { const base = lim || 20000; G.opT = Math.max(1200, Math.min(base - 400, base * rnd(G.op.t[0], G.op.t[1]))); G.opPick = Math.random() < G.op.acc ? q.correctAnswer : shuffle(['A','B','C'].filter(x => x !== q.correctAnswer))[0];
    timers.push(setTimeout(() => { G.opDone = true; const st = $('#st'); if (G.picked === null && st) st.textContent = 'Przeciwnik już odpowiedział.'; if (G.picked !== null) localReveal(); }, G.opT)); }
  if (lim) timers.push(setInterval(() => { const el = Date.now() - G.t0; if (G.locked) return; setTimer(el, lim); if (el >= lim && G.picked === null) { G.picked = '-'; G.pickT = lim; G.opDone = true; localReveal(); } }, 200)); }
function localPick(k) { if (G.picked !== null || G.locked) return; G.picked = k; G.pickT = Date.now() - G.t0; const b = document.querySelector(`.opt[data-k="${k}"]`); if (b) b.classList.add('pick'); if (G.opDone) localReveal(); else $('#st').textContent = 'Odpowiedź zapisana. Czekamy na przeciwnika…'; }
function localReveal() { if (G.locked) return; G.locked = true; clearTimers(); const q = G.qs[G.i]; const ok = track(q, G.picked, G.mode === 'train' ? 'train' : G.mode === 'bot' ? 'bot' : 'duel');
  const pts = ptsFor(ok, G.pickT, G.sec); G.me += pts; if (ok && G.sec && G.mode !== 'train' && (!S.fast || G.pickT < S.fast)) S.fast = G.pickT;
  if (hasOp()) { const opOk = G.opPick === q.correctAnswer; G.os += ptsFor(opOk, G.opT, G.sec); }
  G.res.push({ok, q, p:G.picked, pts, ms:G.pickT}); save(); markReveal(q, G.picked, hasOp() ? G.opPick : null, pts);
  if (hasOp()) { const st = $('#st'); if (st) st.textContent = G.i + 1 < G.qs.length ? 'Przeciwnik odpowiedział. Następne pytanie za 3 s.' : 'Koniec pojedynku. Wynik za chwilę…'; timers.push(setTimeout(localNext, 3200)); } }
function localNext() { clearTimers(); G.i++; if (G.i >= G.qs.length) return finish(); render(); window.scrollTo(0, 0); localQ(); }
function startBot() { const b = S.bot; startLocal('bot', pickQs(b.n), makeAI(DIFF[b.diff], DIFF[b.diff].n), {sec:b.sec, diff:b.diff}); }
function startTrain(qs, title) { qs = qs || pickQs(10); if (!qs.length) { toast('Brak pytań'); return; } startLocal('train', qs, null, {title:title || 'Szybki trening', sec:0}); }
/* online: kojarzenie */
let M = null, mRef = null, lobbyIv = null, pendRef = null, waitCode = null, fallbackT = null, srchIv = null;
function listenPending() { pendRef = db.ref('pending/' + uid); pendRef.on('value', s => { const id = s.val(); if (id) { pendRef.remove(); stopWaiting(); openMatch(id); } }); }
function stopWaiting() { if (lobbyIv) { clearInterval(lobbyIv); lobbyIv = null; } if (fallbackT) { clearTimeout(fallbackT); fallbackT = null; } if (srchIv) { clearInterval(srchIv); srchIv = null; } if (pendRef) { pendRef.off(); pendRef = null; } SEARCH = null; }
const meInfo = () => ({name:S.name.slice(0, 24), rating:S.rating});
function createMatch(other, qids) { const ref = db.ref('matches').push(); const qs = qids || pickQs(DUEL_N).map(q => q.id); const p = {}; p[uid] = meInfo(); p[other.uid] = {name:other.name, rating:other.rating | 0};
  return ref.set({p, qs, s:{0:now() + 4000}, ts:firebase.database.ServerValue.TIMESTAMP}).then(() => db.ref('pending/' + other.uid).set(ref.key)).then(() => ref.key); }
function findOnline() { if (!S.name) { go('onb'); return; } if (SEARCH) return; if (!db || !ready()) { toast('Brak połączenia – gramy z przeciwnikiem AI'); startShadow(); return; }
  if (view !== 'duel') go('duel'); SEARCH = {t0:Date.now()}; render(); let partner = null;
  srchIv = setInterval(() => { const e = $('#srch'); if (e && SEARCH) e.textContent = 'szukamy… ' + Math.max(0, Math.ceil((WAIT_MS - (Date.now() - SEARCH.t0)) / 1000)) + ' s'; }, 500);
  db.ref('lobby').transaction(cur => { partner = null; if (cur && cur.uid !== uid && now() - (cur.ts || 0) < 20000) { partner = cur; return null; } return {uid, name:S.name.slice(0, 24), rating:S.rating, ts:now()}; }).then(r => {
    if (!r.committed || !SEARCH) return;
    if (partner) { const p = partner; stopWaiting(); createMatch(p).then(openMatch).catch(() => { toast('Błąd połączenia'); render(); }); return; }
    listenPending(); lobbyIv = setInterval(() => db.ref('lobby').transaction(cur => cur && cur.uid === uid ? Object.assign(cur, {ts:now()}) : cur), 5000);
    fallbackT = setTimeout(() => { let mine = false; db.ref('lobby').transaction(cur => { mine = !!(cur && cur.uid === uid); return mine ? null : cur; }).then(r2 => { if (r2.committed && mine && SEARCH) { stopWaiting(); startShadow(); } }).catch(() => { if (SEARCH) { stopWaiting(); startShadow(); } }); }, WAIT_MS);
  }).catch(() => { stopWaiting(); toast('Błąd połączenia'); render(); }); }
function startShadow() { startLocal('shadow', pickQs(DUEL_N), makeAI(SHADOW, 'Przeciwnik AI')); }
function cancelSearch() { const wasS = !!SEARCH, code = waitCode; stopWaiting(); if (ready()) { if (wasS) db.ref('lobby').transaction(cur => cur && cur.uid === uid ? null : cur); if (code) db.ref('rooms/' + code).remove(); } waitCode = null; }
const genCode = () => Array.from({length:6}, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
function invite() { if (!S.name) { go('onb'); return; } cancelSearch(); go('invite'); if (!ready()) return; const code = genCode(); const qids = pickQs(DUEL_N).map(q => q.id);
  db.ref('rooms/' + code).set({host:uid, name:S.name.slice(0, 24), rating:S.rating, qs:qids, ts:firebase.database.ServerValue.TIMESTAMP}).then(() => { if (view !== 'invite') { db.ref('rooms/' + code).remove(); return; } waitCode = code; listenPending(); render(); }).catch(() => { toast('Błąd połączenia'); }); }
const inviteLink = () => (window.WEB_URL || location.href.split('?')[0]) + '?d=' + waitCode;
const inviteText = () => `${S.name} zaprasza Cię na pojedynek w aplikacji Aplikant Polska (${DUEL_N} pytań z egzaminu na aplikację). Dołącz: ${inviteLink()} lub wpisz kod ${waitCode}.`;
V.invite = () => `${tb('Zaproś znajomego')}<div class="stack" style="padding-bottom:16px"><div class="card col" style="align-items:center;text-align:center;gap:12px;padding:24px 20px"><span class="ibg" style="width:56px;height:56px;border-radius:16px">${ic('padd', 28)}</span><span class="small mute">Kod pojedynku</span>
${waitCode ? `<div class="codebox" aria-label="Kod ${esc(waitCode.split('').join(' '))}">${waitCode.split('').map(c => `<span>${c}</span>`).join('')}</div><p class="small mute" style="margin:0">Kod jest ważny przez 10 minut. Znajomy może dołączyć w aplikacji lub w przeglądarce.</p><button class="btn" data-act="share">${ic('share', 20)}Udostępnij link</button><button class="btn out" data-act="copy">${ic('copy', 20)}Skopiuj kod</button>` : `<p class="small mute" style="margin:0">${ready() ? 'Tworzenie pokoju…' : 'Zaproszenia wymagają połączenia z internetem.'}</p>`}</div>
${waitCode ? `<div class="card row" style="gap:14px"><span class="ibg pulse" style="border-radius:20px">?</span><span class="col"><span class="t16">Oczekiwanie na znajomego…</span><span class="small mute">Pojedynek rozpocznie się automatycznie</span></span></div>` : ''}
<form class="card" id="joinf"><h2 class="ctitle" style="margin-bottom:12px">Masz kod od znajomego?</h2><div class="row"><input class="txt" id="jc" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Wpisz 6-znakowy kod" aria-label="Kod zaproszenia" style="text-transform:uppercase;letter-spacing:.08em"><button class="btn sm">Dołącz</button></div></form></div>`;
function share() { const t = inviteText(); const C = plug('Share'); if (C) C.share({title:'Aplikant Polska', text:t, dialogTitle:'Zaproś znajomego'}).catch(() => {}); else if (navigator.share) navigator.share({title:'Aplikant Polska', text:t}).catch(() => {}); else copy(true); }
function copy(link) { const t = link ? inviteText() : waitCode; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(link ? 'Skopiowano link' : 'Skopiowano kod')).catch(() => toast('Kod: ' + waitCode)); }
function joinCode(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) { toast('Kod ma 6 znaków'); return; } if (!S.name) { S.pendingCode = code; save(); go('onb'); return; } if (!ready()) { S.pendingCode = code; save(); toast('Brak połączenia z internetem'); return; }
  let host = null, expired = false; db.ref('rooms/' + code).transaction(cur => { host = null; expired = false; if (cur && cur.host !== uid) { if (now() - (cur.ts || 0) > CODE_TTL) { expired = true; return null; } host = cur; return null; } return cur; }).then(r => {
    if (expired) { toast('Kod wygasł – poproś o nowy'); return; }
    if (!host) { toast(r.snapshot.exists() ? 'To Twój własny kod' : 'Nie znaleziono pokoju lub kod wygasł'); return; }
    const qids = Array.isArray(host.qs) && host.qs.every(i => QBY[i]) ? host.qs : null;
    createMatch({uid:host.host, name:host.name, rating:host.rating}, qids).then(openMatch); }).catch(() => toast('Błąd połączenia')); }
let linkDone = false;
function checkLink() { if (linkDone) return; const d = new URLSearchParams(location.search).get('d') || S.pendingCode; if (!d) return; linkDone = true; delete S.pendingCode; save(); try { history.replaceState(null, '', location.pathname); } catch (e) {} if (!S.name) { S.pendingCode = d; save(); return; } joinCode(d); }
function handleDeepLink(url) { const m = String(url || '').match(/[?&]d=([A-Za-z0-9]{6})|duel\/([A-Za-z0-9]{6})/); if (!m) return; const c = m[1] || m[2]; if (!S.name || !ready()) { S.pendingCode = c; save(); linkDone = false; return; } joinCode(c); }
/* online: rozgrywka */
function openMatch(id) { stopWaiting(); waitCode = null; mRef = db.ref('matches/' + id); G = null; M = {id, data:null, shown:-1, revealed:-1};
  mRef.child('on/' + uid).set(true); mRef.child('on/' + uid).onDisconnect().set(false);
  mRef.on('value', s => { const d = s.val(); if (!d) return; M.data = d; if (!G) { const op = Object.keys(d.p).find(k => k !== uid); const qs = d.qs.map(i => QBY[i]).filter(Boolean); if (qs.length < d.qs.length) { toast('Zaktualizuj aplikację, aby zagrać'); return; }
    clearTimers(); G = {mode:'online', qs, i:0, me:0, os:0, res:[], op:{n:d.p[op].name, r:d.p[op].rating | 0, uid:op}, sec:SEC}; go('match'); timers.push(setInterval(tick, 200)); tick(); } else tick(); }); }
const A = (u, i) => M.data && M.data.a && M.data.a[u] && M.data.a[u][i];
const sAt = i => M.data && M.data.s ? M.data.s[i] : undefined;
function tick() { if (!M || !M.data || !G || G.mode !== 'online' || view !== 'match') return; const d = M.data, t = now();
  let i = 0; while (sAt(i + 1) !== undefined && t >= sAt(i + 1)) i++;
  if (i >= G.qs.length) return finishOnline();
  const st = sAt(i); if (st === undefined) return;
  if (t < st) { const c = $('#cd'); if (c) c.textContent = Math.max(1, Math.ceil((st - t) / 1000)); return; }
  if (M.shown !== i) { M.shown = i; G.i = i; G.picked = A(uid, i) ? A(uid, i).k : null; render(); window.scrollTo(0, 0); if (i === 0) say('Pojedynek rozpoczęty.'); }
  const el = t - st, lim = SEC * 1000; if (M.revealed !== i) setTimer(el, lim);
  const mine = A(uid, i), his = A(G.op.uid, i), opGone = d.on && d.on[G.op.uid] === false;
  if (his && M.revealed !== i) { const s2 = $('#st'); if (s2 && !s2.dataset.h) { s2.dataset.h = 1; s2.textContent = 'Przeciwnik już odpowiedział.'; } }
  if (el >= lim && !mine && G.picked === null) { G.picked = '-'; mRef.child('a/' + uid + '/' + i).set({k:'-', ms:lim}); }
  const both = (mine || G.picked === '-') && (his || opGone);
  if ((both || el >= lim + 800) && M.revealed !== i) { M.revealed = i; onlineReveal(i); }
  if (M.revealed === i && his && G.res[i] && !G.res[i].opSeen) { G.res[i].opSeen = true; onlineReveal(i, true); }
  if (sAt(i + 1) === undefined && (both || el >= lim)) { const next = both ? t + REV : st + lim + REV; mRef.child('s/' + (i + 1)).transaction(c => c === null ? next : undefined); } }
function onlinePick(k) { const i = M.shown; if (G.picked !== null || M.revealed === i) return; G.picked = k; const ms = now() - sAt(i); document.querySelector(`.opt[data-k="${k}"]`).classList.add('pick'); $('#st').textContent = 'Odpowiedź zapisana. Czekamy na przeciwnika…'; mRef.child('a/' + uid + '/' + i).set({k, ms}); }
function onlineReveal(i, upd) { const q = G.qs[i], mine = A(uid, i) || {k:G.picked || '-', ms:SEC * 1000}, his = A(G.op.uid, i);
  if (!upd) { const ok = track(q, mine.k, 'duel'); const pts = ptsFor(ok, mine.ms, SEC); G.me += pts; if (ok && (!S.fast || mine.ms < S.fast)) S.fast = mine.ms; G.res[i] = {ok, q, p:mine.k, pts, ms:mine.ms}; save(); }
  if (his && !G.res[i].opc) { G.res[i].opc = true; G.os += ptsFor(his.k === q.correctAnswer, his.ms, SEC); }
  markReveal(q, mine.k, his ? his.k : null, G.res[i].pts); const st = $('#st'); if (st && his) st.textContent = i + 1 < G.qs.length ? 'Przeciwnik odpowiedział. Następne pytanie za chwilę.' : 'Koniec pojedynku. Wynik za chwilę…'; }
function finishOnline() { if (G.done) return; G.done = true; clearTimers(); if (mRef) { mRef.off(); mRef.child('on/' + uid).onDisconnect().cancel(); mRef.child('on/' + uid).set(false); }
  for (let i = 0; i < G.qs.length; i++) { const q = G.qs[i]; if (!G.res[i]) { const mine = A(uid, i); const ok = !!mine && mine.k === q.correctAnswer; const pts = mine ? ptsFor(ok, mine.ms, SEC) : 0; G.me += pts; G.res[i] = {ok, q, p:mine ? mine.k : '-', pts, ms:mine ? mine.ms : SEC * 1000}; }
    const his = A(G.op.uid, i); if (his && !G.res[i].opc) { G.res[i].opc = true; G.os += ptsFor(his.k === q.correctAnswer, his.ms, SEC); } }
  finish(); }
function finish() { clearTimers(); const d = hasOp(); let r = null; G.delta = null; G.done = true;
  if (d) { r = G.forfeit ? 0 : G.me > G.os ? 1 : G.me < G.os ? 0 : .5; G.r = r; S.games++; if (r === 1) S.wins++; else if (r === 0) S.losses++; else S.draws++;
    if (G.mode === 'online' || G.mode === 'shadow') { const K = G.mode === 'online' ? 32 : 16; const e = 1 / (1 + 10 ** ((G.op.r - S.rating) / 400)); G.delta = Math.round(K * (r - e)); S.rating = Math.max(100, S.rating + G.delta); }
    if (G.mode === 'bot' && G.diff === 'mec' && r === 1) S.mecWin = 1;
    const wp = Math.round(G.me / 10) + (r === 1 ? 30 : r === .5 ? 15 : 5); G.wp = wp; S.points += wp; addWeekly(wp);
    S.hist = (S.hist || []).concat({op:G.op.n, ai:!!G.op.ai, me:G.me, os:G.os, r, d:Date.now(), m:G.mode}).slice(-30); }
  else { const p = G.res.filter(x => x.ok).length * 5; S.points += p; G.wp = p; addWeekly(p); }
  tickPassa(); save(); pushProfile(); checkBadges(); delete LB.all; delete LB.week; delete LB.month; view = 'result'; stack = []; render(); window.scrollTo(0, 0);
  say(d ? (r === 1 ? 'Wygrana! ' : r === 0 ? 'Przegrana. ' : 'Remis. ') + G.me + ' do ' + G.os : 'Trening zakończony.'); }
V.result = () => { const d = hasOp(); const res = G.res.filter(Boolean); const nOk = res.filter(x => x.ok).length; const ans = res.filter(x => x.p && x.p !== '-'); const avg = ans.length ? ans.reduce((a, x) => a + x.ms, 0) / ans.length : 0; const fast = res.filter(x => x.ok).reduce((a, x) => Math.min(a, x.ms), Infinity);
  const t = !d ? 'Trening zakończony' : G.r === 1 ? 'Wygrana' : G.r === 0 ? 'Przegrana' : 'Remis';
  return `${tb(d ? 'Wynik pojedynku' : G.title, {close:true})}<div class="stack" style="padding-bottom:16px"><section class="vs" style="padding:26px 20px"><span style="color:var(--sky);display:inline-block">${ic('trophy', 34)}</span><h2 style="margin:8px 0 14px;font-size:30px">${t}</h2>
${d ? `<div class="row" style="justify-content:center;gap:16px"><span class="av">${esc(ini(S.name))}</span><b style="font-size:30px;font-variant-numeric:tabular-nums">${G.me} : ${G.os}</b><span class="av w">${G.op.ai ? 'AI' : esc(ini(G.op.n))}</span></div>` : `<b style="font-size:40px">${nOk} / ${res.length}</b>`}
<div style="margin-top:14px"><span class="okpill sky">${G.delta != null ? `${G.delta >= 0 ? '+' : ''}${G.delta} ELO · nowy wynik ${num(S.rating)}` : G.mode === 'bot' ? 'Trening z botem nie zmienia ELO · +' + G.wp + ' pkt' : '+' + G.wp + ' pkt do Ligi Tygodniowej'}</span></div>${d ? `<p style="margin:10px 0 0">${G.op.ai ? (G.mode === 'bot' ? 'Bot · poziom ' + esc(DIFF[G.diff].n) : 'Przeciwnik AI: ' + esc(G.op.n)) : 'Przeciwnik: ' + esc(G.op.n)}</p>` : ''}</section>
<div class="list">${[['check','Poprawne odpowiedzi', `${nOk} / ${res.length}`], ['timer','Średni czas odpowiedzi', avg && G.sec ? secs(avg) : '—'], ['bolt','Najszybsza odpowiedź', isFinite(fast) && G.sec ? secs(fast) : '—']].map(([i, l, v]) => `<div class="li"><span class="ibg">${ic(i, 22)}</span><span class="sp tt" style="font-weight:400">${l}</span><span class="val">${v}</span></div>`).join('')}</div>
<button class="btn" data-act="again">${ic('replay', 20)}${d ? 'Rewanż' : 'Nowy trening'}</button><button class="btn out" data-go="review">Przejrzyj odpowiedzi</button><button class="btn soft" data-act="home">Wróć do strony głównej</button></div>`; };
const reviewList = list => list.map((x, k) => `<details class="rv"><summary><span class="dot" style="background:${x.ok ? 'var(--ok)' : 'var(--no)'}" aria-label="${x.ok ? 'dobrze' : 'źle'}"></span><span>${x.n || k + 1}. ${esc(x.q.question)}</span></summary>
${!x.ok ? `<div class="ans no">${ic('close', 18)}<span>${x.p && x.p !== '-' ? 'Twoja odpowiedź: ' + x.p + ' · ' + esc(x.q.options[x.p]) : 'Brak odpowiedzi'}</span></div>` : ''}<div class="ans ok">${ic('check', 18)}<span>Poprawna odpowiedź: ${x.q.correctAnswer} · ${esc(x.q.options[x.q.correctAnswer])}</span></div>
<div class="basis" style="margin-top:12px"><div class="hd">${ic('book', 18)}Podstawa prawna</div><h3>${esc(x.q.legalBasis)}</h3><p>${esc(x.q.explanation)}</p><p class="small mute" style="margin-top:8px">Egzamin ${x.q.year}, pyt. ${x.q.n} · ${esc(BR[x.q.branch])}</p></div></details>`).join('');
let RV = null, RVT = null;
V.review = () => { const list = RV || (G ? G.res.filter(Boolean) : []); return `${tb(RVT || 'Przegląd odpowiedzi')}<div class="stack" style="padding-bottom:16px">${reviewList(list) || '<p class="note">Brak pytań.</p>'}</div>`; };
function leaveCleanup(next) { if (view === 'duel' && SEARCH && next !== 'match') cancelSearch(); if (view === 'invite' && next !== 'match') cancelSearch(); if (view === 'match' && next !== 'result') { clearTimers(); if (G && G.mode === 'online' && mRef) { mRef.off(); mRef.child('on/' + uid).set(false); mRef = null; M = null; } } if (['xq','xmap'].includes(view) && !['xq','xmap','xres'].includes(next)) pauseExam(); if (view === 'review') { RV = null; RVT = null; } }
/* ---------- trening z botem ---------- */
V.bot = () => { const b = S.bot; return `${tb('Trening z botem')}<div class="stack" style="padding-bottom:16px"><div class="banner" style="flex-direction:row;align-items:center;gap:14px"><span class="ibg" style="background:var(--sky);color:#1C2C5B">${ic('bot', 24)}</span><span class="col"><b class="serif" style="font-size:20px">Gra offline</b><span class="small" style="opacity:.8">Bez internetu i bez wpływu na ranking</span></span></div>
<div class="card"><h2 class="ctitle">Poziom trudności</h2><div role="radiogroup">${Object.entries(DIFF).map(([k, d]) => `<button class="radio ${b.diff === k ? 'on' : ''}" role="radio" aria-checked="${b.diff === k}" data-diff="${k}"><i></i><span class="col"><span class="tt">${d.n}</span><span class="sm">${d.d}</span></span></button>`).join('')}</div></div>
<div class="card"><div class="lbl" style="margin-top:0">Liczba pytań</div><div class="chips">${[5, 10, 15].map(n => `<button class="chip ${b.n === n ? 'on' : ''}" data-bn="${n}" aria-pressed="${b.n === n}">${n} pytań</button>`).join('')}</div><div class="lbl">Czas na odpowiedź</div><div class="chips">${[[15, '15 s'], [30, '30 s'], [0, 'Bez limitu']].map(([n, l]) => `<button class="chip ${b.sec === n ? 'on' : ''}" data-bs="${n}" aria-pressed="${b.sec === n}">${l}</button>`).join('')}</div>
<p class="small mute" style="margin:12px 0 0">Zakres: ${S.branch === 'all' ? 'wszystkie działy' : esc(BR[S.branch])}${S.year === 'all' ? '' : ', arkusz ' + S.year}.</p></div>
<button class="btn" data-act="bot">Rozpocznij trening</button></div>`; };
/* ---------- egzamin ---------- */
let XT = null; const X = () => S.exam;
const xleft = e => e.paused != null ? e.paused : e.end - Date.now();
const srcName = s => s === 'mix' ? 'Losowy zestaw' : 'Arkusz ' + s;
V.exam = () => { const e = X(); const open = e && !e.done; return `${hdr('Egzamin próbny', 'Symulacja egzaminu wstępnego · tryb offline')}<div class="abar"><button class="ib" data-go="source" aria-label="Informacje">${ic('info', 24)}</button></div>
<div class="stack" style="padding-bottom:16px"><div class="card" style="padding:18px 8px"><div class="stats"><div><b>${EXN}</b><span>pytań</span></div><div><b>${EXMIN}</b><span>minut</span></div><div><b>${PASS}</b><span>pkt – próg</span></div></div></div>
${open ? `<div class="card" style="background:var(--chip);border:1.5px solid rgba(108,171,221,.7)"><div class="row" style="gap:8px;color:var(--ink2)">${ic('pause', 20)}<b class="serif" style="font-size:18px">Niedokończony egzamin</b></div><p class="small" style="margin:8px 0;color:var(--ink2)">${srcName(e.src)} · pytanie ${e.i + 1} z ${e.ids.length} · pozostało ${fmt(xleft(e))}</p><div class="ptrack" style="background:var(--card)"><i style="width:${100 * e.ans.filter(Boolean).length / e.ids.length}%"></i></div><button class="btn" style="margin-top:12px" data-act="xresume">Wróć do egzaminu</button></div>` : ''}
<div class="card"><h2 class="ctitle">Wybierz arkusz</h2><div role="radiogroup">${YEARS.map(y => [String(y), 'Arkusz ' + y, 'Oryginalna kolejność pytań']).concat([['mix', 'Losowy zestaw', EXN + ' pytań ze wszystkich lat']]).map(([k, t, s]) => `<button class="radio ${S.xsrc === k ? 'on' : ''}" role="radio" aria-checked="${S.xsrc === k}" data-xsrc="${k}"><i></i><span class="col"><span class="tt">${t}</span><span class="sm">${s}</span></span></button>`).join('')}</div></div>
<button class="btn" data-act="xstart">Rozpocznij egzamin</button>
<div class="list">${li('data-act="train"', 'bolt', 'Szybki trening', '10 pytań z podstawą prawną po każdej odpowiedzi')}</div>
<p class="notel">Odpowiedzi do arkuszy 2024 i 2025 odpowiadają stanowi prawnemu z dnia egzaminu.</p>
${(S.exams || []).length ? `<div class="sh"><span>Historia</span></div><div class="list">${S.exams.slice(-5).reverse().map(x => `<div class="li"><span class="sp col"><span class="tt">${srcName(x.src)}</span><span class="sm">${typeof x.d === 'number' ? relDay(x.d) : esc(x.d)} · ${esc(x.t)}</span></span><span class="val" style="color:${x.s >= Math.ceil(PASS * (x.n || EXN) / EXN) ? 'var(--ok)' : 'var(--no)'}">${x.s}/${x.n || EXN}</span></div>`).join('')}</div>` : ''}</div>`; };
function examStart(src) { let qs; const P = playable();
  if (src === 'mix') { const by = {}; P.forEach(q => (by[q.branch] = by[q.branch] || []).push(q)); qs = []; Object.values(by).forEach(a => qs.push(...shuffle(a).slice(0, Math.round(a.length / P.length * EXN)))); qs = shuffle(qs.concat(shuffle(P.filter(q => !qs.includes(q))).slice(0, Math.max(0, EXN - qs.length)))).slice(0, EXN); }
  else qs = P.filter(q => q.year === +src).sort((a, b) => a.n - b.n);
  S.exam = {src, ids:qs.map(q => q.id), ans:Array(qs.length).fill(''), flag:[], i:0, start:Date.now(), end:Date.now() + EXMIN * 60000, paused:null, done:false}; save(); go('xq'); xTick(); }
function resumeExam() { const e = X(); if (!e) return; if (e.paused != null) { e.end = Date.now() + e.paused; e.paused = null; save(); } go('xq'); xTick(); }
function pauseExam() { const e = X(); clearInterval(XT); if (e && !e.done && e.paused == null) { e.paused = Math.max(0, e.end - Date.now()); save(); } }
const xq = i => QBY[X().ids[i]];
const xtimer = e => `<span class="timerpill ${xleft(e) < 600000 ? 'low' : ''}" id="clock">${ic('timer', 18)}<span id="clk">${fmt(xleft(e))}</span></span>`;
V.xq = () => { const e = X(), i = e.i, q = xq(i); const done = e.ans.filter(Boolean).length; const fl = e.flag.includes(i);
  return `${tb(srcName(e.src), {close:true, right:`<span style="margin-left:auto">${xtimer(e)}</span>`})}<div class="stack" style="padding-bottom:16px"><div class="card" style="padding:14px 18px"><div class="row small" style="margin-bottom:8px"><b class="med" style="font-size:15px;color:var(--ink)">Pytanie ${i + 1} z ${e.ids.length}</b><span class="sp"></span><span class="mute">Odpowiedziano: ${done}</span></div><div class="ptrack"><i style="width:${100 * (i + 1) / e.ids.length}%"></i></div></div>
<div class="qcard"><div class="row"><span class="qtag">${esc(BR[q.branch])}</span><span class="sp"></span>${fl ? `<span class="flagt">${ic('flag', 18)}Oznaczone</span>` : ''}</div><p class="qtext" id="qt">${esc(q.question)}</p><div class="opts" role="radiogroup" aria-labelledby="qt">${['A','B','C'].map(k => `<button class="opt ${e.ans[i] === k ? 'sel' : ''}" role="radio" aria-checked="${e.ans[i] === k}" data-xa="${k}"><span class="k">${k}</span><span class="tx">${esc(q.options[k])}</span></button>`).join('')}</div></div>
<div class="card stack" style="padding:16px"><div class="grid2"><button class="btn soft sm" style="width:100%" data-act="xflag" aria-pressed="${fl}"><span style="color:var(--or)">${ic('flag', 18)}</span>${fl ? 'Usuń oznaczenie' : 'Wrócę później'}</button><button class="btn soft sm" style="width:100%" data-go="xmap">${ic('grid', 18)}Mapa pytań</button></div><div class="grid2"><button class="btn out" data-act="xprev" ${i === 0 ? 'disabled' : ''}>Poprzednie</button><button class="btn" data-act="xnext">${i + 1 < e.ids.length ? 'Następne' : 'Podsumowanie'}</button></div></div>
<button class="row small mute" style="justify-content:center;gap:6px;padding:8px;width:100%" data-act="xpause">${ic('pause', 18)}Wstrzymaj egzamin</button></div>`; };
let XTAB = 0;
V.xmap = () => { const e = X(); const n = e.ids.length; const pages = Math.ceil(n / 50); if (XTAB >= pages) XTAB = 0; const a = e.ans.filter(Boolean).length;
  return `${tb('Mapa pytań', {right:`<span style="margin-left:auto">${xtimer(e)}</span>`})}<div class="stack" style="padding-bottom:16px"><div class="seg" role="tablist">${Array.from({length:pages}, (_, p) => `<button role="tab" data-xtab="${p}" class="${XTAB === p ? 'on' : ''}" aria-selected="${XTAB === p}">${p * 50 + 1}–${Math.min(n, p * 50 + 50)}</button>`).join('')}</div>
<div class="card"><div class="qmap">${e.ids.slice(XTAB * 50, XTAB * 50 + 50).map((_, j) => { const k = XTAB * 50 + j; return `<button data-xj="${k}" class="${e.flag.includes(k) ? 'f' : e.ans[k] ? 'a' : ''} ${k === e.i ? 'c' : ''}" aria-label="Pytanie ${k + 1}${e.ans[k] ? ', odpowiedziano' : ''}${e.flag.includes(k) ? ', oznaczone' : ''}">${k + 1}</button>`; }).join('')}</div></div>
<div class="card legend"><span><i style="background:var(--navy);border-color:var(--navy)"></i>Odpowiedziano · ${a}</span><span><i style="background:var(--orbg);border-color:var(--or)"></i>Wrócę później · ${e.flag.length}</span><span><i></i>Bez odpowiedzi · ${n - a}</span><span><i style="border:2.5px solid var(--sky)"></i>Bieżące pytanie</span></div>
<button class="btn" data-act="xend">Zakończ i oceń egzamin</button><p class="note">Pytania bez odpowiedzi zostaną ocenione jako błędne.</p></div>`; };
function xTick() { clearInterval(XT); XT = setInterval(() => { const e = X(); if (!e || e.done || !['xq','xmap'].includes(view)) { clearInterval(XT); return; } const l = xleft(e); const c = $('#clk'); if (c) { c.textContent = fmt(l); $('#clock').classList.toggle('low', l < 600000); } if (l <= 0) { clearInterval(XT); examFinish(true); } }, 1000); }
function examFinish(auto) { const e = X(); clearInterval(XT); if (e.paused == null) e.paused = Math.max(0, e.end - Date.now()); e.done = true; e.dur = EXMIN * 60000 - e.paused; let s = 0; e.ids.forEach((id, k) => { const q = xq(k); if (e.ans[k]) { if (track(q, e.ans[k], 'exam')) s++; } else S.mist[q.id] = {c:0, src:'exam', t:Date.now(), p:''}; }); e.score = s;
  S.exams = (S.exams || []).concat({src:e.src, s, n:e.ids.length, d:Date.now(), t:fmt(e.dur)}).slice(-30); S.points += s; tickPassa(); save(); pushProfile(); checkBadges(); if (auto) toast('Czas minął'); stack = []; view = 'xres'; render(); window.scrollTo(0, 0); }
V.xres = () => { const e = X(); if (!e || !e.done) return V.exam(); const s = e.score, n = e.ids.length, pass = Math.ceil(PASS * n / EXN), ok = s >= pass;
  const rows = e.ids.map((id, k) => ({q:xq(k), p:e.ans[k] || '-', ok:xq(k).correctAnswer === e.ans[k], n:k + 1})); const bad = rows.filter(r => !r.ok);
  const byb = {}; rows.forEach(r => { const b = r.q.branch; byb[b] = byb[b] || [0, 0]; byb[b][1]++; if (r.ok) byb[b][0]++; });
  return `${tb('Wynik egzaminu', {close:true})}<div class="stack" style="padding-bottom:16px"><section class="vs" style="padding:24px 20px"><span class="small" style="opacity:.8">${srcName(e.src)}</span><div style="margin:10px 0 12px"><span class="bigscore">${s}</span><span class="serif" style="font-size:22px;opacity:.85"> / ${n} pkt</span></div><span class="okpill ${ok ? '' : 'no'}">${ic(ok ? 'check' : 'close', 16)}${ok ? 'Egzamin zdany' : 'Egzamin niezdany'} · próg ${pass} pkt</span></section>
<div class="card" style="padding:18px 8px"><div class="stats"><div><b style="color:var(--ok)">${s}</b><span>Poprawne</span></div><div><b style="color:var(--no)">${n - s}</b><span>Błędne</span></div><div><b>${fmt(e.dur || 0)}</b><span>Czas</span></div></div></div>
<div class="card"><h2 class="ctitle" style="margin-bottom:14px">Wyniki według działów</h2><div class="bars">${Object.entries(byb).sort((a, b) => b[1][1] - a[1][1]).map(([b, [a, t]]) => `<div><div class="row small"><span style="color:var(--ink)">${esc(BR[b])}</span><span class="sp"></span><b style="color:var(--ink2)">${a} / ${t}</b></div><div class="t"><i class="${a / t < .7 ? 'lo' : ''}" style="width:${Math.round(100 * a / t)}%"></i></div></div>`).join('')}</div></div>
<button class="btn" data-act="xbad" ${bad.length ? '' : 'disabled'}>${ic('search', 20)}Analiza błędów (${bad.length})</button><button class="btn out" data-act="xpractice" ${bad.length ? '' : 'disabled'}>${ic('replay', 20)}Ćwicz błędy</button></div>`; };
/* ---------- działy, błędy, ranking, odznaki ---------- */
V.branches = () => `${tb('Działy prawa')}<p class="notel" style="margin:-4px 8px 12px">Wybierz dział, aby w pojedynkach i treningu pojawiały się tylko pytania z tego zakresu.</p><div class="stack" style="padding-bottom:16px">
<button class="card row" style="gap:14px;text-align:left;width:100%" data-br="all" data-back="1" aria-pressed="${S.branch === 'all'}"><span class="ibg navy">${ic('grid', 22)}</span><span class="sp col"><span class="t16">Wszystkie działy</span><span class="small" style="color:var(--link)">${playable().length} pytań · lata 2024–2026</span></span>${S.branch === 'all' ? `<span style="color:var(--ink2)">${ic('check', 24)}</span>` : ''}</button>
<div class="list">${Object.entries(BR).filter(([k]) => BRN[k]).map(([k, l]) => `<button class="li" data-br="${k}" data-back="1" aria-pressed="${S.branch === k}"><span class="ibg">${ic('book', 20)}</span><span class="sp col"><span class="tt">${esc(l)}</span><span class="sm">Opanowano ${mastery(k)}% · ${pyt(BRN[k])}</span></span>${S.branch === k ? `<span style="color:var(--ink2)">${ic('check', 22)}</span>` : `<span class="chev">${ic('chev', 22)}</span>`}</button>`).join('')}</div></div>`;
let MF = 'all';
V.mistakes = () => { const all = Object.entries(S.mist).filter(([id]) => QBY[id] && QBY[id].status !== 'outdated').map(([id, m]) => ({q:QBY[id], m})).sort((a, b) => b.m.t - a.m.t);
  const brs = [...new Set(all.map(x => x.q.branch))].slice(0, 4); const f = all.filter(x => MF === 'all' || (MF === 'duel' ? ['duel','bot'].includes(x.m.src) : MF === 'exam' ? x.m.src === 'exam' : MF === 'train' ? x.m.src === 'train' : x.q.branch === MF));
  return `${tb('Moje błędy')}<div class="stack" style="padding-bottom:16px"><section class="vs" style="text-align:left;padding:20px"><div class="row" style="gap:14px"><span class="ibg" style="background:rgba(108,171,221,.25);color:#fff;width:48px;height:48px">${ic('history', 26)}</span><span class="col"><b class="serif" style="font-size:22px">${pyt(all.length)}</b><span class="small" style="opacity:.8">do powtórzenia</span></span></div><button class="btn skyw" style="margin-top:16px" data-act="mtrain" ${all.length ? '' : 'disabled'}>${ic('replay', 20)}Ćwicz błędy</button></section>
<div class="chips">${[['all','Wszystkie'],['duel','Pojedynki'],['exam','Egzamin próbny'],['train','Szybki trening']].concat(brs.map(b => [b, BR[b]])).map(([k, l]) => `<button class="chip ${MF === k ? 'on' : ''}" data-mf="${k}" aria-pressed="${MF === k}">${esc(l)}</button>`).join('')}</div>
${f.slice(0, 100).map(({q, m}) => `<article class="mcard"><div class="row"><span class="qtag">${esc(BR[q.branch])}</span><span class="sp"></span><span class="xs mute">${SRC[m.src] || 'Pojedynek'} · ${relDay(m.t)}</span></div><p class="med" style="margin:12px 0 8px;font-size:16px">${esc(q.question)}</p>${m.p ? `<div class="ans no">${ic('close', 18)}<span>Twoja odpowiedź: ${m.p} · ${esc(q.options[m.p])}</span></div>` : `<div class="ans no">${ic('close', 18)}<span>Brak odpowiedzi</span></div>`}<div class="ans ok">${ic('check', 18)}<span>Poprawna odpowiedź: ${q.correctAnswer} · ${esc(q.options[q.correctAnswer])}</span></div>${m.c ? `<p class="xs mute" style="margin:8px 0 0">Jeszcze 1 poprawna odpowiedź, aby usunąć pytanie z listy.</p>` : ''}</article>`).join('') || `<p class="note" style="margin:24px">${all.length ? 'Brak błędów w tym filtrze.' : 'Nie masz błędów do powtórki. Pytanie znika z listy po dwóch poprawnych odpowiedziach z rzędu.'}</p>`}</div>`; };
const RK = {};
const rkWin = tab => tab === 'all' ? 'all' : tab === 'week' ? weekKey() : warsawDate().slice(0, 7);
V.rank = () => { const tab = S.rtab || 'all'; const c = LB[tab]; const unit = tab === 'all' ? 'ELO' : 'pkt'; const list = c ? c.list : null; const me = list ? list.findIndex(x => x.id === uid) : -1;
  if (list && me >= 0 && RK[tab] == null) { const prev = S.lastRank[tab]; RK[tab] = prev && prev.w === rkWin(tab) ? prev.r - (me + 1) : 0; S.lastRank[tab] = {r:me + 1, w:rkWin(tab)}; save(); }
  return `${tb('Ranking')}<div class="stack" style="padding-bottom:16px"><div class="seg" role="tablist">${[['week','Tydzień'],['month','Miesiąc'],['all','Ogółem']].map(([k, l]) => `<button role="tab" data-rtab="${k}" class="${tab === k ? 'on' : ''}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
${!ready() ? '<p class="note card">Ranking jest dostępny po połączeniu z internetem.</p>' : !list ? '<p class="note card">Wczytywanie…</p>' : !list.length ? `<p class="note card">${c.err ? 'Nie udało się wczytać rankingu.' : 'Brak wyników w tym okresie. Zagraj pojedynek, aby pojawić się w rankingu.'}</p>` : `<div class="card" style="padding:0;overflow:hidden">${podium(list, unit)}</div>
${list.length > 3 ? `<div class="list">${list.slice(3, 50).map((x, i) => `<div class="li"><span class="small mute" style="width:22px;text-align:center">${i + 4}</span><span class="av sm" style="background:var(--chip);color:var(--ink2)">${esc(ini(x.n))}</span><span class="sp tt" style="font-weight:${x.id === uid ? 700 : 400}">${esc(short(x.n))}${x.id === uid ? ' (Ty)' : ''}</span><span class="val">${num(x.v)}</span></div>`).join('')}</div>` : ''}
${me >= 0 ? `<div class="card row" style="border:2px solid var(--sky);padding:14px 16px;gap:14px"><b style="color:var(--ink2);width:26px;text-align:center">${me + 1}</b><span class="av sm n">${esc(ini(S.name))}</span><span class="sp col"><span class="t16">${esc(short(S.name))} (Ty)</span><span class="small mute">${num(list[me].v)} ${unit}${tab === 'all' ? ' · ' + S.wins + ' ' + plural(S.wins, 'wygrana', 'wygrane', 'wygranych') : ''}</span></span>${RK[tab] ? `<b style="color:${RK[tab] > 0 ? 'var(--ok)' : 'var(--no)'}">${RK[tab] > 0 ? '↑' : '↓'} ${Math.abs(RK[tab])}</b>` : ''}</div>` : ''}`}
<p class="notel">${tab === 'all' ? 'Ranking ELO zmienia się wyłącznie po pojedynkach online. Pojedynki z botem i trening nie wpływają na ELO.' : 'Punkty ze wszystkich pojedynków i treningów. ' + (tab === 'week' ? 'Liga Tygodniowa kończy się w niedzielę o 23:59 czasu polskiego.' : 'Suma punktów z tygodni przypadających na bieżący miesiąc.')}</p></div>`; };
V.badges = () => { const n = badgeCount(); return `${tb('Odznaki')}<div class="stack" style="padding-bottom:16px"><div class="card" style="padding:16px 20px"><div class="row" style="margin-bottom:10px"><span class="t16">Zdobyte odznaki</span><span class="sp"></span><span class="med" style="color:var(--ink2)">${n} z ${BADGES.length}</span></div><div class="ptrack"><i style="width:${100 * n / BADGES.length}%;background:var(--sky)"></i></div></div>
<div class="bgrid">${BADGES.map(([k, l, i]) => { const on = !!S.badges[k]; return `<div class="bdg ${on ? '' : 'off'}" ${on ? `title="Zdobyta ${new Date(S.badges[k]).toLocaleDateString('pl-PL')}"` : ''}><span class="bc">${ic(on ? i : 'lock', on ? 24 : 22)}</span><span>${l}</span><span class="sr">${on ? 'zdobyta' : 'niezdobyta'}</span></div>`; }).join('')}</div>
<p class="notel">Odznaka „Mecenas” wymaga wygranej z botem na najwyższym poziomie trudności. „Błyskawica” – poprawna odpowiedź w pojedynku w mniej niż 2 sekundy.</p></div>`; };
/* ---------- profil i strony informacyjne ---------- */
V.profile = () => { const u = authUser, g = u && !u.isAnonymous; const pos = myPos();
  return `${hdr('Profil')}<div class="abar"><button class="ib" data-act="more" aria-label="Więcej opcji">${ic('more', 24)}</button></div><div class="stack" style="padding-bottom:16px">
<div class="card col" style="align-items:center;text-align:center;gap:6px;padding:24px 16px 18px"><span class="av xl n">${esc(ini(S.name))}</span><b class="serif" style="font-size:24px;color:var(--ink2);margin-top:8px">${esc(S.name)}</b><span class="small mute">${num(S.rating)} ELO · ${rankOf(S.rating)}${pos ? ' · miejsce ' + pos + ' w rankingu' : ''}</span><div class="stats" style="width:100%;margin-top:14px"><div><b>${S.games}</b><span>Pojedynki</span></div><div><b>${S.wins}</b><span>Wygrane</span></div><div><b>${S.answered ? Math.round(100 * S.correct / S.answered) : 0}%</b><span>Skuteczność</span></div></div></div>
<div class="list">${li(g ? '' : 'data-act="google"', 'google', 'Konto Google', g ? 'Połączone · ' + (u.email || '') : 'Niepołączone · dotknij, aby połączyć')}${li('data-act="rename"', 'user', 'Nazwa wyświetlana', S.name)}</div>
<div class="list">${li('data-act="theme"', 'moon', 'Motyw', {light:'Jasny', dark:'Ciemny', auto:'Systemowy'}[S.theme] || 'Jasny')}${li('data-act="size"', 'text', 'Rozmiar tekstu', S.size === 'large' ? 'Duży' : 'Standardowy')}${li('data-act="remind"', 'bell', 'Przypomnienie o nauce', S.remind ? 'Codziennie o ' + S.remind : isNative ? 'Wyłączone' : 'Dostępne w aplikacji na Androida')}</div>
<div class="list">${li('data-go="source"', 'book', 'Źródło pytań i zastrzeżenia', '')}${li('data-go="privacy"', 'shield', 'Polityka prywatności', '')}${li('data-go="about"', 'info', 'O aplikacji', 'Wersja ' + VER)}</div>
${g ? `<button class="btn out" data-act="signout">Wyloguj się</button>` : ''}</div>`; };
const infoCard = (i, t, txt) => `<div class="card"><div class="row" style="gap:12px;margin-bottom:10px"><span class="ibg">${ic(i, 22)}</span><h2 class="ctitle" style="margin:0">${t}</h2></div><div class="prose">${txt}</div></div>`;
V.source = () => `${tb('Źródło pytań')}<div class="stack" style="padding-bottom:16px">${infoCard('doc', 'Źródło pytań', '<p>Pytania pochodzą z oficjalnych zestawów egzaminów wstępnych na aplikację adwokacką i radcowską z lat 2024–2026 (28.09.2024, 27.09.2025, 26.09.2026) wraz z wykazami prawidłowych odpowiedzi ogłoszonymi przez Ministra Sprawiedliwości.</p>')}
${infoCard('book', 'Stan prawny', '<p>Odpowiedzi do arkuszy 2024 i 2025 odpowiadają stanowi prawnemu z dnia egzaminu. Podstawy prawne sprawdzono pod kątem zmian w Dzienniku Ustaw do 29.11.2026 r. Pytania, które utraciły aktualność wskutek zmian przepisów, zostały wyłączone z gier.</p>')}
${infoCard('shield', 'Zastrzeżenie', '<p>Aplikacja nie jest oficjalnym produktem Ministerstwa Sprawiedliwości i nie zastępuje samodzielnej analizy przepisów. Nie stanowi porady prawnej.</p>')}
${infoCard('info', 'Prywatność', '<p>Wyniki są przechowywane na urządzeniu. Do rankingu online przekazywane są wyłącznie nazwa wyświetlana, wynik ELO i punkty.</p>')}</div>`;
V.privacy = () => `${tb('Polityka prywatności')}<div class="stack" style="padding-bottom:16px">${infoCard('shield', 'Jakie dane przetwarzamy', '<p>Nazwa wyświetlana, wynik ELO, liczba pojedynków i wygranych oraz punkty Ligi Tygodniowej – w celu prowadzenia rankingu i pojedynków online. Przy logowaniu przez Google dodatkowo identyfikator konta i adres e-mail (wyłącznie do przypisania wyników do konta).</p>')}
${infoCard('doc', 'Gdzie są przechowywane', '<p>Historia odpowiedzi, błędy, odznaki i egzaminy próbne są zapisywane tylko na urządzeniu. Dane rankingu i pojedynków online są przechowywane w Firebase (Google) w regionie Unii Europejskiej (europe-west1).</p>')}
${infoCard('info', 'Twoje prawa', '<p>Możesz w każdej chwili zmienić nazwę wyświetlaną, wylogować się lub usunąć aplikację wraz z danymi zapisanymi na urządzeniu. W sprawie usunięcia danych z rankingu skontaktuj się z autorem aplikacji.</p>')}</div>`;
V.about = () => `${tb('O aplikacji')}<div class="stack" style="padding-bottom:16px"><div class="card col" style="align-items:center;text-align:center;gap:10px;padding:28px 20px"><div class="logo" style="width:80px;height:80px;border-radius:22px">${ic('gavel', 42)}</div><b class="serif" style="font-size:24px;color:var(--ink2)">Aplikant Polska</b><span class="small mute">Wersja ${VER}</span><p class="small" style="margin:6px 0 0">Pojedynki 1 na 1, trening z botem i egzamin próbny na podstawie oficjalnych testów na aplikację adwokacką i radcowską.</p><p class="small mute" style="margin:0">Autor: Zafarbek Ergashov</p></div>
<div class="list">${li('data-go="source"', 'book', 'Źródło pytań i zastrzeżenia', '')}${li('data-go="privacy"', 'shield', 'Polityka prywatności', '')}</div></div>`;
let SQ = '';
V.search = () => `${tb('Szukaj pytań')}<div class="stack" style="padding-bottom:16px"><input class="txt" id="sq" type="search" placeholder="Wpisz słowo, np. hipoteka" value="${esc(SQ)}" aria-label="Szukaj w pytaniach" autocomplete="off" style="background:var(--card)"><div id="sres">${searchRes()}</div></div>`;
function searchRes() { const t = SQ.trim().toLowerCase(); if (t.length < 3) return '<p class="note">Wpisz co najmniej 3 znaki. Przeszukujemy treść pytań, odpowiedzi i podstawy prawne.</p>';
  const r = playable().filter(q => (q.question + ' ' + Object.values(q.options).join(' ') + ' ' + q.legalBasis).toLowerCase().includes(t)).slice(0, 40);
  return r.length ? `<p class="small mute" style="margin:0 8px 8px">Znaleziono: ${r.length}${r.length === 40 ? '+' : ''}</p><div class="stack">${reviewList(r.map(q => ({q, ok:true, p:q.correctAnswer, n:q.year + '/' + q.n})))}</div>` : '<p class="note">Brak wyników.</p>'; }
/* arkusze dolne */
function sheet(html, onClick) { const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; o.addEventListener('click', ev => { if (ev.target === o || ev.target.closest('[data-close]')) { o.remove(); return; } onClick && onClick(ev, o); }); document.body.appendChild(o); const f = o.querySelector('input,button'); if (f) f.focus(); return o; }
function confirmBox(txt, ok, okLabel = 'Zakończ') { sheet(`<h3>${txt}</h3><div class="grid2"><button class="btn out" data-close>Wróć</button><button class="btn" data-yes>${okLabel}</button></div>`, (ev, o) => { if (ev.target.closest('[data-yes]')) { o.remove(); ok(); } }); }
const choice = (title, opts, cur, cb) => sheet(`<h3>${title}</h3><div role="radiogroup">${opts.map(([k, l]) => `<button class="radio ${cur === k ? 'on' : ''}" role="radio" aria-checked="${cur === k}" data-v="${k}"><i></i><span class="tt">${l}</span></button>`).join('')}</div>`, (ev, o) => { const b = ev.target.closest('[data-v]'); if (b) { o.remove(); cb(b.dataset.v); } });
/* ---------- zdarzenia ---------- */
function afterRender() { const car = $('#car'); if (car) car.addEventListener('scroll', () => { const i = Math.round(car.scrollLeft / car.clientWidth); document.querySelectorAll('#dots i').forEach((d, k) => d.classList.toggle('on', k === i)); }, {passive:true});
  if (view === 'rank') loadLB(S.rtab || 'all');
  if (['home','profile'].includes(view)) loadLB('all');
  const sq = $('#sq'); if (sq) sq.addEventListener('input', () => { SQ = sq.value; $('#sres').innerHTML = searchRes(); }); }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-act],[data-br],[data-year],[data-diff],[data-bn],[data-bs],[data-rtab],[data-xsrc],[data-xa],[data-xtab],[data-xj],[data-mf],.opt'); if (!t || t.closest('.ov')) return;
  const D = t.dataset;
  if (D.xa) { const x = X(); x.ans[x.i] = x.ans[x.i] === D.xa ? '' : D.xa; save(); document.querySelectorAll('.opt').forEach(b => { const on = x.ans[x.i] === b.dataset.xa; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); }); return; }
  if (t.classList.contains('opt')) { if (!G || t.disabled) return; if (G.mode === 'online') onlinePick(D.k); else localPick(D.k); return; }
  if (D.go) { go(D.go); return; }
  if (D.br) { S.branch = D.br; save(); if (D.back) back(); else render(); return; }
  if (D.year) { S.year = D.year; save(); render(); return; }
  if (D.diff) { S.bot.diff = D.diff; save(); render(); return; }
  if (D.bn) { S.bot.n = +D.bn; save(); render(); return; }
  if (D.bs) { S.bot.sec = +D.bs; save(); render(); return; }
  if (D.rtab) { S.rtab = D.rtab; save(); render(); return; }
  if (D.xsrc) { S.xsrc = D.xsrc; save(); render(); return; }
  if (D.xtab) { XTAB = +D.xtab; render(); return; }
  if (D.xj) { X().i = +D.xj; save(); stack.pop(); view = 'xq'; render(); window.scrollTo(0, 0); return; }
  if (D.mf) { MF = D.mf; render(); return; }
  const a = D.act, x = X();
  switch (a) {
    case 'back': back(); break;
    case 'close':
      if (view === 'match') { if (G && hasOp() && !G.done) confirmBox('Poddać pojedynek? Zostanie zaliczony jako przegrana.', () => { clearTimers(); G.forfeit = true; if (G.mode === 'online' && mRef) { mRef.off(); mRef.child('on/' + uid).onDisconnect().cancel(); mRef.child('on/' + uid).set(false); mRef = null; M = null; } G.res = G.res.filter(Boolean); finish(); }, 'Poddaj'); else { clearTimers(); if (G && G.res.length) finish(); else go('home', true); } }
      else if (view === 'xq') { pauseExam(); go('exam', true); toast('Egzamin wstrzymany'); }
      else go(view === 'xres' ? 'exam' : 'home', true); break;
    case 'find': findOnline(); break;
    case 'cancel': cancelSearch(); render(); break;
    case 'invite': invite(); break;
    case 'bot': startBot(); break;
    case 'train': startTrain(); break;
    case 'share': share(); break;
    case 'copy': copy(false); break;
    case 'next': localNext(); break;
    case 'home': go('home', true); break;
    case 'again': if (G.mode === 'online' || G.mode === 'shadow') { go('duel', true); findOnline(); } else if (G.mode === 'bot') startBot(); else if (G.retry) { const ids = Object.keys(S.mist).filter(id => QBY[id] && QBY[id].status !== 'outdated'); if (ids.length) { startTrain(shuffle(ids.map(id => QBY[id])).slice(0, 10), 'Powtórka błędów'); G.retry = 1; } else { toast('Brak błędów do powtórki'); startTrain(); } } else startTrain(); break;
    case 'google': googleSignIn(); break;
    case 'signout': signOut(); break;
    case 'mtrain': { const ids = Object.keys(S.mist).filter(id => QBY[id] && QBY[id].status !== 'outdated'); if (!ids.length) { toast('Brak błędów do powtórki'); break; } startTrain(shuffle(ids.map(id => QBY[id])).slice(0, 10), 'Powtórka błędów'); G.retry = 1; break; }
    case 'xstart': if (x && !x.done) confirmBox('Rozpocząć nowy egzamin? Niedokończony zostanie usunięty.', () => examStart(S.xsrc), 'Rozpocznij'); else examStart(S.xsrc); break;
    case 'xresume': resumeExam(); break;
    case 'xnext': if (x.i + 1 < x.ids.length) { x.i++; save(); render(); window.scrollTo(0, 0); } else go('xmap'); break;
    case 'xprev': if (x.i > 0) { x.i--; save(); render(); window.scrollTo(0, 0); } break;
    case 'xflag': x.flag = x.flag.includes(x.i) ? x.flag.filter(v => v !== x.i) : x.flag.concat(x.i); save(); render(); break;
    case 'xpause': pauseExam(); go('exam', true); toast('Egzamin wstrzymany – możesz wrócić w dowolnej chwili'); break;
    case 'xend': { const n = x.ans.filter(v => !v).length; confirmBox(`Zakończyć i ocenić egzamin?${n ? ' Bez odpowiedzi: ' + pyt(n) + '.' : ''}`, () => examFinish()); break; }
    case 'xbad': { const e = X(); RV = e.ids.map((id, k) => ({q:xq(k), p:e.ans[k] || '-', ok:xq(k).correctAnswer === e.ans[k], n:k + 1})).filter(r => !r.ok); RVT = 'Analiza błędów'; const rv = RV, rt = RVT; go('review'); RV = rv; RVT = rt; render(); break; }
    case 'xpractice': { const e = X(); const bad = e.ids.map((id, k) => xq(k)).filter((q, k) => q.correctAnswer !== e.ans[k]); startTrain(shuffle(bad).slice(0, 10), 'Ćwicz błędy'); break; }
    case 'more': sheet(`<h3>Aplikant Polska</h3><div class="list" style="padding:0">${li('data-to="source"', 'book', 'Źródło pytań i zastrzeżenia', '')}${li('data-to="privacy"', 'shield', 'Polityka prywatności', '')}${li('data-to="about"', 'info', 'O aplikacji', 'Wersja ' + VER)}</div>`, (ev, o) => { const b = ev.target.closest('[data-to]'); if (b) { o.remove(); go(b.dataset.to); } }); break;
    case 'rename': sheet(`<h3>Nazwa wyświetlana</h3><form id="rnf" class="stack"><input class="txt" id="rn" maxlength="24" value="${esc(S.name)}" aria-label="Nazwa wyświetlana" required><div class="grid2"><button type="button" class="btn out" data-close>Anuluj</button><button class="btn">Zapisz</button></div></form>`); break;
    case 'theme': choice('Motyw', [['light','Jasny'],['dark','Ciemny'],['auto','Systemowy']], S.theme, v => { S.theme = v; save(); applyTheme(); render(); }); break;
    case 'size': choice('Rozmiar tekstu', [['std','Standardowy'],['large','Duży']], S.size, v => { S.size = v; save(); applyTheme(); render(); }); break;
    case 'remind': if (!isNative) { toast('Przypomnienia działają w aplikacji na Androida'); break; } choice('Przypomnienie o nauce', [['','Wyłączone'],['08:00','Codziennie o 8:00'],['13:00','Codziennie o 13:00'],['19:00','Codziennie o 19:00'],['21:00','Codziennie o 21:00']], S.remind, v => setReminder(v)); break;
  }
});
document.addEventListener('submit', e => { e.preventDefault(); const id = e.target.id;
  if (id === 'onbf') { const v = $('#nm').value.trim(); if (!v) return; S.name = v.slice(0, 24); tickPassa(); save(); pushProfile(); go('home', true); if (S.pendingCode) { linkDone = false; checkLink(); } }
  else if (id === 'rnf') { const v = $('#rn').value.trim(); if (v) { S.name = v.slice(0, 24); save(); pushProfile(); delete LB.all; toast('Zapisano'); } e.target.closest('.ov').remove(); render(); }
  else if (id === 'joinf') joinCode($('#jc').value); });
/* ---------- start ---------- */
fbInit();
if (isNative) { const App = plug('App'); if (App) { App.addListener('appUrlOpen', ev => handleDeepLink(ev.url)); App.getLaunchUrl && App.getLaunchUrl().then(r => r && r.url && handleDeepLink(r.url)).catch(() => {}); App.addListener('backButton', () => { const ov = document.querySelector('.ov'); if (ov) { ov.remove(); return; } if (view === 'home') App.exitApp && App.exitApp(); else if (view === 'match') { const c = $('[data-act=close]'); if (c) c.click(); } else if (view === 'xq') { pauseExam(); go('exam', true); } else if (TOP.includes(view) || view === 'onb') go('home', true); else back(); }); } }
else { const d = new URLSearchParams(location.search).get('d'); if (d && /Android/i.test(navigator.userAgent)) setTimeout(() => sheet(`<h3>Zaproszenie do pojedynku</h3><p class="small mute">Masz aplikację Aplikant Polska? Otwórz zaproszenie w aplikacji albo graj w przeglądarce.</p><div class="stack"><a class="btn" href="intent://duel/${esc(d)}#Intent;scheme=aplikantpolska;package=pl.aplikantpolska.app;end">Otwórz w aplikacji</a><button class="btn out" data-close>Graj w przeglądarce</button></div>`), 300); }
let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY + '-q') || 'null'); } catch (e) {}
fetch('questions.json').then(r => r.json()).then(d => { setQ(cached && cached.length > 100 && cached[0].branch && (S.qver || 1) > 1 ? cached : d); if (S.name) tickPassa(); checkBadges(); go(S.name ? 'home' : 'onb', true); }).catch(() => { if (cached) { setQ(cached); go(S.name ? 'home' : 'onb', true); } else $('#app').innerHTML = '<div class="center"><h1>Nie udało się wczytać pytań</h1></div>'; });
})();
