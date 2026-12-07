'use strict';
/* Sala20 – rezerwacja sal (FR1–FR4). Dane w localStorage, użytkownik symulowany. */

const START_H = 8, END_H = 20; // sloty godzinowe 8:00–20:00
const STORAGE_KEY = 'sala20.v1';

const ROOMS = [
  { id: '101', name: 'Sala 101', floor: 1 }, { id: '102', name: 'Sala 102', floor: 1 }, { id: '103', name: 'Sala 103', floor: 1 },
  { id: '201', name: 'Sala 201', floor: 2 }, { id: '202', name: 'Sala 202', floor: 2 }, { id: '203', name: 'Sala 203', floor: 2 }
];
const BASE_USERS = {
  u1: { name: 'Anna Kowalska', type: 'internal', label: 'Klient wewnętrzny', email: 'anna.kowalska@prostybiznes.pl' },
  u2: { name: 'Jan Nowak', type: 'external', label: 'Klient zewnętrzny', email: 'jan.nowak@example.com' }
};
const STATUS_LABEL = { confirmed: 'Potwierdzona', pending: 'Oczekuje na akceptację', cancelled: 'Anulowana' };

/* ---------- pomocnicze: daty ---------- */
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const todayISO = () => toISO(new Date());
const hh = h => `${pad(h)}:00`;
const prettyDate = iso => parseISO(iso).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = iso => parseISO(iso).toLocaleDateString('pl-PL', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
const roomName = id => (ROOMS.find(r => r.id === id) || {}).name || id;

/* ---------- stan i zapis ---------- */
let state = { reservations: [], userId: 'u1', date: todayISO(), extraUsers: {} };
const allUsers = () => Object.assign({}, BASE_USERS, state.extraUsers);

function seed() {
  const t = todayISO(), n = addDays(t, 1);
  const mk = (i, room, date, s, e, owner, title) => ({ id: 's' + i, roomId: room, date, start: s, end: e, userId: owner, title, status: 'confirmed' });
  return [
    mk(1, '101', t, 9, 11, 'x1', 'Spotkanie działu HR'), mk(2, '102', t, 12, 14, 'x2', 'Szkolenie IT'),
    mk(3, '201', t, 10, 12, 'x3', 'Weekly Marketing'), mk(4, '103', t, 14, 17, 'x4', 'Warsztaty'),
    mk(5, '101', n, 8, 10, 'x1', 'Weekly HR'), mk(6, '202', n, 9, 13, 'x5', 'Szkolenie sprzedaży'),
    mk(7, '203', n, 13, 15, 'x6', 'Spotkanie projektowe')
  ];
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const o = JSON.parse(raw); if (Array.isArray(o.reservations)) {
      state.reservations = o.reservations;
      state.extraUsers = o.extraUsers && typeof o.extraUsers === 'object' ? o.extraUsers : {};
      state.userId = allUsers()[o.userId] ? o.userId : 'u1'; return;
    } }
  } catch (e) { /* brak dostępu do storage – tryb w pamięci */ }
  state.reservations = seed();
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ reservations: state.reservations, userId: state.userId, extraUsers: state.extraUsers })); } catch (e) { /* ignoruj */ }
}

/* ---------- logika rezerwacji ---------- */
const active = r => r.status !== 'cancelled';
function reservationAt(roomId, date, hour) {
  return state.reservations.find(r => active(r) && r.roomId === roomId && r.date === date && r.start <= hour && hour < r.end);
}
function findConflict(roomId, date, start, end) {
  return state.reservations.find(r => active(r) && r.roomId === roomId && r.date === date && r.start < end && start < r.end);
}
function isPast(date, hour) {
  const t = todayISO();
  if (date < t) return true;
  return date === t && hour < new Date().getHours();
}
function validate(roomId, date, start, end) {
  if (!roomId) return 'Wybierz salę.';
  if (!date) return 'Wybierz datę rezerwacji.';
  if (date < todayISO()) return 'Nie można rezerwować w przeszłości. Wybierz dzisiejszą lub późniejszą datę.';
  if (!(end > start)) return 'Godzina zakończenia musi być późniejsza niż rozpoczęcia. Popraw godziny.';
  if (isPast(date, start)) return 'Wybrana godzina już minęła. Wybierz późniejszy termin.';
  const c = findConflict(roomId, date, start, end);
  if (c) return `Termin koliduje z istniejącą rezerwacją (${roomName(roomId)}, ${hh(c.start)}–${hh(c.end)}). Wybierz inny termin lub inną salę.`;
  return null;
}
function createReservation(roomId, date, start, end, title) {
  const err = validate(roomId, date, start, end);
  if (err) return { error: err };
  const internal = allUsers()[state.userId].type === 'internal';
  const r = { id: 'r' + Date.now() + Math.floor(Math.random() * 1000), roomId, date, start, end, userId: state.userId, title: title || '', status: internal ? 'confirmed' : 'pending' };
  state.reservations.push(r); save();
  return { ok: r };
}
function cancelReservation(id) {
  const r = state.reservations.find(x => x.id === id);
  if (r) { r.status = 'cancelled'; save(); }
}

