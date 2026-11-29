/* Aplikant Polska – logika aplikacji. Autor: Zafarbek Ergashov */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS = {cywilne:'Prawo cywilne',karne:'Prawo karne',gospodarcze:'Prawo gospodarcze i handlowe',administracyjne:'Prawo administracyjne',konstytucja:'Konstytucja i prawo UE'};
const EXDATE = {2024:'28.09.2024 r.',2025:'27.09.2025 r.',2026:'26.09.2026 r.'};
const RANKS = [['Student',0],['Aplikant',1100],['Asesor',1250],['Adwokat',1400],['Mecenas',1600]];
const DUEL_N = 6, SEC = 20, REV = 3500, EXN = 150, EXMIN = 150, PASS = 100, WAIT_MS = 10000;
const DIFF = {pocz:{n:'Początkujący',acc:[.45,.55],d:[7000,15000]},apl:{n:'Aplikant',acc:[.65,.75],d:[5000,12000]},mec:{n:'Mecenas',acc:[.85,.92],d:[3000,8000]}};
const SHADOW = {acc:[.65,.80],d:[4000,12000]};
const PL_NAMES = ['Kamila Nowak','Jakub Wiśniewski','Zuzanna Kowalczyk','Michał Lewandowski','Aleksandra Wójcik','Piotr Kamiński','Natalia Zielińska','Tomasz Szymański','Julia Woźniak','Mateusz Dąbrowski','Weronika Kozłowska','Bartosz Jankowski','Oliwia Mazur','Krzysztof Krawczyk','Magdalena Piotrowska','Paweł Grabowski','Karolina Pawłowska','Adam Michalski','Agnieszka Król','Łukasz Wieczorek'];
const CITIES = ['Kraków','Warszawa','Wrocław','Poznań','Gdańsk','Łódź','Lublin','Katowice','Szczecin','Białystok','Toruń','Rzeszów','Olsztyn','Opole','Kielce'];
const UNIS = ['UJ','UW','UWr','UAM','UG','UŁ','UMCS','KUL','UŚ','US','UwB','UMK','UR','UWM','UO','SWPS','ALK','UKSW'];
const COLORS = ['#0F172A','#10B981','#6366F1','#F59E0B','#EF4444','#0EA5E9','#EC4899','#64748B'];
const KEY = 'aplikant-polska-v1';
const def = {name:'',city:'',uni:'',rating:1000,points:0,games:0,wins:0,losses:0,draws:0,correct:0,answered:0,days:[],lastDay:'',streak:0,mist:{},hist:[],theme:'auto',exam:null,exams:[],qver:0,cat:'all',diff:'apl',pcount:10,ptimer:0,weekPts:{},weekKey:''};
let S; try { S = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = {...def}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const isNative = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
const plug = n => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n];
/* ---------- motyw ---------- */
function applyTheme() { const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0B1120' : '#0F172A'; }
applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
/* ---------- pomocnicze ---------- */
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
const av = (n, cls = '', ai = false) => `<div class="av ${cls}" style="background:${COLORS[hash(n) % COLORS.length]}" aria-hidden="true">${esc(ini(n))}${ai ? '<span class="ai">AI</span>' : ''}</div>`;
const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
const say = t => { const l = $('#live'); l.textContent = ''; setTimeout(() => l.textContent = t, 40); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);
const plural = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;
const rankOf = r => { let x = RANKS[0][0]; for (const [n, m] of RANKS) if (r >= m) x = n; return x; };
const nextRank = r => RANKS.find(([, m]) => m > r);
const warsawDate = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Warsaw', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date(t));
function weekKey(t = Date.now()) { const d = new Date(warsawDate(t) + 'T12:00:00Z'); const wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd); return d.toISOString().slice(0, 10); }
function weekEnds() { const k = weekKey(); const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 6); return d.toLocaleDateString('pl-PL', {day:'numeric', month:'long'}) + ', 23:59'; }
const fmt = ms => { ms = Math.max(0, ms); const t = Math.floor(ms / 1000); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); };
function tickPassa() { const t = warsawDate(); if (S.lastDay === t) return; const y = warsawDate(Date.now() - 864e5); S.streak = S.lastDay === y ? S.streak + 1 : 1; S.lastDay = t; S.days = (S.days || []).concat(t).slice(-60); save(); }
/* ---------- pytania ---------- */
let Q = [], QBY = {};
const playable = () => Q.filter(q => q.status !== 'outdated');
function setQ(arr) { Q = arr; QBY = {}; for (const q of Q) QBY[q.id] = q; }
const ex = q => q.explanation;
function track(q, ok) { S.answered++; if (ok) { S.correct++; if (q.id in S.mist) { S.mist[q.id]++; if (S.mist[q.id] >= 2) delete S.mist[q.id]; } } else { S.mist[q.id] = 0; } }
/* ---------- Firebase ---------- */
let db = null, uid = null, off = 0, online = false, authUser = null;
const now = () => Date.now() + off;
const ready = () => !!(db && uid);
function fbInit() {
  if (!window.FB_CONFIG || !window.firebase) return;
  try {
    firebase.initializeApp(window.FB_CONFIG); db = firebase.database();
    firebase.auth().onAuthStateChanged(u => { authUser = u; if (u) { uid = u.uid; pushProfile(); checkLink(); syncQuestions(); if (['home','rank','profile'].includes(view)) render(); } else firebase.auth().signInAnonymously().catch(() => {}); });
    db.ref('.info/serverTimeOffset').on('value', s => off = s.val() || 0);
    db.ref('.info/connected').on('value', s => { online = !!s.val(); const el = $('#net'); if (el) el.textContent = online ? 'online' : 'offline'; });
  } catch (e) { console.warn(e); db = null; }
}
function pushProfile() { if (!ready() || !S.name) return; db.ref('users/' + uid).update({name:S.name.slice(0, 24), rating:S.rating, games:S.games, wins:S.wins, points:S.points, city:S.city || null, uni:S.uni || null, ts:firebase.database.ServerValue.TIMESTAMP}).catch(() => {}); }
function addWeekly(p) { if (p <= 0) return; const wk = weekKey(); if (S.weekKey !== wk) { S.weekKey = wk; S.weekPts = 0; } S.weekPts = (+S.weekPts || 0) + p; save(); if (!ready() || !S.name) return; db.ref('weekly/' + wk + '/' + uid).set({name:S.name.slice(0, 24), pts:S.weekPts, city:S.city || null, uni:S.uni || null}).catch(() => {}); }
function syncQuestions() { if (!ready()) return; db.ref('meta/qver').once('value').then(s => { const v = s.val() | 0; if (v > (S.qver || 1)) return db.ref('questions').once('value').then(qs => { const arr = qs.val(); if (Array.isArray(arr) && arr.length > 100) { setQ(arr.filter(Boolean)); try { localStorage.setItem(KEY + '-q', JSON.stringify(arr)); } catch (e) {} S.qver = v; save(); toast('Zaktualizowano bazę pytań'); } }); }).catch(() => {}); }
/* logowanie Google */
async function googleSignIn() {
  if (!window.firebase) return;
  try {
    let cred;
    if (isNative) {
      const FA = plug('FirebaseAuthentication'); if (!FA) { toast('Logowanie Google jest niedostępne'); return; }
      const r = await FA.signInWithGoogle({skipNativeAuth:true}); const tok = r.credential && r.credential.idToken; if (!tok) throw new Error('no token');
      cred = firebase.auth.GoogleAuthProvider.credential(tok);
    }
    const auth = firebase.auth(); const cur = auth.currentUser;
    try {
      if (cred) { if (cur && cur.isAnonymous) await cur.linkWithCredential(cred); else await auth.signInWithCredential(cred); }
      else { const p = new firebase.auth.GoogleAuthProvider(); if (cur && cur.isAnonymous) await cur.linkWithPopup(p); else await auth.signInWithPopup(p); }
    } catch (e) {
      if (e && e.code === 'auth/credential-already-in-use') { const c = e.credential || cred; await auth.signInWithCredential(c); const snap = await db.ref('users/' + auth.currentUser.uid).once('value'); const v = snap.val(); if (v) { S.name = v.name || S.name; S.rating = v.rating || S.rating; S.games = v.games || S.games; S.wins = v.wins || S.wins; S.points = v.points || S.points; S.city = v.city || ''; S.uni = v.uni || ''; save(); } }
      else throw e;
    }
    const u = firebase.auth().currentUser; if (u && !S.name && u.displayName) { S.name = u.displayName.slice(0, 24); save(); }
    toast('Zalogowano przez Google'); pushProfile(); render();
  } catch (e) { console.warn(e); toast('Nie udało się zalogować przez Google'); }
}
async function signOut() { try { const FA = plug('FirebaseAuthentication'); if (FA) await FA.signOut(); } catch (e) {} await firebase.auth().signOut(); toast('Wylogowano'); }
/* ---------- widoki ---------- */
let view = 'home';
const NAVLESS = ['match','search','onb','wait','xq'];
function go(v) { if (v !== view) leaveCleanup(v); view = v; document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.go === v || (v === 'xres' && b.dataset.go === 'exam'))); $('#nav').style.display = NAVLESS.includes(v) ? 'none' : ''; render(); window.scrollTo(0, 0); const h = $('#app h1'); if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); } }
function render() { const f = V[view]; $('#app').innerHTML = f ? f() : ''; }
const V = {};
const topbar = () => { const nr = nextRank(S.rating); return `<div class="top">${av(S.name)}<div class="rankb"><span class="b">${esc(S.name)}</span><span class="r">${rankOf(S.rating)} · ELO ${S.rating}</span></div><div class="sp"></div><span class="chip" title="Punkty">★ ${S.points}</span><span class="chip" id="net" title="Połączenie">${db ? (online ? 'online' : '…') : 'offline'}</span></div>${nr ? `<div class="small mute" style="margin:-6px 0 12px">Do rangi ${nr[0]}: ${nr[1] - S.rating} ELO</div>` : ''}`; };
const ICON_DUEL = '<svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="#fff" opacity=".1"/><path d="M18 18l24 24M54 18L30 42" stroke="#F8FAFC" stroke-width="5" stroke-linecap="round"/><path d="M24 44l-6 6 4 4 6-6M48 44l6 6-4 4-6-6" stroke="#10B981" stroke-width="5" stroke-linecap="round"/></svg>';
const ICON_BOT = '<svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="#fff" opacity=".14"/><rect x="17" y="24" width="38" height="30" rx="11" fill="#F8FAFC"/><circle cx="29" cy="39" r="4" fill="#047857"/><circle cx="43" cy="39" r="4" fill="#047857"/><path d="M36 24v-8" stroke="#F8FAFC" stroke-width="3"/><circle cx="36" cy="14" r="4" fill="#0F172A"/></svg>';
function passa() { const names = ['Pn','Wt','Śr','Cz','Pt','So','Nd']; const t = warsawDate(); const d0 = new Date(weekKey() + 'T12:00:00Z'); const set = new Set(S.days || []); return `<div class="passa">${names.map((n, i) => { const d = new Date(d0); d.setUTCDate(d.getUTCDate() + i); const k = d.toISOString().slice(0, 10); return `<div class="${set.has(k) ? 'on' : ''} ${k === t ? 'today' : ''}">${n}</div>`; }).join('')}</div>`; }
V.home = () => { const mc = Object.keys(S.mist).length; return `${topbar()}
<div class="hero">
<button class="pa duel" data-go="duelmenu"><div><h3>Pojedynek 1v1</h3><p>${DUEL_N} pytań, ${SEC} sekund na odpowiedź. Losowy przeciwnik lub znajomy.</p></div>${ICON_DUEL}</button>
<button class="pa bot" data-go="botmenu"><div><h3>Trening z Botem</h3><p>Wybierz poziom: Początkujący, Aplikant lub Mecenas.</p></div>${ICON_BOT}</button>
</div>
<div class="grid2" style="margin-top:12px">
<button class="tile" data-act="mistakes"><span class="ic">↺</span><b>Powtórka błędów</b><span class="small mute">${mc} ${plural(mc, 'pytanie', 'pytania', 'pytań')} do powtórki</span></button>
<button class="tile" data-go="exam"><span class="ic">§</span><b>Tryb Egzaminacyjny</b><span class="small mute">Działy prawa i symulacja 150 pytań</span></button>
</div>
<div class="card" style="margin-top:12px"><div class="row"><b>Passa</b><div class="sp"></div><span class="xb" style="color:var(--em2)">${S.streak} ${plural(S.streak, 'dzień', 'dni', 'dni')}</span></div>${passa()}</div>
<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-around;text-align:center"><div><div class="xb" style="font-size:21px">${S.games}</div><div class="small mute">Pojedynki</div></div><div><div class="xb" style="font-size:21px">${S.wins}</div><div class="small mute">Wygrane</div></div><div><div class="xb" style="font-size:21px">${S.answered ? Math.round(100 * S.correct / S.answered) : 0}%</div><div class="small mute">Skuteczność</div></div></div></div>
<p class="note">Pytania: oficjalne zestawy z egzaminów wstępnych na aplikację adwokacką i radcowską (2024–2026) z wykazami prawidłowych odpowiedzi. Zweryfikowano zmiany przepisów do 29.11.2026 r.</p>`; };
V.duelmenu = () => `<h1>Pojedynek 1v1</h1><p class="mute">${DUEL_N} losowych pytań, ${SEC} s na odpowiedź, punkty za poprawność i szybkość.</p>
<div class="lst">
<button class="li" data-act="find"><span class="av" style="background:var(--em)">⚔</span><div class="sp"><div class="b">Losowy przeciwnik</div><div class="small mute">Gra z osobą online. Jeśli nikt nie dołączy w ciągu 10 s, zagrasz z oznaczonym przeciwnikiem AI.</div></div></button>
<button class="li" data-act="invite"><span class="av" style="background:#6366F1">✉</span><div class="sp"><div class="b">Zaproś znajomego</div><div class="small mute">Wyślij link lub kod do prywatnego pojedynku.</div></div></button>
<button class="li" data-go="join"><span class="av" style="background:#64748B">#</span><div class="sp"><div class="b">Mam kod zaproszenia</div><div class="small mute">Dołącz do pokoju znajomego.</div></div></button>
<button class="li" data-go="botmenu"><span class="av" style="background:#047857">AI</span><div class="sp"><div class="b">Trening z Botem</div><div class="small mute">Bez wpływu na ranking ELO, punkty do Ligi Tygodniowej.</div></div></button>
</div>
<h2>Ostatnie pojedynki</h2><div class="lst">${(S.hist || []).slice(-6).reverse().map(h => `<div class="li">${av(h.op, 'sm', h.ai)}<div class="sp"><div class="b">${esc(h.op)}</div><div class="small mute">${esc(h.d)}${h.ai ? ' · AI' : ''}</div></div><span class="pts" style="color:${h.r === 1 ? 'var(--em)' : h.r === 0 ? 'var(--red)' : 'var(--mute)'}">${h.me}:${h.os}</span></div>`).join('') || '<div class="li small mute">Brak rozegranych pojedynków.</div>'}</div>`;
const catSeg = () => `<div class="seg">${[['all', 'Wszystkie działy']].concat(Object.entries(CATS)).map(([k, l]) => `<button data-cat="${k}" class="${S.cat === k ? 'on' : ''}" aria-pressed="${S.cat === k}">${esc(l)}</button>`).join('')}</div>`;
V.botmenu = () => `<h1>Trening z Botem</h1><p class="mute">Pojedynek ${DUEL_N} pytań z przeciwnikiem AI. Nie zmienia rankingu ELO.</p>
<h2>Poziom trudności</h2><div class="lst">${Object.entries(DIFF).map(([k, d]) => `<button class="li" data-diff="${k}" style="${S.diff === k ? 'border:2px solid var(--em)' : ''}"><div class="sp"><div class="b">${d.n}</div><div class="small mute">Skuteczność ok. ${Math.round(d.acc[0] * 100)}–${Math.round(d.acc[1] * 100)}%, odpowiedź w ${d.d[0] / 1000}–${d.d[1] / 1000} s</div></div>${S.diff === k ? '<b style="color:var(--em)">✓</b>' : ''}</button>`).join('')}</div>
<h2>Dział</h2>${catSeg()}
<button class="btn em" style="margin-top:16px" data-act="bot">Rozpocznij trening</button>`;
V.rank = () => { const tab = S.rtab || 'global'; return `<h1>Ranking</h1><div class="tabs" style="margin-top:12px" role="tablist"><button role="tab" data-rtab="global" class="${tab === 'global' ? 'on' : ''}">Ranking Globalny</button><button role="tab" data-rtab="weekly" class="${tab === 'weekly' ? 'on' : ''}">Liga Tygodniowa</button></div>
<div class="row" style="margin-top:10px;gap:8px"><select class="txt" id="fcity" aria-label="Miasto"><option value="">Wszystkie miasta</option>${CITIES.map(c => `<option ${S.fcity === c ? 'selected' : ''}>${c}</option>`).join('')}</select><select class="txt" id="funi" aria-label="Uczelnia"><option value="">Wszystkie uczelnie</option>${UNIS.map(c => `<option ${S.funi === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
${tab === 'weekly' ? `<p class="small mute" style="margin:10px 0 0">Liga kończy się w niedzielę ${weekEnds()} (czasu polskiego). Twoje punkty w tym tygodniu: <b>${S.weekKey === weekKey() ? S.weekPts | 0 : 0}</b>.</p>` : ''}
<ol class="lst" id="lb" style="margin-top:12px"><li class="li mute">${ready() ? 'Wczytywanie…' : 'Ranking wymaga połączenia z internetem.'}</li></ol>
<p class="note">Ranking Globalny: ELO z pojedynków z ludźmi i przeciwnikami AI w trybie losowym. Liga Tygodniowa: punkty ze wszystkich pojedynków w bieżącym tygodniu.</p>`; };
function loadLB() { if (!ready()) return; const tab = S.rtab || 'global'; const ref = tab === 'global' ? db.ref('users').orderByChild('rating').limitToLast(200) : db.ref('weekly/' + weekKey()).orderByChild('pts').limitToLast(200);
  ref.once('value').then(s => { const a = []; s.forEach(c => { const v = c.val(); if (v && v.name) a.push({id:c.key, n:v.name, v:tab === 'global' ? v.rating | 0 : v.pts | 0, city:v.city || '', uni:v.uni || '', r:v.rating | 0}); });
    let b = a.sort((x, y) => y.v - x.v); if (S.fcity) b = b.filter(x => x.city === S.fcity); if (S.funi) b = b.filter(x => x.uni === S.funi);
    const el = $('#lb'); if (!el || view !== 'rank') return;
    el.innerHTML = b.slice(0, 100).map((x, i) => `<li class="li ${x.id === uid ? 'me' : ''}"><span class="rk">${i + 1}</span>${av(x.n, 'sm')}<div class="sp"><div class="b">${esc(x.n)}${x.id === uid ? ' (Ty)' : ''}</div><div class="small mute">${esc([tab === 'global' ? rankOf(x.v) : rankOf(x.r), x.city, x.uni].filter(Boolean).join(' · '))}</div></div><span class="pts">${x.v}${tab === 'global' ? '' : ' pkt'}</span></li>`).join('') || '<li class="li mute">Brak graczy w tym widoku.</li>'; }).catch(() => { const el = $('#lb'); if (el) el.innerHTML = '<li class="li mute">Nie udało się wczytać rankingu.</li>'; }); }
V.profile = () => { const u = authUser; const g = u && !u.isAnonymous; return `<h1>Profil</h1>
<div class="card" style="margin-top:12px"><div class="row">${av(S.name, 'lg')}<div><div class="xb" style="font-size:19px">${esc(S.name)}</div><div class="mute">${rankOf(S.rating)} · ELO ${S.rating} · ★ ${S.points}</div><div class="small mute">${g ? 'Konto Google: ' + esc(u.email || '') : 'Gość (konto anonimowe)'}</div></div></div>
<div style="margin-top:14px">${g ? '<button class="btn ghost" data-act="signout">Wyloguj się</button>' : `<button class="gbtn" data-act="google"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.4-.4-3.5z"/></svg>Zaloguj się przez Google</button><p class="small mute" style="margin:8px 0 0">Zachowasz ranking i postępy na innych urządzeniach.</p>`}</div></div>
<h2>Dane w rankingu</h2><form id="pf" style="display:grid;gap:10px"><label class="small b" for="pn">Imię lub pseudonim</label><input class="txt" id="pn" maxlength="24" value="${esc(S.name)}" required>
<label class="small b" for="pc">Miasto (opcjonalnie)</label><select class="txt" id="pc"><option value="">—</option>${CITIES.map(c => `<option ${S.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
<label class="small b" for="pu">Uczelnia (opcjonalnie)</label><select class="txt" id="pu"><option value="">—</option>${UNIS.map(c => `<option ${S.uni === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
<button class="btn">Zapisz</button></form>
<h2>Wygląd</h2><div class="seg">${[['auto', 'Systemowy'], ['light', 'Jasny'], ['dark', 'Ciemny']].map(([k, l]) => `<button data-th="${k}" class="${S.theme === k ? 'on' : ''}" aria-pressed="${S.theme === k}">${l}</button>`).join('')}</div>
<h2>O aplikacji</h2><div class="card small"><p style="margin-top:0">Aplikant Polska wykorzystuje oficjalne zestawy pytań testowych z egzaminów wstępnych na aplikację adwokacką i radcowską (28.09.2024, 27.09.2025, 26.09.2026) wraz z wykazami prawidłowych odpowiedzi ogłoszonymi przez Ministra Sprawiedliwości.</p><p>Podstawy prawne sprawdzono pod kątem zmian w Dzienniku Ustaw do 29.11.2026 r. Pytania, na które zmiana przepisów wpłynęła, zostały wyłączone z gry.</p><p style="margin-bottom:0" class="mute">Aplikacja nie jest oficjalnym produktem Ministerstwa Sprawiedliwości i nie stanowi porady prawnej. Autor: Zafarbek Ergashov.</p></div>`; };
V.onb = () => `<div class="center"><div class="logo"><img src="icon-192.png" alt=""></div><h1>Aplikant Polska</h1><p class="mute" style="max-width:340px">Pojedynki 1v1, trening z botem i egzamin próbny na podstawie oficjalnych testów na aplikację adwokacką i radcowską.</p>
<form id="onbf" style="width:100%;max-width:340px;display:grid;gap:10px;text-align:left"><label class="b" for="nm">Jak masz na imię?</label><input class="txt" id="nm" maxlength="24" placeholder="np. Kamila" autocomplete="given-name" required><button class="btn em">Graj jako gość</button></form>
<button class="gbtn" style="max-width:340px" data-act="google">Kontynuuj z Google</button></div>`;
/* ---------- silnik rozgrywki ---------- */
let G = null, timers = [];
const clearTimers = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };
const ptsFor = (ok, ms, lim) => ok ? 100 + (lim ? Math.max(0, Math.floor((lim * 1000 - ms) / 200)) : 50) : 0;
const maxPts = n => n * 200;
function hudV() { const d = G.mode !== 'practice'; const mx = maxPts(G.qs.length);
  return `<div class="hud"><div class="pl">${av(S.name, 'sm')}<span class="nm">Ty</span><span class="sc" id="ms">${G.me}</span><div class="bar"><i id="mbar" style="width:${100 * G.me / mx}%"></i></div></div>
<div class="ring" role="timer" aria-label="Pozostały czas">${G.sec ? `<svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" stroke="var(--line)" stroke-width="7" fill="none"/><circle id="arc" cx="36" cy="36" r="30" stroke="var(--em)" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="188.5" stroke-dashoffset="0"/></svg><span id="sec">${G.sec}</span>` : `<span style="font-size:15px">${G.i + 1}/${G.qs.length}</span>`}</div>
${d ? `<div class="pl r">${av(G.op.n, 'sm', G.op.ai)}<span class="nm">${esc(G.op.n)}${G.op.ai ? ' · AI' : ''}</span><span class="sc" id="os">${G.os}</span><div class="bar"><i id="obar" style="width:${100 * G.os / mx}%"></i></div></div>` : `<div class="pl r"><span class="nm">${esc(G.title || 'Trening')}</span><span class="sc">${G.i + 1}/${G.qs.length}</span></div>`}</div>`; }
V.match = () => { if (G.mode === 'online' && M && M.shown === -1) return `<div class="center"><h1>Przeciwnik znaleziony!</h1>${vsBlock()}<p class="mute">Start za <b id="cd">3</b> s</p></div>`;
  const q = G.qs[G.i];
  return `${hudV()}<div class="dots" aria-label="Pytanie ${G.i + 1} z ${G.qs.length}">${G.qs.map((_, k) => `<i class="${k < G.i ? (G.res[k] && G.res[k].ok ? 'ok' : 'no') : k === G.i ? 'cur' : ''}"></i>`).join('')}</div>
<div class="card"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="tag">${esc(CATS[q.category])}</span><span class="tag">Egzamin ${q.year}, pyt. ${q.n}</span></div>
<p class="qtext" id="qt">${esc(q.question)}</p>
<div class="opts" role="group" aria-labelledby="qt">${['A', 'B', 'C'].map(k => `<button class="opt" data-k="${k}"><span class="k">${k}</span><span>${esc(q.options[k])}</span></button>`).join('')}</div>
<div class="status" id="st" aria-live="polite"></div><div id="after" aria-live="polite"></div></div>
<button class="btn ghost" style="margin-top:12px" data-act="quit">${G.mode === 'practice' ? 'Zakończ trening' : 'Poddaj pojedynek'}</button>`; };
const vsBlock = () => `<div class="hud" style="width:100%;max-width:360px;margin:10px auto"><div class="pl" style="align-items:center">${av(S.name, 'lg')}<span class="nm">${esc(S.name)}</span><span class="small mute">${rankOf(S.rating)} · ${S.rating}</span></div><div class="xb" style="text-align:center;font-size:22px">VS</div><div class="pl" style="align-items:center">${av(G.op.n, 'lg', G.op.ai)}<span class="nm">${esc(G.op.n)}</span><span class="small mute">${G.op.ai ? 'Przeciwnik AI' : rankOf(G.op.r) + ' · ' + G.op.r}</span></div></div>`;
function updHud() { const mx = maxPts(G.qs.length); const a = $('#ms'), b = $('#os'), c = $('#mbar'), d = $('#obar'); if (a) a.textContent = G.me; if (b) b.textContent = G.os; if (c) c.style.width = 100 * G.me / mx + '%'; if (d) d.style.width = 100 * G.os / mx + '%'; }
function setTimer(el, lim) { const C = 188.5; const s = $('#sec'), a = $('#arc'); if (!s) return; s.textContent = Math.max(0, Math.ceil((lim - el) / 1000)); a.style.strokeDashoffset = C * Math.min(1, el / lim); a.style.stroke = lim - el <= 5000 ? 'var(--red)' : 'var(--em)'; }
function markReveal(q, picked, opPick, ok, pts, opOk, opPts, nextLabel) {
  document.querySelectorAll('.opt').forEach(b => { b.disabled = true; const k = b.dataset.k; if (k === q.correctAnswer) b.classList.add('ok'); else if (k === picked) b.classList.add('no'); });
  if (opPick && opPick !== '-') { const ob = document.querySelector(`.opt[data-k="${opPick}"]`); if (ob && !ob.querySelector('.opb')) ob.insertAdjacentHTML('beforeend', `<span class="opb">${esc(G.op.n.split(' ')[0])}</span>`); }
  updHud(); const st = $('#st'); if (st) st.textContent = '';
  const msg = picked === '-' ? 'Koniec czasu.' : ok ? `Dobrze! +${pts}` : 'Źle.';
  $('#after').innerHTML = `<div class="fb"><b style="color:${ok ? 'var(--em)' : 'var(--red)'}">${msg}</b> Prawidłowa odpowiedź: <b>${q.correctAnswer}</b>.${G.mode !== 'practice' ? `<br><span class="small mute">${esc(G.op.n.split(' ')[0])}: ${opOk == null ? 'brak odpowiedzi' : opOk ? 'dobrze, +' + opPts : 'źle'}</span>` : ''}<div class="basis"><b>Podstawa prawna:</b> ${esc(q.legalBasis)}<br><span class="mute">${esc(ex(q))}</span></div></div>${nextLabel ? `<button class="btn" style="margin-top:12px" data-act="next">${nextLabel}</button>` : ''}`;
  say(msg + ' Prawidłowa odpowiedź ' + q.correctAnswer + '.'); }
/* --- tryb AI / trening --- */
function makeAI(prof, label) { const n = PL_NAMES[Math.random() * PL_NAMES.length | 0]; return {n, ai:true, r:Math.max(800, S.rating + Math.round(rnd(-80, 80))), acc:rnd(prof.acc[0], prof.acc[1]), d:prof.d, label}; }
function startLocal(mode, qs, op, opts = {}) { G = Object.assign({mode, qs, i:0, me:0, os:0, res:[], op, sec:SEC}, opts); go('match'); localQ(); }
function localQ() { const q = G.qs[G.i]; G.picked = null; G.locked = false; G.t0 = Date.now(); G.opDone = G.mode === 'practice'; G.opPick = null;
  const lim = G.sec * 1000;
  if (G.mode !== 'practice') { G.opT = rnd(G.op.d[0], Math.min(G.op.d[1], lim - 300)); G.opPick = Math.random() < G.op.acc ? q.correctAnswer : shuffle(['A', 'B', 'C'].filter(x => x !== q.correctAnswer))[0];
    timers.push(setTimeout(() => { G.opDone = true; const st = $('#st'); if (G.picked === null && st) st.textContent = `${G.op.n.split(' ')[0]} już odpowiedział(a).`; if (G.picked !== null) localReveal(); }, G.opT)); }
  if (lim) timers.push(setInterval(() => { const el = Date.now() - G.t0; if (G.locked) return; setTimer(el, lim); if (el >= lim && G.picked === null) { G.picked = '-'; G.pickT = lim; if (G.mode !== 'practice' && !G.opDone) { G.opDone = true; } localReveal(); } }, 200)); }
function localPick(k) { if (G.picked !== null || G.locked) return; G.picked = k; G.pickT = Date.now() - G.t0; document.querySelector(`.opt[data-k="${k}"]`).classList.add('pick'); if (G.opDone) localReveal(); else $('#st').textContent = 'Odpowiedź zapisana. Czekamy na przeciwnika…'; }
function localReveal() { if (G.locked) return; G.locked = true; clearTimers(); const q = G.qs[G.i]; const ok = G.picked === q.correctAnswer;
  const pts = ptsFor(ok, G.pickT, G.sec); G.me += pts; track(q, ok); let opOk = null, opPts = 0;
  if (G.mode !== 'practice') { opOk = G.opPick === q.correctAnswer; opPts = ptsFor(opOk, G.opT, G.sec); G.os += opPts; }
  G.res.push({ok, q, p:G.picked, pts}); save();
  markReveal(q, G.picked, G.mode !== 'practice' ? G.opPick : null, ok, pts, opOk, opPts, G.i + 1 < G.qs.length ? 'Następne pytanie' : 'Zobacz wynik');
  if (G.mode !== 'practice') timers.push(setTimeout(localNext, ok ? 3500 : 6000)); }
function localNext() { clearTimers(); G.i++; if (G.i >= G.qs.length) return finish(); render(); localQ(); }
const pickQs = (n, cat) => shuffle(playable().filter(q => !cat || cat === 'all' || q.category === cat)).slice(0, n);
function startBot() { const qs = pickQs(DUEL_N, S.cat); if (qs.length < DUEL_N) { toast('Za mało pytań w tym dziale'); return; } startLocal('bot', qs, makeAI(DIFF[S.diff], DIFF[S.diff].n), {title:'Trening z Botem'}); }
function startPractice(qs, title, sec) { if (!qs.length) { toast('Brak pytań'); return; } startLocal('practice', qs, null, {title, sec:sec || 0}); }
/* --- online: kojarzenie, zaproszenia --- */
let M = null, mRef = null, lobbyIv = null, pendRef = null, waitCode = null, fallbackT = null;
function needOnline() { if (!db) { toast('Tryb online jest niedostępny'); return false; } if (!ready()) { toast('Brak połączenia z internetem'); return false; } if (!S.name) { go('onb'); return false; } return true; }
function listenPending() { pendRef = db.ref('pending/' + uid); pendRef.on('value', s => { const id = s.val(); if (id) { pendRef.remove(); stopWaiting(); openMatch(id); } }); }
function stopWaiting() { if (lobbyIv) { clearInterval(lobbyIv); lobbyIv = null; } if (fallbackT) { clearTimeout(fallbackT); fallbackT = null; } if (pendRef) { pendRef.off(); pendRef = null; } }
const meInfo = () => ({name:S.name.slice(0, 24), rating:S.rating});
function createMatch(other) { const ref = db.ref('matches').push(); const qs = pickQs(DUEL_N).map(q => q.id); const p = {}; p[uid] = meInfo(); p[other.uid] = {name:other.name, rating:other.rating | 0};
  return ref.set({p, qs, s:{0:now() + 4000}, ts:firebase.database.ServerValue.TIMESTAMP}).then(() => db.ref('pending/' + other.uid).set(ref.key)).then(() => ref.key); }
function findOnline() { if (!S.name) { go('onb'); return; } if (!db || !ready()) { toast('Brak połączenia – gramy z przeciwnikiem AI'); startShadow(); return; }
  go('search'); let partner = null;
  db.ref('lobby').transaction(cur => { partner = null; if (cur && cur.uid !== uid && now() - (cur.ts || 0) < 20000) { partner = cur; return null; } return {uid, name:S.name.slice(0, 24), rating:S.rating, ts:now()}; }).then(r => {
    if (!r.committed || view !== 'search') return;
    if (partner) { createMatch(partner).then(openMatch).catch(() => { toast('Błąd połączenia'); go('duelmenu'); }); return; }
    listenPending(); lobbyIv = setInterval(() => db.ref('lobby').transaction(cur => cur && cur.uid === uid ? Object.assign(cur, {ts:now()}) : cur), 5000);
    fallbackT = setTimeout(() => { let mine = false; db.ref('lobby').transaction(cur => { mine = !!(cur && cur.uid === uid); return mine ? null : cur; }).then(r2 => { if (r2.committed && mine && view === 'search') { stopWaiting(); startShadow(); } }).catch(() => { if (view === 'search') { stopWaiting(); startShadow(); } }); }, WAIT_MS);
  }).catch(() => { toast('Błąd połączenia'); go('duelmenu'); }); }
function startShadow() { const qs = pickQs(DUEL_N); startLocal('shadow', qs, makeAI(SHADOW, 'Przeciwnik AI')); }
function cancelSearch() { stopWaiting(); clearTimers(); if (ready()) { db.ref('lobby').transaction(cur => cur && cur.uid === uid ? null : cur); if (waitCode) db.ref('rooms/' + waitCode).remove(); } waitCode = null; }
V.search = () => `<div class="center"><div class="pulse">${av(S.name, 'lg')}</div><h1>Szukamy przeciwnika…</h1><p class="mute" style="max-width:330px">Jeśli w ciągu 10 sekund nikt nie dołączy, zagrasz z przeciwnikiem AI (będzie wyraźnie oznaczony).</p><button class="btn ghost" style="max-width:260px" data-act="cancel">Anuluj</button></div>`;
const genCode = () => Array.from({length:6}, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
function invite() { if (!needOnline()) return; waitCode = genCode(); db.ref('rooms/' + waitCode).set({host:uid, name:S.name.slice(0, 24), rating:S.rating, ts:firebase.database.ServerValue.TIMESTAMP}).then(() => { listenPending(); go('wait'); }).catch(() => toast('Błąd połączenia')); }
const inviteLink = () => (window.WEB_URL || location.href.split('?')[0]) + '?d=' + waitCode;
const inviteText = () => `${S.name} zaprasza Cię na pojedynek w aplikacji Aplikant Polska (6 pytań z egzaminu na aplikację). Dołącz: ${inviteLink()} lub wpisz kod ${waitCode}.`;
V.wait = () => `<div class="center"><h1>Czekamy na znajomego</h1><p class="mute" style="max-width:330px">Wyślij link. Pojedynek zacznie się, gdy znajomy go otworzy lub wpisze kod.</p><div class="code" aria-label="Kod zaproszenia">${esc(waitCode)}</div><p class="small mute" style="word-break:break-all;margin:0">${esc(inviteLink())}</p>
<div style="display:grid;gap:8px;width:100%;max-width:340px"><button class="btn em" data-act="share">Udostępnij link</button><button class="btn ghost" data-act="copy">Kopiuj link</button><button class="btn ghost" data-act="cancel">Anuluj</button></div></div>`;
function share() { const t = inviteText(); const C = plug('Share'); if (C) C.share({title:'Aplikant Polska', text:t, dialogTitle:'Zaproś znajomego'}).catch(() => {}); else if (navigator.share) navigator.share({title:'Aplikant Polska', text:t}).catch(() => {}); else copy(); }
function copy() { const t = inviteText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Skopiowano')).catch(() => toast('Kod: ' + waitCode)); }
V.join = () => `<h1>Dołącz do pojedynku</h1><p class="mute">Wpisz 6-znakowy kod od znajomego.</p><form id="joinf" style="display:grid;gap:10px"><input class="txt" id="jc" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="np. K7M2QX" aria-label="Kod zaproszenia" style="text-transform:uppercase;letter-spacing:.15em;font-weight:800"><button class="btn em">Dołącz</button></form>`;
function joinCode(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) { toast('Kod ma 6 znaków'); return; } if (!needOnline()) { S.pendingCode = code; save(); return; }
  let host = null; db.ref('rooms/' + code).transaction(cur => { host = null; if (cur && cur.host !== uid) { host = cur; return null; } return cur; }).then(r => {
    if (!host) { toast(r.snapshot.exists() ? 'To Twój własny kod' : 'Nie znaleziono pokoju lub kod wygasł'); return; }
    createMatch({uid:host.host, name:host.name, rating:host.rating}).then(openMatch); }).catch(() => toast('Błąd połączenia')); }
let linkDone = false;
function checkLink() { if (linkDone) return; const d = new URLSearchParams(location.search).get('d') || S.pendingCode; if (!d) return; linkDone = true; delete S.pendingCode; save(); try { history.replaceState(null, '', location.pathname); } catch (e) {} if (!S.name) { S.pendingCode = d; save(); return; } joinCode(d); }
function handleDeepLink(url) { const m = String(url || '').match(/[?&]d=([A-Za-z0-9]{6})|duel\/([A-Za-z0-9]{6})/); if (!m) return; const c = m[1] || m[2]; if (!S.name || !ready()) { S.pendingCode = c; save(); linkDone = false; return; } joinCode(c); }
/* --- online: rozgrywka --- */
function openMatch(id) { mRef = db.ref('matches/' + id); G = null; M = {id, data:null, shown:-1, revealed:-1};
  mRef.child('on/' + uid).set(true); mRef.child('on/' + uid).onDisconnect().set(false);
  mRef.on('value', s => { const d = s.val(); if (!d) return; M.data = d; if (!G) { const op = Object.keys(d.p).find(k => k !== uid); const qs = d.qs.map(i => QBY[i]).filter(Boolean); if (qs.length < d.qs.length) { toast('Zaktualizuj aplikację, aby zagrać'); return; }
    G = {mode:'online', qs, i:0, me:0, os:0, res:[], op:{n:d.p[op].name, r:d.p[op].rating | 0, uid:op}, sec:SEC}; go('match'); timers.push(setInterval(tick, 200)); tick(); } else tick(); }); }
const A = (u, i) => M.data && M.data.a && M.data.a[u] && M.data.a[u][i];
const sAt = i => M.data && M.data.s ? M.data.s[i] : undefined;
function tick() { if (!M || !M.data || !G || G.mode !== 'online') return; const d = M.data, t = now();
  let i = 0; while (sAt(i + 1) !== undefined && t >= sAt(i + 1)) i++;
  if (i >= G.qs.length) return finishOnline();
  const st = sAt(i); if (st === undefined) return;
  if (t < st) { const c = $('#cd'); if (c) c.textContent = Math.max(1, Math.ceil((st - t) / 1000)); return; }
  if (M.shown !== i) { M.shown = i; G.i = i; G.picked = A(uid, i) ? A(uid, i).k : null; render(); if (i === 0) say('Pojedynek rozpoczęty.'); }
  const el = t - st, lim = SEC * 1000; if (M.revealed !== i) setTimer(el, lim);
  const mine = A(uid, i), his = A(G.op.uid, i), opGone = d.on && d.on[G.op.uid] === false;
  if (his && M.revealed !== i) { const s2 = $('#st'); if (s2 && !s2.dataset.h) { s2.dataset.h = 1; s2.textContent = `${G.op.n.split(' ')[0]} już odpowiedział(a).`; } }
  if (el >= lim && !mine && G.picked === null) { G.picked = '-'; mRef.child('a/' + uid + '/' + i).set({k:'-', ms:lim}); }
  const both = (mine || G.picked === '-') && (his || opGone);
  if ((both || el >= lim + 800) && M.revealed !== i) { M.revealed = i; onlineReveal(i); }
  if (M.revealed === i && his && G.res[i] && !G.res[i].opSeen) { G.res[i].opSeen = true; onlineReveal(i, true); }
  if (sAt(i + 1) === undefined && (both || el >= lim)) { const next = both ? t + REV : st + lim + REV; mRef.child('s/' + (i + 1)).transaction(c => c === null ? next : undefined); } }
function onlinePick(k) { const i = M.shown; if (G.picked !== null || M.revealed === i) return; G.picked = k; const ms = now() - sAt(i); document.querySelector(`.opt[data-k="${k}"]`).classList.add('pick'); $('#st').textContent = 'Odpowiedź zapisana. Czekamy na przeciwnika…'; mRef.child('a/' + uid + '/' + i).set({k, ms}); }
function onlineReveal(i, upd) { const q = G.qs[i], mine = A(uid, i) || {k:G.picked || '-', ms:SEC * 1000}, his = A(G.op.uid, i); const ok = mine.k === q.correctAnswer;
  if (!upd) { const pts = ptsFor(ok, mine.ms, SEC); G.me += pts; track(q, ok); G.res[i] = {ok, q, p:mine.k, pts}; save(); }
  let opOk = null, opPts = 0; if (his) { opOk = his.k === q.correctAnswer; opPts = ptsFor(opOk, his.ms, SEC); if (!G.res[i].opc) { G.res[i].opc = true; G.os += opPts; } }
  markReveal(q, mine.k, his ? his.k : null, ok, G.res[i].pts, opOk, opPts, null); }
function finishOnline() { if (G.done) return; G.done = true; clearTimers(); if (mRef) { mRef.off(); mRef.child('on/' + uid).onDisconnect().cancel(); mRef.child('on/' + uid).set(false); }
  for (let i = 0; i < G.qs.length; i++) { const q = G.qs[i]; if (!G.res[i]) { const mine = A(uid, i); const ok = !!mine && mine.k === q.correctAnswer; const pts = mine ? ptsFor(ok, mine.ms, SEC) : 0; G.me += pts; G.res[i] = {ok, q, p:mine ? mine.k : '-', pts}; }
    const his = A(G.op.uid, i); if (his && !G.res[i].opc) { G.res[i].opc = true; G.os += ptsFor(his.k === q.correctAnswer, his.ms, SEC); } }
  finish(); }
function finish() { clearTimers(); const d = G.mode !== 'practice'; let r = null;
  if (d) { r = G.forfeit ? 0 : G.me > G.os ? 1 : G.me < G.os ? 0 : .5; G.r = r; S.games++; if (r === 1) S.wins++; else if (r === 0) S.losses++; else S.draws++;
    if (G.mode === 'online' || G.mode === 'shadow') { const K = G.mode === 'online' ? 32 : 16; const e = 1 / (1 + 10 ** ((G.op.r - S.rating) / 400)); G.delta = Math.round(K * (r - e)); S.rating = Math.max(100, S.rating + G.delta); }
    const wp = Math.round(G.me / 10) + (r === 1 ? 30 : r === .5 ? 15 : 5); G.wp = wp; S.points += wp; addWeekly(wp);
    S.hist = (S.hist || []).concat({op:G.op.n, ai:!!G.op.ai, me:G.me, os:G.os, r, d:new Date().toLocaleDateString('pl-PL')}).slice(-30); }
  else { const p = G.res.filter(x => x.ok).length * 5; S.points += p; G.wp = p; }
  save(); pushProfile(); view = 'result'; $('#nav').style.display = ''; render(); window.scrollTo(0, 0);
  say(d ? (r === 1 ? 'Wygrana! ' : r === 0 ? 'Przegrana. ' : 'Remis. ') + G.me + ' do ' + G.os : 'Trening zakończony.'); }
const review = list => list.map((x, k) => `<details class="rv"><summary><span class="dot" style="background:${x.ok ? 'var(--em)' : 'var(--red)'}" aria-label="${x.ok ? 'dobrze' : 'źle'}"></span><span>${x.k || k + 1}. ${esc(x.q.question)}</span></summary>
<p><b>Prawidłowa odpowiedź: ${x.q.correctAnswer}) ${esc(x.q.options[x.q.correctAnswer])}</b></p>${x.p && x.p !== '-' && !x.ok ? `<p class="mute">Twoja odpowiedź: ${x.p}) ${esc(x.q.options[x.p])}</p>` : x.p === '-' || !x.p ? '<p class="mute">Brak odpowiedzi</p>' : ''}
<div class="basis"><b>Podstawa prawna:</b> ${esc(x.q.legalBasis)}<br>${esc(ex(x.q))}<br><span class="small mute">Egzamin ${EXDATE[x.q.year]}, pyt. ${x.q.n} · ${esc(CATS[x.q.category])}</span></div></details>`).join('');
V.result = () => { const d = G.mode !== 'practice'; const t = !d ? 'Trening zakończony' : G.r === 1 ? 'Wygrana!' : G.r === 0 ? 'Przegrana' : 'Remis'; const nOk = G.res.filter(x => x && x.ok).length;
  return `<div class="card" style="text-align:center;padding:22px 16px"><div class="small mute">${{online:'Pojedynek online', shadow:'Pojedynek · Przeciwnik AI', bot:'Trening z Botem · ' + (G.op && G.op.label || ''), practice:esc(G.title || 'Trening')}[G.mode]}</div><h1 style="font-size:30px;margin-top:4px;color:${!d ? 'var(--ink)' : G.r === 1 ? 'var(--em)' : G.r === 0 ? 'var(--red)' : 'var(--ink)'}">${t}</h1>
${d ? `<div class="hud" style="margin:16px 0"><div class="pl" style="align-items:center">${av(S.name, 'lg')}<span class="sc">${G.me}</span><span class="small">Ty</span></div><div class="xb">VS</div><div class="pl" style="align-items:center">${av(G.op.n, 'lg', G.op.ai)}<span class="sc">${G.os}</span><span class="small">${esc(G.op.n)}</span></div></div>` : ''}
<p class="b" style="margin:0">${nOk} / ${G.res.length} poprawnych odpowiedzi</p>
${G.delta != null ? `<p style="margin:6px 0 0;font-weight:800;color:${G.delta >= 0 ? 'var(--em)' : 'var(--red)'}">${G.delta >= 0 ? '+' : ''}${G.delta} ELO → ${S.rating} (${rankOf(S.rating)})</p>` : d ? '<p class="small mute" style="margin:6px 0 0">Trening z Botem nie zmienia rankingu ELO.</p>' : ''}
<p class="small mute" style="margin:4px 0 0">+${G.wp} pkt${d ? ' do Ligi Tygodniowej' : ''}</p>
<div style="display:grid;gap:8px;margin-top:14px"><button class="btn em" data-act="${G.mode === 'online' || G.mode === 'shadow' ? 'find' : G.mode === 'bot' ? 'bot' : 'home'}">${G.mode === 'practice' ? 'Wróć do startu' : 'Zagraj ponownie'}</button><button class="btn ghost" data-go="home">Start</button></div></div>
<h2>Omówienie pytań</h2><div class="lst">${review(G.res.filter(Boolean))}</div>`; };
function leaveCleanup(next) { if (view === 'search' || view === 'wait') cancelSearch(); if (view === 'match' && next !== 'result') { clearTimers(); if (G && G.mode === 'online' && mRef) { mRef.off(); mRef.child('on/' + uid).set(false); mRef = null; M = null; } } if (view === 'xq') clearInterval(XT); }
/* ---------- Tryb Egzaminacyjny ---------- */
let XT = null; const X = () => S.exam;
V.exam = () => { const e = X(); const open = e && !e.done; const last = (S.exams || []).slice(-5).reverse(); const best = Math.max(0, ...(S.exams || []).map(x => x.s));
  return `<h1>Tryb Egzaminacyjny</h1><p class="mute">Ćwicz wybrany dział albo rozwiąż pełną symulację egzaminu. Działa bez internetu.</p>
<h2>Ćwiczenia z działu</h2>${catSeg()}
<div class="row" style="margin-top:10px;gap:8px"><select class="txt" id="pcount" aria-label="Liczba pytań">${[10, 20, 40].map(n => `<option value="${n}" ${S.pcount === n ? 'selected' : ''}>${n} pytań</option>`).join('')}</select><select class="txt" id="ptimer" aria-label="Limit czasu">${[[0, 'Bez limitu czasu'], [20, '20 s na pytanie'], [60, '60 s na pytanie']].map(([v, l]) => `<option value="${v}" ${S.ptimer === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
<button class="btn" style="margin-top:10px" data-act="catpractice">Rozpocznij ćwiczenia</button>
<h2>Symulacja Egzaminu</h2><p class="small mute" style="margin-top:-4px">${EXN} pytań, ${EXMIN} minut, próg zaliczenia ${PASS} pkt.</p>
${open ? `<div class="card" style="border:2px solid var(--em);margin-bottom:10px"><div class="b">Masz niedokończoną symulację</div><p class="small mute" style="margin:4px 0 12px">Odpowiedzi: ${e.ans.filter(Boolean).length}/${e.ids.length} · pozostało ${fmt(e.end - Date.now())}</p><button class="btn em" data-act="xresume">Kontynuuj</button></div>` : ''}
<div class="lst">${[['2026', 'Egzamin z 26 września 2026 r.'], ['2025', 'Egzamin z 27 września 2025 r.'], ['2024', 'Egzamin z 28 września 2024 r.'], ['mix', 'Zestaw losowy ze wszystkich lat']].map(([k, l]) => `<button class="li" data-xstart="${k}"><div class="sp"><div class="b">${l}</div><div class="small mute">${k === 'mix' ? '150 pytań w proporcjach działów' : 'Oryginalna kolejność pytań'}</div></div><span class="pts" style="color:var(--em)">Start ›</span></button>`).join('')}</div>
<h2>Historia</h2>${last.length ? `<p class="small mute" style="margin-top:-4px">Najlepszy wynik: ${best}/${EXN}</p><div class="lst">${last.map(x => `<div class="li"><div class="sp"><div class="b">${x.src === 'mix' ? 'Zestaw losowy' : 'Egzamin ' + x.src}</div><div class="small mute">${esc(x.d)} · ${esc(x.t)}</div></div><span class="pts" style="color:${x.s >= PASS ? 'var(--em)' : 'var(--red)'}">${x.s}/${x.n || EXN}</span></div>`).join('')}</div>` : '<div class="li small mute">Brak podejść.</div>'}`; };
function examStart(src) { let qs; const P = playable();
  if (src === 'mix') { const by = {}; P.forEach(q => (by[q.category] = by[q.category] || []).push(q)); qs = []; Object.values(by).forEach(a => qs.push(...shuffle(a).slice(0, Math.round(a.length / P.length * EXN)))); qs = shuffle(qs.concat(shuffle(P.filter(q => !qs.includes(q))).slice(0, Math.max(0, EXN - qs.length)))).slice(0, EXN); }
  else qs = P.filter(q => q.year === +src).sort((a, b) => a.n - b.n);
  S.exam = {src, ids:qs.map(q => q.id), ans:Array(qs.length).fill(''), flag:[], i:0, start:Date.now(), end:Date.now() + EXMIN * 60000, done:false}; save(); go('xq'); xTick(); }
const xq = i => QBY[X().ids[i]];
V.xq = () => { const e = X(), i = e.i, q = xq(i); const left = e.end - Date.now(); const done = e.ans.filter(Boolean).length;
  return `<div class="xbar"><button class="chip" data-act="xmap">${i + 1}/${e.ids.length} ▾</button><div class="sp"></div><span class="small mute">${done} odp.</span><span class="clock ${left < 600000 ? 'low' : ''}" id="clock">${fmt(left)}</span></div>
<div class="card"><div class="row" style="flex-wrap:wrap;gap:6px"><span class="tag">${esc(CATS[q.category])}</span><span class="tag">Egzamin ${q.year}, pyt. ${q.n}</span></div><p class="qtext" id="qt">${i + 1}. ${esc(q.question)}</p>
<div class="opts" role="group" aria-labelledby="qt">${['A', 'B', 'C'].map(k => `<button class="opt ${e.ans[i] === k ? 'pick' : ''}" data-xa="${k}" aria-pressed="${e.ans[i] === k}"><span class="k">${k}</span><span>${esc(q.options[k])}</span></button>`).join('')}</div></div>
<div class="grid2" style="margin-top:12px"><button class="btn ghost" data-act="xprev" ${i === 0 ? 'disabled' : ''}>‹ Poprzednie</button><button class="btn" data-act="xnext">${i + 1 < e.ids.length ? 'Następne ›' : 'Podsumowanie'}</button></div>
<div class="grid2" style="margin-top:10px"><button class="btn ghost" data-act="xflag">${e.flag.includes(i) ? 'Usuń oznaczenie' : 'Oznacz'}</button><button class="btn ghost" data-act="xend" style="color:var(--red)">Zakończ</button></div>
<button class="btn ghost" style="margin-top:10px" data-act="xpause">Przerwij i wróć później</button>`; };
function xTick() { clearInterval(XT); XT = setInterval(() => { const e = X(); if (!e || e.done || view !== 'xq') { clearInterval(XT); return; } const l = e.end - Date.now(); const c = $('#clock'); if (c) { c.textContent = fmt(l); c.classList.toggle('low', l < 600000); } if (l <= 0) { clearInterval(XT); examFinish(true); } }, 1000); }
function modal(html, onClick) { const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`; o.addEventListener('click', ev => { if (ev.target === o || ev.target.closest('[data-close]')) { o.remove(); return; } onClick && onClick(ev, o); }); document.body.appendChild(o); return o; }
function confirmBox(txt, ok, okLabel = 'Zakończ') { modal(`<p class="b" style="margin-top:0">${txt}</p><div class="grid2"><button class="btn ghost" data-close>Wróć</button><button class="btn" data-yes>${okLabel}</button></div>`, (ev, o) => { if (ev.target.closest('[data-yes]')) { o.remove(); ok(); } }); }
function xMap() { const e = X(); modal(`<div class="row"><b>Mapa pytań</b><div class="sp"></div><button class="chip" data-close>Zamknij</button></div><p class="small mute" style="margin:6px 0 0">Granatowe: z odpowiedzią · żółta ramka: oznaczone</p><div class="qgrid">${e.ids.map((_, k) => `<button data-xj="${k}" class="${e.ans[k] ? 'a' : ''} ${e.flag.includes(k) ? 'f' : ''} ${k === e.i ? 'c' : ''}">${k + 1}</button>`).join('')}</div>`, (ev, o) => { const j = ev.target.closest('[data-xj]'); if (j) { e.i = +j.dataset.xj; save(); o.remove(); render(); } }); }
function examFinish(auto) { const e = X(); clearInterval(XT); e.done = true; e.fin = Math.min(Date.now(), e.end); let s = 0; e.ids.forEach((id, k) => { const q = xq(k); const ok = q.correctAnswer === e.ans[k]; if (ok) s++; if (e.ans[k]) track(q, ok); }); e.score = s;
  S.exams = (S.exams || []).concat({src:e.src, s, n:e.ids.length, d:new Date().toLocaleDateString('pl-PL'), t:fmt(e.fin - e.start)}).slice(-30); S.points += s; save(); pushProfile(); if (auto) toast('Czas minął'); go('xres'); }
V.xres = () => { const e = X(); if (!e || !e.done) return V.exam(); const s = e.score, n = e.ids.length, ok = s >= PASS * n / EXN; const rows = e.ids.map((id, k) => ({q:xq(k), p:e.ans[k] || '-', ok:xq(k).correctAnswer === e.ans[k], k:k + 1}));
  const byc = {}; rows.forEach(r => { const c = r.q.category; byc[c] = byc[c] || [0, 0]; byc[c][1]++; if (r.ok) byc[c][0]++; });
  const f = S.xf || 'bad'; const shown = rows.filter(r => f === 'all' || (f === 'bad' ? !r.ok : r.ok));
  return `<div class="card" style="text-align:center;padding:22px 16px"><div class="small mute">${e.src === 'mix' ? 'Zestaw losowy' : 'Egzamin ' + e.src} · czas ${fmt(e.fin - e.start)}</div><div class="big" style="margin-top:8px;color:${ok ? 'var(--em)' : 'var(--red)'}">${s}<span style="font-size:24px" class="mute">/${n}</span></div>
<h1 style="margin-top:6px">${ok ? 'Wynik pozytywny' : 'Wynik negatywny'}</h1><p class="mute">${ok ? 'Próg zaliczenia osiągnięty.' : 'Do progu brakuje ' + (Math.ceil(PASS * n / EXN) - s) + ' pkt.'}</p>
<div class="grid2"><button class="btn" data-go="exam">Nowy egzamin</button><button class="btn ghost" data-act="mistakes">Powtórka błędów</button></div></div>
<h2>Wynik według działów</h2><div class="card" style="display:grid;gap:12px">${Object.entries(byc).map(([c, [a, b]]) => `<div class="cbar"><div class="row"><span class="small">${esc(CATS[c])}</span><div class="sp"></div><b class="small">${a}/${b}</b></div><div class="t"><i style="width:${Math.round(100 * a / b)}%"></i></div></div>`).join('')}</div>
<h2>Omówienie</h2><div class="seg">${[['bad', 'Błędne i bez odpowiedzi'], ['good', 'Poprawne'], ['all', 'Wszystkie']].map(([k, l]) => `<button data-xf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div>
<div class="lst" style="margin-top:10px">${review(shown) || '<div class="li small mute">Brak pytań w tym widoku.</div>'}</div>`; };
/* ---------- zdarzenia ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-act],[data-cat],[data-diff],[data-rtab],[data-th],[data-xstart],[data-xa],[data-xf],.opt'); if (!t || t.closest('.ov')) return;
  if (t.dataset.xa) { const x = X(); x.ans[x.i] = x.ans[x.i] === t.dataset.xa ? '' : t.dataset.xa; save(); document.querySelectorAll('.opt').forEach(b => { const on = x.ans[x.i] === b.dataset.xa; b.classList.toggle('pick', on); b.setAttribute('aria-pressed', on); }); return; }
  if (t.classList.contains('opt')) { if (G.mode === 'online') onlinePick(t.dataset.k); else localPick(t.dataset.k); return; }
  if (t.dataset.go) { go(t.dataset.go); return; }
  if (t.dataset.cat) { S.cat = t.dataset.cat; save(); render(); return; }
  if (t.dataset.diff) { S.diff = t.dataset.diff; save(); render(); return; }
  if (t.dataset.rtab) { S.rtab = t.dataset.rtab; save(); render(); loadLB(); return; }
  if (t.dataset.th) { S.theme = t.dataset.th; save(); applyTheme(); render(); return; }
  if (t.dataset.xf) { S.xf = t.dataset.xf; save(); render(); return; }
  if (t.dataset.xstart) { const k = t.dataset.xstart; const x = X(); if (x && !x.done) confirmBox('Rozpocząć nową symulację? Niedokończona zostanie usunięta.', () => examStart(k), 'Rozpocznij'); else examStart(k); return; }
  const a = t.dataset.act, x = X();
  switch (a) {
    case 'find': findOnline(); break;
    case 'invite': cancelSearch(); invite(); break;
    case 'bot': startBot(); break;
    case 'cancel': cancelSearch(); go('duelmenu'); break;
    case 'share': share(); break;
    case 'copy': copy(); break;
    case 'next': localNext(); break;
    case 'home': go('home'); break;
    case 'google': googleSignIn(); break;
    case 'signout': signOut(); break;
    case 'mistakes': { const ids = Object.keys(S.mist).filter(id => QBY[id] && QBY[id].status !== 'outdated'); if (!ids.length) { toast('Brak błędów do powtórki'); break; } startPractice(shuffle(ids.map(id => QBY[id])).slice(0, 10), 'Powtórka błędów', 0); break; }
    case 'catpractice': startPractice(pickQs(S.pcount, S.cat), S.cat === 'all' ? 'Ćwiczenia: wszystkie działy' : 'Ćwiczenia: ' + CATS[S.cat], S.ptimer); break;
    case 'quit': if (G && G.mode !== 'practice') { confirmBox('Poddać pojedynek? Zostanie zaliczony jako przegrana.', () => { clearTimers(); G.forfeit = true; if (G.mode === 'online' && mRef) { mRef.off(); mRef.child('on/' + uid).onDisconnect().cancel(); mRef.child('on/' + uid).set(false); mRef = null; M = null; } G.res = G.res.filter(Boolean); finish(); }, 'Poddaj'); } else { clearTimers(); if (G && G.res.length) finish(); else go('home'); } break;
    case 'xresume': go('xq'); xTick(); break;
    case 'xnext': if (x.i + 1 < x.ids.length) { x.i++; save(); render(); window.scrollTo(0, 0); } else { const n = x.ans.filter(v => !v).length; confirmBox(n ? `Bez odpowiedzi: ${n} ${plural(n, 'pytanie', 'pytania', 'pytań')}. Zakończyć egzamin?` : 'Zakończyć egzamin i zobaczyć wynik?', () => examFinish()); } break;
    case 'xprev': if (x.i > 0) { x.i--; save(); render(); window.scrollTo(0, 0); } break;
    case 'xflag': x.flag = x.flag.includes(x.i) ? x.flag.filter(v => v !== x.i) : x.flag.concat(x.i); save(); render(); break;
    case 'xmap': xMap(); break;
    case 'xend': { const n = x.ans.filter(v => !v).length; confirmBox(`Zakończyć egzamin teraz?${n ? ' Bez odpowiedzi: ' + n + '.' : ''}`, () => examFinish()); break; }
    case 'xpause': clearInterval(XT); go('exam'); break;
  }
});
document.addEventListener('change', e => { const id = e.target.id; if (id === 'fcity' || id === 'funi') { S[id] = e.target.value; save(); loadLB(); } if (id === 'pcount') { S.pcount = +e.target.value; save(); } if (id === 'ptimer') { S.ptimer = +e.target.value; save(); } });
document.addEventListener('submit', e => { e.preventDefault(); const id = e.target.id;
  if (id === 'onbf') { const v = $('#nm').value.trim(); if (!v) return; S.name = v.slice(0, 24); tickPassa(); save(); pushProfile(); go('home'); if (S.pendingCode) { linkDone = false; checkLink(); } }
  else if (id === 'pf') { const v = $('#pn').value.trim(); if (v) S.name = v.slice(0, 24); S.city = $('#pc').value; S.uni = $('#pu').value; save(); pushProfile(); toast('Zapisano'); render(); }
  else if (id === 'joinf') joinCode($('#jc').value); });
/* przejście do rankingu ładuje dane */
const _V_rank = V.rank; V.rank = () => { setTimeout(loadLB, 0); return _V_rank(); };
/* ---------- start ---------- */
fbInit();
if (isNative) { const App = plug('App'); if (App) { App.addListener('appUrlOpen', ev => handleDeepLink(ev.url)); App.getLaunchUrl && App.getLaunchUrl().then(r => r && r.url && handleDeepLink(r.url)).catch(() => {}); App.addListener('backButton', () => { if (view === 'home') App.exitApp && App.exitApp(); else if (['match', 'xq', 'search', 'wait'].includes(view)) { /* blokada w trakcie gry */ } else go('home'); }); } }
else { const d = new URLSearchParams(location.search).get('d'); if (d && /Android/i.test(navigator.userAgent)) { setTimeout(() => modal(`<h3 style="margin-top:0">Zaproszenie do pojedynku</h3><p class="mute">Masz aplikację Aplikant Polska? Otwórz zaproszenie w aplikacji albo graj w przeglądarce.</p><div style="display:grid;gap:8px"><a class="btn em" style="text-decoration:none" href="intent://duel/${esc(d)}#Intent;scheme=aplikantpolska;package=pl.aplikantpolska.app;end">Otwórz w aplikacji</a><button class="btn ghost" data-close>Graj w przeglądarce</button></div>`), 300); } }
let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY + '-q') || 'null'); } catch (e) {}
fetch('questions.json').then(r => r.json()).then(d => { setQ(cached && cached.length > 100 && (S.qver || 1) > 1 ? cached : d); tickPassa(); if (!S.name) go('onb'); else go('home'); }).catch(() => { if (cached) { setQ(cached); go(S.name ? 'home' : 'onb'); } else $('#app').innerHTML = '<div class="center"><h1>Nie udało się wczytać pytań</h1></div>'; });
})();