/* FR4 – rejestracja konta klienta zewnętrznego */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validateRegistration(name, email) {
  if (name.trim().length < 3) return 'Podaj imię i nazwisko (co najmniej 3 znaki).';
  if (!EMAIL_RE.test(email.trim())) return 'Podaj poprawny adres e-mail, np. jan.kowalski@firma.pl.';
  const used = Object.values(allUsers()).some(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (used) return 'Konto z tym adresem e-mail już istnieje. Użyj innego adresu lub wybierz istniejące konto z listy.';
  return null;
}
function registerUser(name, email) {
  const err = validateRegistration(name, email);
  if (err) return { error: err };
  const id = 'e' + Date.now();
  state.extraUsers[id] = { name: name.trim(), type: 'external', label: 'Klient zewnętrzny', email: email.trim() };
  state.userId = id; save();
  return { ok: id };
}

/* ---------- DOM ---------- */
const $ = id => document.getElementById(id);
let toastTimer;
function toast(msg, isErr) {
  const t = $('toast'); t.textContent = msg; t.className = 'toast' + (isErr ? ' err' : ''); t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
}

/* FR1 – kalendarz dostępności */
function renderCalendar() {
  $('dateInput').value = state.date;
  $('dayTitle').textContent = prettyDate(state.date);
  $('prevDay').disabled = state.date <= todayISO();
  const grid = $('grid'); grid.textContent = '';
  const head = document.createElement('div'); head.className = 'row head'; head.appendChild(document.createElement('span'));
  for (let h = START_H; h < END_H; h++) { const s = document.createElement('span'); s.textContent = h; head.appendChild(s); }
  grid.appendChild(head);
  let freeCount = 0, floor = 0;
  ROOMS.forEach(room => {
    if (room.floor !== floor) { floor = room.floor; const f = document.createElement('div'); f.className = 'floor'; f.textContent = `Piętro ${floor}`; grid.appendChild(f); }
    const row = document.createElement('div'); row.className = 'row';
    const label = document.createElement('div'); label.className = 'room'; label.textContent = room.name; row.appendChild(label);
    for (let h = START_H; h < END_H; h++) {
      const r = reservationAt(room.id, state.date, h);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.textContent = hh(h).replace(':00', '');
      const base = `${room.name}, ${hh(h)}–${hh(h + 1)}`;
      if (r && r.userId === state.userId) { b.classList.add('mine'); b.setAttribute('aria-label', base + ', Twoja rezerwacja'); b.title = 'Twoja rezerwacja'; b.disabled = true; }
      else if (r) { b.classList.add('busy'); b.setAttribute('aria-label', base + ', zajęta'); b.title = 'Zajęta'; b.disabled = true; }
      else if (isPast(state.date, h)) { b.classList.add('past'); b.setAttribute('aria-label', base + ', termin minął'); b.title = 'Termin minął'; b.disabled = true; }
      else { freeCount++; b.setAttribute('aria-label', base + ', wolna – kliknij, aby zarezerwować'); b.title = 'Wolna – kliknij, aby zarezerwować'; b.addEventListener('click', () => openBooking(room.id, state.date, h)); }
      row.appendChild(b);
    }
    grid.appendChild(row);
  });
  $('emptyMsg').hidden = freeCount > 0;
}

/* FR2 – formularz rezerwacji */
function fillSelect(sel, items, selected) {
  sel.textContent = '';
  items.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(selected)) o.selected = true; sel.appendChild(o); });
}
function refreshEndOptions(keep) {
  const s = Number($('fStart').value), list = [];
  for (let h = s + 1; h <= END_H; h++) list.push([h, hh(h)]);
  fillSelect($('fEnd'), list, keep && keep > s ? keep : s + 1);
}
function openBooking(roomId, date, hour) {
  const start = hour == null ? START_H : hour;
  fillSelect($('fRoom'), ROOMS.map(r => [r.id, r.name]), roomId || ROOMS[0].id);
  $('fDate').value = date || state.date; $('fDate').min = todayISO();
  const st = []; for (let h = START_H; h < END_H; h++) st.push([h, hh(h)]);
  fillSelect($('fStart'), st, start); refreshEndOptions(start + 1);
  $('fPurpose').value = ''; $('formError').hidden = true;
  $('bookDialog').showModal();
}
function submitBooking(e) {
  e.preventDefault();
  const res = createReservation($('fRoom').value, $('fDate').value, Number($('fStart').value), Number($('fEnd').value), $('fPurpose').value.trim());
  if (res.error) { const er = $('formError'); er.textContent = res.error; er.hidden = false; return; }
  $('bookDialog').close();
  state.date = res.ok.date;
  toast(res.ok.status === 'confirmed' ? 'Rezerwacja potwierdzona.' : 'Rezerwacja złożona – oczekuje na akceptację operatora.');
  renderAll();
}

/* FR3 – moje rezerwacje i anulowanie */
let pendingCancel = null;
function renderMine() {
  const list = $('mineList'); list.textContent = '';
  const mine = state.reservations.filter(r => r.userId === state.userId)
    .sort((a, b) => (a.date + pad(a.start)).localeCompare(b.date + pad(b.start)));
  $('mineEmpty').hidden = mine.length > 0;
  mine.forEach(r => {
    const li = document.createElement('li'); li.className = 'card' + (r.status === 'cancelled' ? ' cancelled' : '');
    const info = document.createElement('div');
    const what = document.createElement('div'); what.className = 'what'; what.textContent = `${roomName(r.roomId)} · ${hh(r.start)}–${hh(r.end)}`;
    const meta = document.createElement('div'); meta.className = 'meta'; meta.textContent = shortDate(r.date) + (r.title ? ' · ' + r.title : '');
    info.append(what, meta);
    const badge = document.createElement('span'); badge.className = 'badge ' + r.status; badge.textContent = STATUS_LABEL[r.status];
    li.append(info, badge);
    if (r.status !== 'cancelled' && !isPast(r.date, r.end - 1)) {
      const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Anuluj rezerwację';
      b.setAttribute('aria-label', `Anuluj rezerwację: ${roomName(r.roomId)}, ${shortDate(r.date)}, ${hh(r.start)}–${hh(r.end)}`);
      b.addEventListener('click', () => askCancel(r)); li.appendChild(b);
    }
    list.appendChild(li);
  });
}
function askCancel(r) {
  pendingCancel = r.id;
  $('confirmText').textContent = `${roomName(r.roomId)}, ${shortDate(r.date)}, ${hh(r.start)}–${hh(r.end)}. Termin zostanie zwolniony.`;
  $('confirmDialog').showModal();
}

function renderUserSelect() {
  fillSelect($('userSelect'), Object.entries(allUsers()).map(([id, u]) => [id, `${u.name} (${u.label})`]), state.userId);
}
function openRegister() {
  $('regName').value = ''; $('regEmail').value = ''; $('regError').hidden = true;
  $('regDialog').showModal();
}
function submitRegister(e) {
  e.preventDefault();
  const res = registerUser($('regName').value, $('regEmail').value);
  if (res.error) { const er = $('regError'); er.textContent = res.error; er.hidden = false; return; }
  $('regDialog').close();
  renderUserSelect(); renderAll();
  toast('Konto utworzone. Zalogowano jako ' + allUsers()[res.ok].name + '.');
}

/* ---------- widoki i start ---------- */
function showTab(name) {
  const cal = name === 'calendar';
  $('viewCalendar').hidden = !cal; $('viewMine').hidden = cal;
  $('tabCalendar').setAttribute('aria-selected', cal); $('tabMine').setAttribute('aria-selected', !cal);
}
function renderAll() { renderCalendar(); renderMine(); }

function init() {
  load();
  renderUserSelect();
  $('userSelect').addEventListener('change', e => { state.userId = e.target.value; save(); renderAll(); });
  $('regBtn').addEventListener('click', openRegister);
  $('regForm').addEventListener('submit', submitRegister);
  $('cancelReg').addEventListener('click', () => $('regDialog').close());
  $('tabCalendar').addEventListener('click', () => showTab('calendar'));
  $('tabMine').addEventListener('click', () => showTab('mine'));
  $('prevDay').addEventListener('click', () => { state.date = addDays(state.date, -1); renderCalendar(); });
  $('nextDay').addEventListener('click', () => { state.date = addDays(state.date, 1); renderCalendar(); });
  $('todayBtn').addEventListener('click', () => { state.date = todayISO(); renderCalendar(); });
  $('dateInput').addEventListener('change', e => { if (e.target.value) { state.date = e.target.value < todayISO() ? todayISO() : e.target.value; } renderCalendar(); });
  $('newBtn').addEventListener('click', () => openBooking(null, state.date, null));
  $('fStart').addEventListener('change', () => refreshEndOptions(Number($('fEnd').value)));
  $('bookForm').addEventListener('submit', submitBooking);
  $('cancelBook').addEventListener('click', () => $('bookDialog').close());
  $('confirmNo').addEventListener('click', () => { pendingCancel = null; $('confirmDialog').close(); });
  $('confirmYes').addEventListener('click', () => { if (pendingCancel) { cancelReservation(pendingCancel); toast('Rezerwacja anulowana. Termin jest znów wolny.'); } pendingCancel = null; $('confirmDialog').close(); renderAll(); });
  renderAll();
}
document.addEventListener('DOMContentLoaded', init);
