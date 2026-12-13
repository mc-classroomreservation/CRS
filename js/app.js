/* =====================================================================
   Classroom Reservation — main app
   ===================================================================== */
const API_BASE = 'https://classroom-reservation-backend.onrender.com';

/* ===================== STATE ===================== */
let ROOMS = [];
let SERVER_USERS = [];
let RESERVATIONS = [];
let ACTIVITY_LOGS = [];
let FOLLOWS = [];
let SCHEDULES = [];
let PENDING_TEACHERS = [];
let DATA_STATUS = { users:true, reservations:false, schedules:false };

let CURRENT_USER = null;
let VIEW = { screen:'login', tab:null, err:'', notice:null, toast:null, confirm:null };
let ROOM_DIRECTORY_SORT = 'name-asc';
let RESERVATION_PICKER = { roomId:'', month:'', date:'', start:'', end:'' };
let SCAN = { active:false, stream:null, raf:null };
let AUTH_MODE = 'login'; // 'login' | 'register' | 'verify' | 'forgot' | 'reset'
let REG_ROLE = 'student';
let REG_DRAFT = { first:'', mi:'', last:'', name:'', email:'', password:'', confirmPassword:'', subject:'' };
let PENDING_VERIFY_USERNAME = '';
let RESET_EMAIL = '';
let PENDING_PROFILE_IMAGE;
let PENDING_CONFIRMATION = null;
let TOAST_TIMER = null;
let LOGIN_WAIT_TIMER = null;
let POLL_TIMER = null;
let LOADING = {
  active: true,
  title: 'Preparing your workspace',
  detail: 'A focused place for every classroom.'
};

let REMEMBER_ME = false;
try{ REMEMBER_ME = localStorage.getItem('crs-remember-me') === '1'; }catch(e){}
let LAST_USERNAME = '';
try{ LAST_USERNAME = localStorage.getItem('crs-last-username') || ''; }catch(e){}
const REMEMBER_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_KEY = 'crs-workspace-session-v1';
let AUTH_TOKEN = null;

/* ===================== SMALL HELPERS ===================== */
function initials(name){ return (name||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase(); }
function timeAgo(ts){
  if(!ts) return '';
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if(s<60) return 'just now';
  const m = Math.floor(s/60); if(m<60) return m+'m ago';
  const h = Math.floor(m/60); if(h<24) return h+'h ago';
  return Math.floor(h/24)+'d ago';
}
function dateForInput(date = new Date()){
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0,10);
}
function wait(ms){ return new Promise(resolve => window.setTimeout(resolve, ms)); }
function escapeAttr(value=''){
  return String(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function setInlineMessage(id, type, text){
  const area = document.getElementById(id);
  if(area) area.innerHTML = `<div class="msg-banner ${type}" role="status">${text}</div>`;
}
function icon(name){
  const paths = {
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dashboard:'<rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect>',
    building:'<rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/>',
    arrowRight:'<path d="M5 12h14M12 5l7 7-7 7"/>',
    rooms:'<path d="M3 21h18"/><path d="M5 21V6l7-3 7 3v15"/><path d="M9 21v-6h6v6"/><path d="M8 9h.01M16 9h.01"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    printer:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/><path d="M18 12h.01"/>',
    report:'<path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"/><path d="M8 17v-4M12 17V9M16 17v-6"/><path d="M3 21h18"/>',
    scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    follow:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    qr:'<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h2v2h-2zM19 15h2v6h-2M15 19h2v2h-2"/>',
    trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v6M14 11v6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    close:'<path d="M6 6l12 12M18 6 6 18"/>',
    camera:'<path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3"/>',
    info:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/><path d="M12 12v5"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    save:'<path d="M5 3h12l3 3v15H4V4a1 1 0 0 1 1-1Z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    door:'<rect x="5" y="3" width="14" height="18" rx="1"/><circle cx="14" cy="12" r="1" fill="currentColor" stroke="none"/>',
    logout:'<path d="M10 17l5-5-5-5M15 12H3"/><path d="M21 19V5a2 2 0 0 0-2-2h-6"/>',
    eye:'<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff:'<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.86 21.86 0 0 1 5.06-6.06M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.86 21.86 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>'
  };
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] || paths.rooms}</svg>`;
}
function navIcon(tab){
  return icon({ dashboard:'dashboard', rooms:'rooms', users:'users', reservations:'calendar', reports:'report', activity:'report', status:'door', scan:'scan', followers:'follow', search:'follow', follows:'search', info:'info', approvals:'check' }[tab]);
}
function currentUserRecord(){
  return SERVER_USERS.find(user => String(user.id) === String(CURRENT_USER?.id)) || CURRENT_USER;
}
function userAvatar(user, className='avatar'){
  const photo = user?.profile_image;
  return `<div class="${className}${photo ? ' has-photo' : ''}">${photo ? `<img src="${photo}" alt="${escapeAttr(user.name)}">` : initials(user?.name)}</div>`;
}
function profilePhotoContent(user){
  return user?.profile_image ? `<img src="${user.profile_image}" alt="${escapeAttr(user.name)}">` : `<span>${initials(user?.name)}</span>`;
}

/* ===================== TOASTS & CONFIRMATIONS ===================== */
function queueToast(message, tone='success', title='Updated'){
  VIEW.toast = { message, tone, title };
  window.clearTimeout(TOAST_TIMER);
  TOAST_TIMER = window.setTimeout(()=>{
    if(VIEW.toast && VIEW.toast.message === message){
      VIEW.toast = null;
      render();
    }
  }, 3600);
}
function dismissToast(){
  window.clearTimeout(TOAST_TIMER);
  VIEW.toast = null;
  render();
}
function notifyUpdate(message, tone='success', title='Updated'){
  persistWorkspace();
  queueToast(message, tone, title);
  render();
}
function requestConfirmation({title='Please confirm', message, actionLabel='Confirm', tone='danger'}, action){
  PENDING_CONFIRMATION = action;
  VIEW.confirm = { title, message, actionLabel, tone };
  render();
}
function resolveConfirmation(confirmed){
  const action = PENDING_CONFIRMATION;
  PENDING_CONFIRMATION = null;
  VIEW.confirm = null;
  if(confirmed && typeof action === 'function') action();
  else render();
}
function renderToast(){
  const toast = VIEW.toast;
  if(!toast) return '';
  return `<div class="toast ${toast.tone || ''}" id="app-toast" role="status" aria-live="polite"><div><strong>${toast.title}</strong>${toast.message}</div><button type="button" onclick="dismissToast()" aria-label="Dismiss notification">×</button></div>`;
}
function renderConfirmModal(){
  const confirm = VIEW.confirm;
  if(!confirm) return '';
  return `<div class="modal-bg" onclick="if(event.target===this)resolveConfirmation(false)"><div class="modal confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><h3 id="confirm-title">${confirm.title}</h3><p>${confirm.message}</p><div class="confirm-actions"><button class="btn-sm" type="button" onclick="resolveConfirmation(false)">Cancel</button><button class="btn-sm ${confirm.tone==='danger'?'danger':'primary'}" type="button" onclick="resolveConfirmation(true)">${icon(confirm.tone==='danger'?'trash':'check')}${confirm.actionLabel}</button></div></div></div>`;
}

/* ===================== SERVER DATA ===================== */

const SAFE_CHARS = { '&':'＆', '<':'‹', '>':'›', '"':'”', "'":'’', '`':'‘', '\\':'＼' };
function cleanData(data){
  if(typeof data === 'string') return data.replace(/[&<>"'`\\]/g, c => SAFE_CHARS[c]);
  if(Array.isArray(data)) return data.map(cleanData);
  if(data && typeof data === 'object') return Object.fromEntries(Object.entries(data).map(([k,v]) => [k, k === 'token' ? v : cleanData(v)]));
  return data;
}
async function apiFetch(url, options = {}){
  const token = AUTH_TOKEN;
  const headers = { ...(options.headers || {}) };
  if(token) headers['Authorization'] = 'Bearer ' + token;
  const response = await fetch(url, { ...options, headers });
  if(response.status === 401 && token && token === AUTH_TOKEN){
    performLogout();
    VIEW.err = 'Your session has expired. Please sign in again.';
    render();
  }
  const readJson = response.json.bind(response);
  response.json = async () => cleanData(await readJson());
  return response;
}

async function loadRoomsFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/rooms');
    if(!response.ok) throw new Error('Failed to load rooms');
    ROOMS = await response.json();
  }catch(error){
    console.error('Error loading rooms:', error);
  }
}
async function loadReservationsFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/reservations');
    if(!response.ok) throw new Error('Failed to load reservations');
    RESERVATIONS = await response.json();
    DATA_STATUS.reservations = true;
  }catch(error){
    console.error('Error loading reservations:', error);
    DATA_STATUS.reservations = false;
  }
}
async function loadUsersFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/users');
    if(!response.ok) throw new Error('Failed to load users');
    SERVER_USERS = await response.json();
    DATA_STATUS.users = true;
  }catch(error){
    console.error('Error loading users:', error);
    DATA_STATUS.users = false;
  }
}
async function loadActivityLogsFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/activity-logs');
    if(!response.ok) throw new Error('Failed to load activity logs');
    ACTIVITY_LOGS = await response.json();
  }catch(error){
    console.error('Error loading activity logs:', error);
  }
}
async function loadFollowsFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/follows');
    if(!response.ok) throw new Error('Failed to load follows');
    FOLLOWS = await response.json();
  }catch(error){
    console.error('Error loading follows:', error);
  }
}
async function loadSchedulesFromServer(){
  try{
    const response = await apiFetch(API_BASE + '/api/schedules');
    if(!response.ok) throw new Error('Failed to load schedules');
    SCHEDULES = await response.json();
    DATA_STATUS.schedules = true;
  }catch(error){
    console.error('Error loading schedules:', error);
    DATA_STATUS.schedules = false;
  }
}
async function loadPendingTeachersFromServer(){
    if(CURRENT_USER?.role !== 'admin') return;
  try{
    const response = await apiFetch(API_BASE + '/api/users/pending');
    if(!response.ok) throw new Error('Failed to load pending teachers');
    PENDING_TEACHERS = await response.json();
  }catch(error){
    console.error('Error loading pending teachers:', error);
  }
}
async function loadWorkspaceData(){
  await Promise.all([
    loadRoomsFromServer(),
    loadUsersFromServer(),
    loadReservationsFromServer(),
    loadActivityLogsFromServer(),
    loadFollowsFromServer(),
    loadPendingTeachersFromServer(),
    loadSchedulesFromServer()
  ]);
}

/* ===================== SESSION ===================== */
function isReturningUser(){
  try{ return localStorage.getItem('crs-returning') === '1'; }catch(e){ return false; }
}
function markReturningUser(){
  try{ localStorage.setItem('crs-returning', '1'); }catch(e){}
}
function defaultTab(){
  return 'dashboard';
}
function allowedTabs(role){
  return role === 'admin'
    ? ['dashboard','rooms','users','approvals','reports','info']
    : role === 'teacher'
      ? ['dashboard','status','reservations','scan','followers','info']
      : ['dashboard','rooms','search','follows','activity','info'];
}
function persistWorkspace(){
  if(!CURRENT_USER) return;
  markReturningUser();
  const payload = JSON.stringify({
    user: CURRENT_USER,
    token: AUTH_TOKEN,
    tab: VIEW.tab,
    searchQ: VIEW.searchQ || '',
    expiresAt: REMEMBER_ME ? (Date.now() + REMEMBER_DURATION_MS) : null
  });
  if(REMEMBER_ME){
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  }else{
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
}
function getPersistedWorkspace(){
  try{
    const fromLocal = localStorage.getItem(SESSION_KEY);
    const raw = fromLocal || sessionStorage.getItem(SESSION_KEY);
    if(!raw) return null;
    const saved = JSON.parse(raw);
    if(!saved || !saved.user || !saved.user.id || !saved.user.role || !saved.token) return null;
    if(fromLocal && saved.expiresAt && Date.now() > saved.expiresAt){
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return saved;
  }catch(error){
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}
function doLogout(){
  requestConfirmation({
    title:'Log out?',
    message:'You\'ll need to Sign in again to access your workspace.',
    actionLabel:'Log out'
  }, performLogout);
}
function performLogout(){
  stopPolling();
  stopScanner();
  PENDING_PROFILE_IMAGE = undefined;

  CURRENT_USER = null;
  AUTH_TOKEN = null;
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);

  VIEW = { screen:'login', tab:null, err:'', notice:null };
  render();
}
async function restoreWorkspace(){
  const saved = getPersistedWorkspace();

  if(!saved){
    setLoading(false);
    render();
    return;
  }

  CURRENT_USER = saved.user;
  AUTH_TOKEN = saved.token;
  const tab = allowedTabs(CURRENT_USER.role).includes(saved.tab)
    ? saved.tab
    : defaultTab();
  VIEW = {
    screen: CURRENT_USER.role,
    tab,
    err: '',
    notice: null,
    searchQ: saved.searchQ || ''
  };

  setLoading(true, 'Restoring your workspace', 'Loading your live classroom data and saved view.');
  render();
  await loadWorkspaceData();
  setLoading(false);
  if(!CURRENT_USER){ render(); return; }
  persistWorkspace();
  render();
  startPolling();
}

/* ===================== RENDER ROOT ===================== */
function setLoading(active, title, detail){
  LOADING = {
    active,
    title: title || 'Preparing your workspace',
    detail: detail || 'A focused place for every classroom.'
  };
}
function renderLoading(){
  return `
    <div class="loading-screen" role="status" aria-live="polite">
      <div class="loading-card">
        <div class="loader-orbit"><div class="loader-core"></div></div>
        <div class="eyebrow">Classroom reservation</div>
        <h2>${LOADING.title}</h2>
        <p>${LOADING.detail}</p>
        <div class="loading-bars" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
    </div>`;
}
function render(){
  applyTheme();
  const app = document.getElementById('app');
  try{
    if(LOADING.active){ app.innerHTML = renderLoading(); return; }
    if(!CURRENT_USER){ app.innerHTML = renderLogin(); return; }
    app.innerHTML = renderShell();
    afterRenderHooks();
  }catch(e){
    console.error(e);
    app.innerHTML = `<div style="max-width:520px;margin:60px auto;padding:24px;font-family:sans-serif;">
      <h2 style="font-family:serif;">Something went wrong</h2>
      <p style="color:#6B6355;">${(e && e.message) ? e.message : 'Unknown error'}</p>
      <button onclick="location.reload()" style="margin-top:12px;padding:8px 14px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;">Reload</button>
    </div>`;
  }
}
function afterRenderHooks(){
  if(VIEW.qrModalRoomId){ drawQR('qr-canvas-target', VIEW.qrModalRoomId); }
  if(SCAN.active){ setupCameraIfNeeded(); }
  if(VIEW.tab === 'users'){ applyUserFilter(); }
}
document.addEventListener('keydown', event => {
  if(event.key !== 'Escape') return;
  if(VIEW.confirm){ resolveConfirmation(false); return; }
  if(VIEW.qrModalRoomId){ closeQR(); return; }
  if(SCAN.active){ stopScanner(); render(); }
});

/* ===================== LOGIN / REGISTER ===================== */
function renderLogin(){
  const isLogin = AUTH_MODE==='login';
  const isVerify = AUTH_MODE==='verify';
  const isForgot = AUTH_MODE==='forgot';
  const isReset = AUTH_MODE==='reset';
  const titleText = isLogin ? (isReturningUser() ? 'Welcome back' : 'Welcome') : isVerify ? 'Verify your email' : isForgot ? 'Forgot password?' : isReset ? 'Set a new password' : 'Create your account';
  const subText = isLogin ? 'Sign in to continue.' : isVerify ? 'Enter the code we sent you.' : isForgot ? "We'll email you a code to reset it." : isReset ? 'Enter the code and choose a new password.' : 'Join your classroom workspace in a few steps.';
  const showSwitch = !isVerify && !isForgot && !isReset;
  return `
  <div class="login-shell">
    <aside class="brand-panel">
      <div class="brand-line">
        <div class="mark"><img src="logo.png" alt="Classroom Reservation logo" style="width:100%;height:100%;object-fit:contain;"></div>
        <div>
          <div class="brand-name">Classroom Reservation</div>
          <div class="brand-school">MC SPACE MANAGEMENT</div>
        </div>
      </div>
      <div class="brand-copy">
        <div class="eyebrow">Campus operations</div>
        <h1>Every classroom, clear and accounted for.</h1>
        <p>Reserve rooms, check in at the door, and keep the campus schedule simple for everyone.</p>
        <div class="stats-row" aria-label="System features">
          <div class="mini-stat"><strong>Live</strong><span>availability</span></div>
          <div class="mini-stat"><strong>QR</strong><span>check-in</span></div>
          <div class="mini-stat"><strong>Easy</strong><span>reservations</span></div>
        </div>
      </div>
    </aside>
    <main class="login-panel">
      <div class="login-form">
        <div class="mobile-brand">
          <div class="mark"><img src="logo.png" alt="Classroom Reservation logo" style="width:100%;height:100%;object-fit:contain;"></div>
          <div><div class="brand-name">Classroom Reservation</div><div class="brand-school">MC SPACE MANAGEMENT</div></div>
        </div>

        <div class="login-card">
          <div class="plate">
            <div class="plate-title">${titleText}</div>
            <div class="plate-sub">${subText}</div>
          </div>
          ${VIEW.err ? `<div class="err" role="alert">${VIEW.err}</div>` : ''}
          ${VIEW.notice ? `<div class="msg-banner ${VIEW.notice.type}">${VIEW.notice.text}</div>` : ''}
          ${isVerify ? renderVerifyForm() : isForgot ? renderForgotForm() : isReset ? renderResetForm() : isLogin ? renderLoginForm() : renderRegisterForm()}
          ${showSwitch ? `
          <div class="switch-line">
            ${isLogin ? `New here? <a onclick="switchAuth('register')">Sign up</a>`
                      : `Already have an account? <a onclick="switchAuth('login')">Sign in</a>`}
          </div>` : ''}
        </div>
      </div>
    </main>
  </div>`;
}
function renderLoginForm(){
  return `
    <form onsubmit="event.preventDefault();doLogin()">
      <div class="field">
        <label for="li-user">Institutional / Email</label>
        <input id="li-user" value="${escapeAttr(LAST_USERNAME)}" placeholder="e.g. juandelacruz@mabinicolleges.edu.ph" autocomplete="username" inputmode="email" enterkeyhint="next" autocapitalize="none" autocorrect="off" spellcheck="false" required/>
      </div>
      <div class="field">
        <label for="li-pass">Password</label>
        <div class="pw-wrap">
          <input id="li-pass" type="password" placeholder="••••••••" autocomplete="current-password" enterkeyhint="go" required/>
          <button type="button" id="li-pass-toggle" class="pw-toggle" onclick="toggleLoginPasswordVisibility()" aria-label="Show password">${icon('eyeoff')}</button>
        </div>
      </div>
      <div class="login-options">
        <label class="check"><input type="checkbox" id="li-remember" ${REMEMBER_ME ? 'checked' : ''}/><span>Remember me</span></label>
        <button type="button" class="link-btn" onclick="showForgotPassword()">Forgot password?</button>
      </div>
      <div class="server-note" id="login-wait" role="status">Waking up the server. The first sign-in can take up to a minute, so please keep this page open.</div>
      <button class="btn-primary" id="li-submit" type="submit">Sign in to workspace</button>
    </form>
  `;
}
function renderRegisterForm(){
  return `
    <form onsubmit="event.preventDefault();doRegister()">
    <div class="field">
      <label>I am a</label>
      <div class="role-pick">
        <button type="button" class="${REG_ROLE==='student'?'active':''}" onclick="setRegRole('student')">Student</button>
        <button type="button" class="${REG_ROLE==='teacher'?'active':''}" onclick="setRegRole('teacher')">Teacher</button>
      </div>
    </div>
    <div class="field"><label>Name${errMark('name')}</label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div>
          <input id="rg-first" value="${escapeAttr(REG_DRAFT.first)}" placeholder="e.g. Juan" autocomplete="given-name" required/>
        </div>
        <div>
          <input id="rg-last" value="${escapeAttr(REG_DRAFT.last)}" placeholder="e.g. Dela Cruz" autocomplete="family-name" required/>
        </div>
      </div>
    </div>
    <div class="field"><label>${REG_ROLE==='student' ? 'Institutional Email' : 'Email'}${errMark('email')}</label><input id="rg-email" type="email" value="${escapeAttr(REG_DRAFT.email)}" placeholder="${REG_ROLE==='student' ? 'e.g. juandelacruz@mabinicolleges.edu.ph' : 'e.g. juan.delacruz@email.com'}" autocomplete="email" autocapitalize="none" autocorrect="off" required/></div>
    ${REG_ROLE==='teacher' ? `<div class="field"><label>Department${errMark('subject')}</label><input id="rg-subject" value="${escapeAttr(REG_DRAFT.subject)}" placeholder="e.g. College of Nursing" required/></div>` : ''}
        <div class="field"><label>Password${errMark('password')}</label>
      <div class="pw-wrap">
        <input id="rg-pass" type="password" value="${escapeAttr(REG_DRAFT.password)}" placeholder="Create a password" autocomplete="new-password" required/>
        <button type="button" id="rg-pass-toggle" class="pw-toggle" onclick="togglePasswordVisibility('rg-pass','rg-pass-toggle')" aria-label="Show password">${icon('eyeoff')}</button>
      </div>
    </div>
    <div class="field"><label>Confirm Password${errMark('confirmPassword')}</label>
      <div class="pw-wrap">
        <input id="rg-pass-confirm" type="password" value="${escapeAttr(REG_DRAFT.confirmPassword)}" placeholder="Re-enter your password" autocomplete="new-password" required/>
        <button type="button" id="rg-pass-confirm-toggle" class="pw-toggle" onclick="togglePasswordVisibility('rg-pass-confirm','rg-pass-confirm-toggle')" aria-label="Show password">${icon('eyeoff')}</button>
      </div>
    </div>
    <button class="btn-primary" type="submit">${REG_ROLE==='student' ? 'Send verification code' : 'Create account'}</button>
    </form>
  `;
}
function renderVerifyForm(){
  return `
    <form onsubmit="event.preventDefault();doVerifyCode()">
    <p class="hint" style="margin-bottom:14px;">We sent a 6-digit code to <strong>${escapeAttr(PENDING_VERIFY_USERNAME||'')}</strong>. Enter it below to finish creating your account.</p>
    <div class="field"><label>Verification code</label><input id="vf-code" placeholder="123456" inputmode="numeric" maxlength="6" required/></div>
    <div id="verify-message" aria-live="polite"></div>
    <button class="btn-primary" type="submit">Verify and sign in</button>
    </form>
    <div class="switch-line">Didn't get a code? <a onclick="doResendCode()">Resend code</a></div>
    <div class="switch-line"><a onclick="switchAuth('register')">Back to sign up</a></div>
  `;
}
function renderForgotForm(){
  return `
    <form onsubmit="event.preventDefault();doForgotPassword()">
      <p class="hint" style="margin-top:16px;">Enter your account email and we'll send you a 6-digit code.</p>
      <div class="field">
        <label for="fp-email">Email</label>
        <input id="fp-email" type="email" value="${escapeAttr(RESET_EMAIL || LAST_USERNAME)}" placeholder="e.g. juandelacruz@mabinicolleges.edu.ph" autocomplete="username" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" required/>
      </div>
      <div id="auth-message" aria-live="polite" style="margin-top:16px;"></div>
      <button class="btn-primary" id="fp-submit" type="submit">Send reset code</button>
    </form>
    <div class="switch-line"><a onclick="switchAuth('login')">Back to sign in</a></div>
  `;
}
function renderResetForm(){
  return `
    <form onsubmit="event.preventDefault();doResetPassword()">
      <p class="hint" style="margin-top:16px;">We sent a 6-digit code to <strong>${escapeAttr(RESET_EMAIL)}</strong>. Enter it below with your new password.</p>
      <div class="field"><label for="rp-code">Reset code</label><input id="rp-code" placeholder="123456" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required/></div>
      <div class="field"><label for="rp-pass">New password</label><input id="rp-pass" type="password" placeholder="At least 8 characters" autocomplete="new-password" required/></div>
      <div class="field"><label for="rp-confirm">Confirm new password</label><input id="rp-confirm" type="password" placeholder="Re-enter your new password" autocomplete="new-password" required/></div>
      <div id="auth-message" aria-live="polite" style="margin-top:16px;"></div>
      <button class="btn-primary" id="rp-submit" type="submit">Save new password</button>
    </form>
    <div class="switch-line">Didn't get a code? <a onclick="doForgotPassword(true)">Send again</a></div>
    <div class="switch-line"><a onclick="switchAuth('login')">Back to sign in</a></div>
  `;
}

function switchAuth(mode){ AUTH_MODE=mode; VIEW.err=''; VIEW.errField=[]; VIEW.notice=null; render(); }
function showForgotPassword(){
  const input = document.getElementById('li-user');
  if(input) LAST_USERNAME = input.value.trim();
  VIEW.err = '';
  VIEW.notice = null;
  AUTH_MODE = 'forgot';
  render();
}

function togglePasswordVisibility(inputId, buttonId){
  const input = document.getElementById(inputId);
  const btn = document.getElementById(buttonId);
  if(!input || !btn) return;
  const willShow = input.type === 'password';
  input.type = willShow ? 'text' : 'password';
  btn.innerHTML = icon(willShow ? 'eye' : 'eyeoff');
  btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
}

function toggleLoginPasswordVisibility(){
  const input = document.getElementById('li-pass');
  const btn = document.getElementById('li-pass-toggle');
  if(!input || !btn) return;
  const willShow = input.type === 'password';
  input.type = willShow ? 'text' : 'password';
  btn.innerHTML = icon(willShow ? 'eye' : 'eyeoff');
  btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
}
function setLoginBusy(busy){
  window.clearTimeout(LOGIN_WAIT_TIMER);
  const btn = document.getElementById('li-submit');
  const note = document.getElementById('login-wait');
  if(note) note.classList.remove('show');
  if(!btn) return;
  btn.disabled = busy;
  btn.classList.toggle('loading', busy);
  btn.textContent = busy ? 'Signing in…' : 'Sign in to workspace';
  if(busy && note){
    LOGIN_WAIT_TIMER = window.setTimeout(() => note.classList.add('show'), 4000);
  }
}
function setBtnBusy(id, busy, idleText, busyText){
  const btn = document.getElementById(id);
  if(!btn) return;
  btn.disabled = busy;
  btn.classList.toggle('loading', busy);
  btn.textContent = busy ? busyText : idleText;
}

/* ----- register form helpers ----- */
function captureRegDraft(){
  const firstInput = document.getElementById('rg-first');
  const miInput = document.getElementById('rg-mi');
  const lastInput = document.getElementById('rg-last');
  const emailInput = document.getElementById('rg-email');
  const passInput = document.getElementById('rg-pass');
  const passConfirmInput = document.getElementById('rg-pass-confirm');
  const subjectInput = document.getElementById('rg-subject');
  if(firstInput) REG_DRAFT.first = firstInput.value;
  if(miInput) REG_DRAFT.mi = miInput.value;
  if(lastInput) REG_DRAFT.last = lastInput.value;
  if(emailInput) REG_DRAFT.email = emailInput.value;
  if(passInput) REG_DRAFT.password = passInput.value;
  if(passConfirmInput) REG_DRAFT.confirmPassword = passConfirmInput.value;
  if(subjectInput) REG_DRAFT.subject = subjectInput.value;
}
function setRegRole(role){
  captureRegDraft();
  REG_ROLE = role;
  render();
}
function guessErrorField(message){
  const m = (message||'').toLowerCase();
  if(m.includes('do not match')) return ['password','confirmPassword'];
  if(m.includes('password')) return ['password'];
  if(m.includes('email')) return ['email'];
  if(m.includes('subject')) return ['subject'];
  if(m.includes('name')) return ['name'];
  return [];
}
function errMark(key){
  return (VIEW.errField||[]).includes(key) ? ' <span style="color:var(--occupied);">*</span>' : '';
}

/* ----- auth actions ----- */
async function doLogin(){
  const submitBtn = document.getElementById('li-submit');
  if(submitBtn && submitBtn.disabled) return;

  const u = document.getElementById('li-user').value.trim();
  const p = document.getElementById('li-pass').value;
  const remember = document.getElementById('li-remember').checked;

  LAST_USERNAME = u;

  if(!u || !p){
    VIEW.err = 'Please enter your email and password.';
    render();
    return;
  }

  REMEMBER_ME = remember;
  try{
    localStorage.setItem('crs-remember-me', remember ? '1' : '0');
    localStorage.setItem('crs-last-username', u);
  }catch(e){}

  setLoginBusy(true);
  try{
    const response = await apiFetch(API_BASE + '/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: p, remember })
    });
    const data = await response.json();
    setLoginBusy(false);

    if(!response.ok){
      VIEW.err = data.error || 'Incorrect email or password.';
      render();
      return;
    }

    CURRENT_USER = data.user;
    AUTH_TOKEN = data.token;
    setLoading(true, 'Opening your workspace', 'Signing you in.');
    render();
    await Promise.all([loadWorkspaceData(), wait(450)]);

    setLoading(false);
    VIEW = { screen: CURRENT_USER.role, tab: defaultTab(), err: '' };

    persistWorkspace();
    render();
    startPolling();

  }catch(error){
    console.error(error);
    setLoginBusy(false);
    VIEW.err = "Can't reach the server. Check your connection and try again.";
    render();
  }
}

async function doRegister(){
  const first = document.getElementById('rg-first').value.trim();
  const last = document.getElementById('rg-last').value.trim();
  const name = [first, last].filter(Boolean).join(' ');
  const nameMissing = !first || !last;
  const email = document.getElementById('rg-email').value.trim();
  const p = document.getElementById('rg-pass').value;
  const pConfirm = document.getElementById('rg-pass-confirm').value;

  captureRegDraft();

  if(nameMissing || !email || !p || !pConfirm){
    VIEW.err = 'Please fill in every field.';
    VIEW.errField = [nameMissing?'name':null, !email?'email':null, !p?'password':null, !pConfirm?'confirmPassword':null].filter(Boolean);
    render();
    return;
  }

  if(!first || !last){
    VIEW.err = 'Enter your First name and Last name.';
    VIEW.errField = ['name'];
    render();
    return;
  }

  if(p.length < 8){
    VIEW.err = 'Password must be at least 8 characters.';
    VIEW.errField = ['password'];
    render();
    return;
  }

  if(p !== pConfirm){
    VIEW.err = 'Passwords do not match.';
    VIEW.errField = ['password','confirmPassword'];
    render();
    return;
  }

  try{
    if(REG_ROLE === 'student'){
      setLoading(true, 'Verifying your account', 'Sending a verification code to your email.');
      render();

      const response = await apiFetch(API_BASE + '/api/register/student', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: p, confirmPassword: pConfirm })
      });
      const data = await response.json();

      setLoading(false);

      if(!response.ok){
        VIEW.err = data.error || 'Registration failed.';
        VIEW.errField = guessErrorField(VIEW.err);
        render();
        return;
      }

      PENDING_VERIFY_USERNAME = data.username;
      AUTH_MODE = 'verify';
      VIEW.err = '';
      VIEW.errField = [];
      render();
      return;
    }

    const subject = document.getElementById('rg-subject').value.trim();
    if(!subject){
      VIEW.err = 'Please fill in every field.';
      VIEW.errField = ['subject'];
      render();
      return;
    }

    setLoading(true, 'Creating your workspace', 'Setting up your account.');
    render();

    const response = await apiFetch(API_BASE + '/api/register/teacher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password: p, confirmPassword: pConfirm, class_subject: subject })
    });
    const data = await response.json();

    setLoading(false);

    if(!response.ok){
      VIEW.err = data.error || 'Registration failed.';
      VIEW.errField = guessErrorField(VIEW.err);
      render();
      return;
    }

    AUTH_MODE = 'login';
    VIEW.err = '';
    VIEW.errField = [];
    VIEW.notice = { type:'ok', text: data.message };
    render();

  }catch(error){
    console.error('REGISTRATION ERROR:', error);
    setLoading(false);
    VIEW.err = 'Cannot connect to the server.';
    render();
  }
}

async function doVerifyCode(){
  const code = document.getElementById('vf-code').value.trim();
  if(!code){
    VIEW.err = 'Please enter the code.';
    render();
    return;
  }

  try{
    setLoading(true, 'Verifying your account', 'Checking your code.');
    render();

    const response = await apiFetch(API_BASE + '/api/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: PENDING_VERIFY_USERNAME, code })
    });
    const data = await response.json();

    if(!response.ok){
      setLoading(false);
      VIEW.err = data.error || 'Verification failed.';
      render();
      return;
    }

    CURRENT_USER = data.user;
    AUTH_TOKEN = data.token;
    AUTH_MODE = 'login';
    await Promise.all([loadWorkspaceData(), wait(450)]);

    setLoading(false);
    VIEW = { screen: CURRENT_USER.role, tab: defaultTab(), err: '' };

    persistWorkspace();
    render();
    startPolling();

  }catch(error){
    console.error('VERIFY CODE ERROR:', error);
    setLoading(false);
    VIEW.err = 'Cannot connect to the server.';
    render();
  }
}

async function doResendCode(){
  try{
    const response = await apiFetch(API_BASE + '/api/resend-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: PENDING_VERIFY_USERNAME })
    });
    const data = await response.json();
    if(!response.ok){
      setInlineMessage('verify-message', 'err', data.error || 'Failed to resend code.');
      return;
    }
    setInlineMessage('verify-message', 'ok', 'A new code has been sent to your email.');
  }catch(error){
    console.error('RESEND CODE ERROR:', error);
    setInlineMessage('verify-message', 'err', 'Cannot connect to the server.');
  }
}

async function doForgotPassword(resend){
  const input = document.getElementById('fp-email');
  const email = resend ? RESET_EMAIL : (input ? input.value.trim() : '');
  if(!email){
    setInlineMessage('auth-message', 'err', 'Please enter your email.');
    return;
  }
  RESET_EMAIL = email;

  setBtnBusy('fp-submit', true, 'Send reset code', 'Sending…');
  try{
    const response = await apiFetch(API_BASE + '/api/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    if(!response.ok){
      setBtnBusy('fp-submit', false, 'Send reset code', 'Sending…');
      setInlineMessage('auth-message', 'err', data.error || 'Failed to send reset code.');
      return;
    }
    AUTH_MODE = 'reset';
    VIEW.err = '';
    VIEW.notice = { type:'ok', text:'If that email is registered, a reset code is on its way.' };
    render();
  }catch(error){
    console.error('FORGOT PASSWORD ERROR:', error);
    setBtnBusy('fp-submit', false, 'Send reset code', 'Sending…');
    setInlineMessage('auth-message', 'err', "Can't reach the server. Check your connection and try again.");
  }
}

async function doResetPassword(){
  const code = document.getElementById('rp-code').value.trim();
  const pass = document.getElementById('rp-pass').value;
  const confirmPass = document.getElementById('rp-confirm').value;

  if(pass.length < 8){
    setInlineMessage('auth-message', 'err', 'Password must be at least 8 characters.');
    return;
  }
  if(pass !== confirmPass){
    setInlineMessage('auth-message', 'err', 'Passwords do not match.');
    return;
  }

  setBtnBusy('rp-submit', true, 'Save new password', 'Saving…');
  try{
    const response = await apiFetch(API_BASE + '/api/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: RESET_EMAIL, code, newPassword: pass, confirmPassword: confirmPass })
    });
    const data = await response.json();
    if(!response.ok){
      setBtnBusy('rp-submit', false, 'Save new password', 'Saving…');
      setInlineMessage('auth-message', 'err', data.error || 'Failed to reset password.');
      return;
    }
    LAST_USERNAME = RESET_EMAIL;
    RESET_EMAIL = '';
    AUTH_MODE = 'login';
    VIEW.err = '';
    VIEW.notice = { type:'ok', text:'Password updated. You can now sign in.' };
    render();
  }catch(error){
    console.error('RESET PASSWORD ERROR:', error);
    setBtnBusy('rp-submit', false, 'Save new password', 'Saving…');
    setInlineMessage('auth-message', 'err', "Can't reach the server. Check your connection and try again.");
  }
}

/* ===================== SHELL ===================== */
function renderShell(){
  const nav = CURRENT_USER.role==='admin'
    ? [['dashboard','Dashboard'],['rooms','Manage Rooms'],['users','Manage Users'],['approvals','Approvals'],['reports','Reports'],['info','Profile']]
    : CURRENT_USER.role==='teacher'
      ? [['dashboard','Dashboard'],['status','My Room'],['reservations','Reservations'],['scan','Scan QR'],['followers','Followers'],['info','Profile']]
      : [['dashboard','Dashboard'],['rooms','Rooms'],['search','Follow Teachers'],['follows','Track Teachers'],['activity','Teacher Logs'],['info','Profile']];
  const vacantRooms = ROOMS.filter(room => room.status === 'vacant').length;
  return `
    <div class="shell">  
    <aside class="side">
      <div class="side-logo">
        <div class="mark"><img src="logo.png" alt="Classroom Reservation logo" style="width:100%;height:100%;object-fit:contain;"></div>
        <div>
          <div class="brand-name">Classroom Reservation</div>
          <div class="brand-school">MC SPACE MANAGEMENT</div>
        </div>
      </div>

      <nav class="side-nav" aria-label="Main navigation">
        ${nav.map(([key,label])=>`<button class="${VIEW.tab===key?'active':''}" onclick="goTab('${key}')">${navIcon(key)}<span class="tab-full">${label}</span><span class="tab-short">${({dashboard:'HOME',rooms:'ROOMS',users:'USERS',approvals:'APPROVALS',reports:'REPORTS',status:'MY ROOM',reservations:'RESERVE',scan:'SCAN',followers:'FOLLOWERS',search:'FOLLOW',follows:'TRACK',activity:'LOGS'})[key] || label}</span>${navBadgeCount(key) > 0 ? `<span class="side-badge">${navBadgeCount(key)}</span>` : ''}</button>`).join('')}
      </nav>

      <div class="side-foot">
        <div class="theme-row" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 0;">
          <button type="button" onclick="if(document.documentElement.dataset.theme!=='light')toggleTheme()" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 6px;border:1px solid ${document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,.22)' : '#fff'};border-radius:12px;background:${document.documentElement.dataset.theme === 'dark' ? 'none' : 'rgba(255,255,255,.18)'};color:#fff;font-size:13px;font-weight:700;cursor:pointer;">${icon('sun')}Light mode</button>
          <button type="button" onclick="if(document.documentElement.dataset.theme!=='dark')toggleTheme()" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 6px;border:1px solid ${document.documentElement.dataset.theme === 'dark' ? '#fff' : 'rgba(255,255,255,.22)'};border-radius:12px;background:${document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,.18)' : 'none'};color:#fff;font-size:13px;font-weight:700;cursor:pointer;">${icon('moon')}Dark mode</button>
        </div>
        <button type="button" class="side-user" onclick="goTab('info')">
          ${userAvatar(CURRENT_USER, 'avatar')}
          <div class="side-user-name">${CURRENT_USER.name}<span>${CURRENT_USER.role}</span></div>
        </button>
        <button type="button" class="side-logout" onclick="doLogout()" aria-label="Sign out" title="Sign out">${icon('logout')}<span>Sign out</span></button>

        <button type="button" class="mobile-menu-btn" onclick="VIEW.mobileMenu=!VIEW.mobileMenu;render()" aria-label="Menu">☰</button>
        ${VIEW.mobileMenu ? `<div class="mobile-menu">
          <div style="font-size:16px;font-weight:800;line-height:1.2;">${CURRENT_USER.name}</div>
          <div style="margin-top:2px;font-size:12px;text-transform:capitalize;opacity:.65;">${CURRENT_USER.role}</div>
          <div style="height:1px;margin:12px 0;background:rgba(255,255,255,.14);"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" onclick="if(document.documentElement.dataset.theme!=='light')toggleTheme()" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 6px;border:1px solid ${document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,.22)' : '#fff'};border-radius:12px;background:${document.documentElement.dataset.theme === 'dark' ? 'none' : 'rgba(255,255,255,.18)'};color:#fff;font-size:13px;font-weight:700;cursor:pointer;">${icon('sun')}Light mode</button>
            <button type="button" onclick="if(document.documentElement.dataset.theme!=='dark')toggleTheme()" style="display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 6px;border:1px solid ${document.documentElement.dataset.theme === 'dark' ? '#fff' : 'rgba(255,255,255,.22)'};border-radius:12px;background:${document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,.18)' : 'none'};color:#fff;font-size:13px;font-weight:700;cursor:pointer;">${icon('moon')}Dark mode</button>
          </div>
          <button type="button" onclick="VIEW.mobileMenu=false;doLogout()" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:14px;padding:11px;border:1px solid rgba(255,255,255,.22);border-radius:12px;background:none;color:#fff;font-size:14px;font-weight:700;cursor:pointer;">${icon('logout')}Sign out</button>
        </div>` : ''}
      </div>
    </aside>

    <main class="main">${renderMain()}</main>
  </div>
  ${VIEW.qrModalRoomId ? renderQRModal() : ''}
  ${VIEW.personModalId ? renderPersonModal() : ''}
  ${VIEW.scheduleModal ? renderScheduleModal() : ''}
  ${VIEW.timePicker ? renderScheduleTimePicker() : ''}
  ${VIEW.checkinModal ? renderCheckinTimeModal() : ''}
  ${VIEW.confirm ? renderConfirmModal() : ''}
  ${VIEW.toast ? renderToast() : ''}
  `;
}

function renderMain(){
  if(VIEW.tab === 'dashboard'){
    if(CURRENT_USER.role === 'admin') return renderAdminDashboard();
    if(CURRENT_USER.role === 'teacher') return renderTeacherDashboard();
    return renderStudentDashboard();
  }
  if(VIEW.tab === 'info') return renderInformation();
  if(CURRENT_USER.role==='admin') return renderAdmin();
  if(CURRENT_USER.role==='teacher') return renderTeacher();
  return renderStudent();
}

function goTab(tab){
    VIEW.mobileMenu = false;
  stopScanner();
  if(tab !== 'info') PENDING_PROFILE_IMAGE = undefined;
  VIEW.tab = tab;
  VIEW.notice = null;

  if(tab === 'follows' && CURRENT_USER.role === 'student'){
    markSeen('checkins', unseenFollowedCheckins().map(l => l.id));
    markSeen('accepted-follows', unseenAcceptedFollows().map(f => f.id));
  }
  persistWorkspace();
  render();
  window.scrollTo(0, 0);
}

function goToOccupiedRooms(){
  if(CURRENT_USER.role !== 'admin') return;
  goTab('rooms');
  setTimeout(() => {
    document.getElementById('occupied-rooms-section')?.scrollIntoView({ behavior:'smooth', block:'start' });
  }, 60);
}

function goToMyReservations(){
  goTab('reservations');
  setTimeout(() => {
    document.getElementById('my-reservations-section')?.scrollIntoView({ behavior:'smooth', block:'start' });
  }, 60);
}

function goToFixedSchedule(){
  if(CURRENT_USER.role !== 'admin') return;
  goTab('rooms');
  setTimeout(() => {
    document.getElementById('fixed-schedule-section')?.scrollIntoView({ behavior:'smooth', block:'start' });
  }, 60);
}

function goToVacantRooms(){
  const targetTab = CURRENT_USER.role === 'admin' ? 'rooms' : CURRENT_USER.role === 'teacher' ? 'status' : null;
  if(!targetTab) return;
  goTab(targetTab);
  setTimeout(() => {
    document.getElementById('vacant-rooms-section')?.scrollIntoView({ behavior:'smooth', block:'start' });
  }, 60);
}

/* ----- sidebar badges ----- */
function getSeenSet(key){
  try{
    const raw = localStorage.getItem(`crs-seen-${key}-${CURRENT_USER.id}`);
    return new Set(JSON.parse(raw) || []);
  }catch(error){
    return new Set();
  }
}
function markSeen(key, ids){
  if(!ids.length) return;
  try{
    const current = getSeenSet(key);
    ids.forEach(id => current.add(id));
    localStorage.setItem(`crs-seen-${key}-${CURRENT_USER.id}`, JSON.stringify([...current]));
  }catch(error){
    console.warn('Could not save notification state.', error);
  }
}
function pendingFollowRequestCount(){
  return FOLLOWS.filter(f => f.teacher_id === CURRENT_USER.id && f.status === 'pending').length;
}
function unseenFollowedCheckins(){
  const followedTeacherIds = FOLLOWS.filter(f => f.student_id === CURRENT_USER.id && f.status === 'accepted').map(f => f.teacher_id);
  const logs = ACTIVITY_LOGS.filter(l => l.action === 'check-in' && followedTeacherIds.includes(l.teacher_id));
  const seen = getSeenSet('checkins');
  return logs.filter(l => !seen.has(l.id));
}
function unseenAcceptedFollows(){
  const mine = FOLLOWS.filter(f => f.student_id === CURRENT_USER.id && f.status === 'accepted');
  const seen = getSeenSet('accepted-follows');
  return mine.filter(f => !seen.has(f.id));
}
function navBadgeCount(tabKey){
  if(CURRENT_USER.role === 'admin' && tabKey === 'approvals') return PENDING_TEACHERS.length;
  if(CURRENT_USER.role === 'teacher' && tabKey === 'followers') return pendingFollowRequestCount();
  if(CURRENT_USER.role === 'student' && tabKey === 'follows') return unseenFollowedCheckins().length + unseenAcceptedFollows().length;
  return 0;
}

/* ===================== PROFILE ===================== */
function renderInformation(){
  const user = currentUserRecord();
  const roleLabel = user.role === 'admin' ? 'Administrator' : user.role === 'teacher' ? 'Teacher' : 'Student';
  const previewImage = PENDING_PROFILE_IMAGE !== undefined ? PENDING_PROFILE_IMAGE : user.profile_image;
  const photoPreviewContent = previewImage ? `<img src="${previewImage}" alt="${escapeAttr(user.name)}">` : `<span>${initials(user.name)}</span>`;
  const details = user.role === 'student'
    ? `
      <div class="inline-form">
        <div class="field"><label for="profile-student-id">Student ID</label><input id="profile-student-id" value="${escapeAttr(user.student_id || '')}" placeholder="e.g. 202020" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" title="Must be exactly 6 numbers" required></div>
        <div class="field"><label for="profile-course">Course</label><input id="profile-course" value="${escapeAttr(user.course || '')}" placeholder="e.g. BS Computer Science" required></div>
      </div>
      <div class="inline-form">
        <div class="field"><label for="profile-year">Year</label><input id="profile-year" value="${escapeAttr(user.year || '')}" placeholder="e.g. 2nd Year" required></div>
        <div class="field"><label for="profile-block">Block</label><input id="profile-block" value="${escapeAttr(user.block || '')}" placeholder="e.g. A" autocapitalize="characters" required></div>
      </div>`
    : user.role === 'teacher'
      ? `<div class="field"><label for="profile-subject">Department</label><input id="profile-subject" value="${escapeAttr(user.class_subject || '')}" placeholder="e.g. College of Nursing" required></div>`
      : '';

  return `
    <div class="page-head"><h2>Profile</h2><p>Keep your profile details up to date.</p></div>
    <form class="card profile-card" onsubmit="event.preventDefault();saveProfile()">
      <div class="profile-layout">
        <div class="profile-photo-group">
          <div class="profile-photo" id="profile-photo-preview">${photoPreviewContent}</div>
          <label class="photo-picker" for="profile-picture">${icon('image')}Change photo</label>
          <input class="photo-input" id="profile-picture" type="file" accept="image/png,image/jpeg,image/webp" onchange="previewProfilePicture(this)">
          <button class="btn-sm" type="button" onclick="clearProfilePicture()">${icon('close')}Remove photo</button>
        </div>
        <div class="profile-form">
          <div class="eyebrow">${roleLabel} profile</div>
<div class="field"><label>Name</label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
    <div>
      <input id="profile-first" value="${escapeAttr((user.name || '').split(' ').slice(0, -1).join(' ') || user.name || '')}" placeholder="First Name" autocomplete="given-name" required>
    </div>
    <div>
      <input id="profile-last" value="${escapeAttr((user.name || '').split(' ').length > 1 ? (user.name || '').split(' ').slice(-1)[0] : '')}" placeholder="Last Name" autocomplete="family-name" required>
    </div>
  </div>
</div>
          ${details}
          <div id="profile-message" aria-live="polite"></div>
          <button class="btn-primary" type="submit">${icon('save')}Save information</button>
        </div>
      </div>
    </form>
    <div class="card" style="max-width:760px;margin-top:16px;">
      <div class="eyebrow" style="margin-bottom:14px;">Change password</div>
      <form onsubmit="event.preventDefault();changePassword()">
        <div class="field"><label for="pw-current">Current password</label><input id="pw-current" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="pw-new">New password</label><input id="pw-new" type="password" autocomplete="new-password" required></div>
        <div class="field"><label for="pw-confirm">Confirm new password</label><input id="pw-confirm" type="password" autocomplete="new-password" required></div>
        <div id="password-message" aria-live="polite"></div>
        <button class="btn-primary" type="submit" style="width:auto;min-width:160px;">${icon('save')}Change password</button>
      </form>
    </div>`;
}
function previewProfilePicture(input){
  const file = input.files && input.files[0];
  if(!file) return;
  if(!file.type.startsWith('image/')){
    input.value = '';
    setInlineMessage('profile-message', 'err', 'Choose an image file (JPG, PNG, or WebP).');
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => setInlineMessage('profile-message', 'err', 'The selected image could not be opened.');
  reader.onload = event => {
    const image = new Image();
    image.onerror = () => setInlineMessage('profile-message', 'err', 'The selected image could not be processed.');
    image.onload = () => {
      const maxEdge = 512;
      const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      PENDING_PROFILE_IMAGE = canvas.toDataURL('image/jpeg', .82);
      const preview = document.getElementById('profile-photo-preview');
      if(preview) preview.innerHTML = `<img src="${PENDING_PROFILE_IMAGE}" alt="New profile preview">`;
      setInlineMessage('profile-message', 'ok', 'Photo ready. Save your information to keep it.');
    };
    image.src = event.target.result;
  };
  reader.readAsDataURL(file);
}
function clearProfilePicture(){
  PENDING_PROFILE_IMAGE = '';
  const preview = document.getElementById('profile-photo-preview');
  if(preview) preview.innerHTML = `<span>${initials(CURRENT_USER?.name)}</span>`;
  setInlineMessage('profile-message', 'warn', 'The photo will be removed when you save your information.');
}
async function saveProfile(){
  const user = currentUserRecord();
  const firstInput = document.getElementById('profile-first');
  const lastInput = document.getElementById('profile-last');
  const name = [firstInput.value.trim(), lastInput.value.trim()].filter(Boolean).join(' ');
  if(!firstInput.value.trim()){ firstInput.reportValidity(); firstInput.focus(); return; }
  if(!lastInput.value.trim()){ lastInput.reportValidity(); lastInput.focus(); return; }

  let student_id = user.student_id || null;
  let course = user.course || null;
  let year = user.year || null;
  let block = user.block || null;
  let class_subject = user.class_subject || null;

  if(user.role === 'student'){
    const studentIdInput = document.getElementById('profile-student-id');
    const courseInput = document.getElementById('profile-course');
    const yearInput = document.getElementById('profile-year');
    const blockInput = document.getElementById('profile-block');
    if(!studentIdInput.value.trim() || !courseInput.value.trim() || !yearInput.value.trim() || !blockInput.value.trim()){
      const firstMissing = [studentIdInput, courseInput, yearInput, blockInput].find(input => !input.value.trim());
      firstMissing.reportValidity(); firstMissing.focus(); return;
    }
    if(!/^\d{6}$/.test(studentIdInput.value.trim())){
      studentIdInput.setCustomValidity('Student ID must be exactly 6 numbers.');
      studentIdInput.reportValidity();
      studentIdInput.setCustomValidity('');
      studentIdInput.focus();
      return;
    }
    student_id = studentIdInput.value.trim(); course = courseInput.value.trim(); year = yearInput.value.trim(); block = blockInput.value.trim();
  }
  if(user.role === 'teacher'){
    const subjectInput = document.getElementById('profile-subject');
    if(!subjectInput.value.trim()){ subjectInput.reportValidity(); subjectInput.focus(); return; }
    class_subject = subjectInput.value.trim();
  }

  const profile_image = PENDING_PROFILE_IMAGE !== undefined ? PENDING_PROFILE_IMAGE : (user.profile_image || null);

  try{
    const response = await apiFetch(`${API_BASE}/api/users/${user.id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, profile_image, student_id, course, year, block, class_subject })
    });
    const data = await response.json();
    if(!response.ok){
      setInlineMessage('profile-message', 'err', data.error || 'Failed to save profile.');
      return;
    }

    CURRENT_USER = data.user;
    PENDING_PROFILE_IMAGE = undefined;
    await loadUsersFromServer();
    notifyUpdate('Your profile has been saved.', 'success', 'Profile updated');
  }catch(error){
    console.error('SAVE PROFILE ERROR:', error);
    setInlineMessage('profile-message', 'err', 'Cannot connect to the server.');
  }
}
async function changePassword(){
  const user = currentUserRecord();
  const currentInput = document.getElementById('pw-current');
  const newInput = document.getElementById('pw-new');
  const confirmInput = document.getElementById('pw-confirm');

  if(newInput.value !== confirmInput.value){
    setInlineMessage('password-message', 'err', 'New passwords do not match.');
    return;
  }

  try{
    const response = await apiFetch(`${API_BASE}/api/users/${user.id}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: currentInput.value, newPassword: newInput.value })
    });
    const data = await response.json();
    if(!response.ok){
      setInlineMessage('password-message', 'err', data.error || 'Failed to change password.');
      return;
    }
    currentInput.value = ''; newInput.value = ''; confirmInput.value = '';
    setInlineMessage('password-message', 'ok', 'Password changed successfully.');
  }catch(error){
    console.error('CHANGE PASSWORD ERROR:', error);
    setInlineMessage('password-message', 'err', 'Cannot connect to the server.');
  }
}

/* ===================== ADMIN ===================== */
function renderAdmin(){
  if(VIEW.tab==='rooms') return renderAdminRooms();
  if(VIEW.tab==='users') return renderAdminUsers();
  if(VIEW.tab==='approvals') return renderAdminApprovals();
  return renderAdminReports();
}
function renderAdminRooms(){
  const rooms = ROOMS;
  const vacantRooms = rooms.filter(room => room.status === 'vacant').length;
  const occupiedRooms = rooms.filter(room => room.status === 'occupied').length;
  const availableRooms = sortRoomItems(rooms.filter(room => room.status !== 'occupied'));
  const inUseRooms = sortRoomItems(rooms.filter(room => room.status === 'occupied'));

  return `
  <div class="manage-rooms-page">
    <div class="page-head manage-rooms-head">
      <div><span class="eyebrow">ROOM OPERATIONS</span><h2>Manage Rooms</h2><p>Organize classrooms, schedules, and door QR codes.</p></div>
    </div>

    <div class="overview manage-room-overview" aria-label="Room summary">
      <div class="overview-item"><span class="overview-label">All rooms</span><strong class="overview-value">${rooms.length}</strong><span class="overview-detail">registered</span></div>
      <div class="overview-item available"><span class="overview-label">Available</span><strong class="overview-value">${vacantRooms}</strong><span class="overview-detail">ready to use</span></div>
      <div class="overview-item in-use"><span class="overview-label">In use</span><strong class="overview-value">${occupiedRooms}</strong><span class="overview-detail">currently occupied</span></div>
    </div>

    <section class="card manage-room-create" aria-labelledby="manage-room-create-title">
      <div class="manage-room-create-copy"><span class="eyebrow">ROOM SETUP</span><h3 id="manage-room-create-title">Add a room</h3><p>Enter the room details to add it to the schedule and create its QR code.</p></div>
      <form class="inline-form manage-room-form" onsubmit="event.preventDefault();addRoom()">
        <div class="field"><label for="rm-name">Room name</label><input id="rm-name" placeholder="Room 303" required/></div>
        <div class="field"><label for="rm-bldg">Building</label><input id="rm-bldg" placeholder="Main Building"/></div>
        <div class="field"><label for="rm-floor">Floor</label><input id="rm-floor" placeholder="3rd Floor"/></div>
        <button class="btn-sm primary" type="submit">${icon('plus')}Add room</button>
      </form>
    </section>

    ${rooms.length === 0
      ? `<div class="empty manage-room-empty">No rooms yet. Add your first room above.</div>`
      : `
        <section id="fixed-schedule-section" class="manage-schedule-section" aria-label="Fixed room schedule">${renderScheduleGrid(true)}</section>
        <section class="room-directory admin-room-directory" aria-labelledby="admin-room-directory-title">
          <header class="room-directory-head"><div><span class="eyebrow">ROOM DIRECTORY</span><h3 id="admin-room-directory-title">Room status</h3><p>Quick access to room QR codes and current occupancy.</p></div><span class="room-directory-total">${rooms.length} total</span></header>
          <div class="room-directory-toolbar"><label class="room-search-field">${icon('search')}<input type="search" aria-label="Search rooms" placeholder="Room, building, floor or teacher" oninput="filterRoomDirectory(this)"/></label><label class="room-sort-field"><span>Sort</span><select aria-label="Sort rooms" onchange="setRoomDirectorySort(this.value)">${roomDirectorySortOptionsHtml()}</select></label><span class="room-directory-result-count" aria-live="polite">${rooms.length} rooms</span></div>
          <div class="room-directory-no-results" hidden>No rooms match your search. Try a different name or location.</div>
          <div class="room-directory-grid">
            <section id="vacant-rooms-section" class="room-directory-group available-room-group${vacantRooms === 0 ? ' is-empty' : ''}" data-room-directory-group="available">
              <header class="room-directory-group-head"><h4>Available rooms</h4><span data-room-group-count>${vacantRooms}</span></header>
              <div class="room-tile-grid">
                ${availableRooms.length===0 ? `<div class="empty">No vacant rooms right now.</div>` : availableRooms.map(r => { const scheduled = isRoomFixedScheduledNow(r.id); return `
                  <article class="room-item room-tile" data-room-name="${escapeAttr(r.name)}" data-room-building="${escapeAttr(r.building||'')}" data-room-floor="${escapeAttr(r.floor||'')}" data-room-search="${escapeAttr(roomAvailabilitySearchText(r))}">
                    <div class="room-tile-head"><div class="room-item-summary"><div class="rname">${escapeAttr(r.name)}</div><div class="rloc">${[r.building,r.floor].filter(Boolean).map(escapeAttr).join(' · ')}</div></div><span class="badge ${scheduled ? 'scheduled' : 'vacant'}">${scheduled ? 'Scheduled now' : 'Vacant'}</span></div>
                    <div class="room-item-actions"><button class="btn-sm" aria-label="View QR for ${escapeAttr(r.name)}" onclick="openQR('${r.id}')">${icon('qr')}QR code</button><button class="btn-sm danger room-delete-action" aria-label="Delete ${escapeAttr(r.name)}" title="Delete room" onclick="deleteRoom('${r.id}')">${icon('trash')}</button></div>
                  </article>
                `; }).join('')}
              </div>
            </section>
            <section id="occupied-rooms-section" class="room-directory-group occupied-room-group${occupiedRooms === 0 ? ' is-empty' : ''}" data-room-directory-group="occupied">
              <header class="room-directory-group-head"><h4>Occupied rooms</h4><span data-room-group-count>${occupiedRooms}</span></header>
              <div class="room-tile-grid">
                ${inUseRooms.length===0 ? `<div class="empty">No occupied rooms right now.</div>` : inUseRooms.map(r => `
                  <article class="room-item room-tile" data-room-name="${escapeAttr(r.name)}" data-room-building="${escapeAttr(r.building||'')}" data-room-floor="${escapeAttr(r.floor||'')}" data-room-search="${escapeAttr(roomAvailabilitySearchText(r))}">
                    <div class="room-tile-head"><div class="room-item-summary"><div class="rname">${escapeAttr(r.name)}</div><div class="rloc">${[r.building,r.floor].filter(Boolean).map(escapeAttr).join(' · ')}</div><div class="room-item-occupant">In use by <strong>${escapeAttr(SERVER_USERS.find(u => String(u.id) === String(r.teacher_id))?.name || 'Unknown teacher')}</strong></div></div><span class="badge occupied">Occupied</span></div>
                    <div class="room-item-actions"><button class="btn-sm" aria-label="View QR for ${escapeAttr(r.name)}" onclick="openQR('${r.id}')">${icon('qr')}QR code</button><button class="btn-sm danger room-delete-action" aria-label="Delete ${escapeAttr(r.name)}" title="Delete room" onclick="deleteRoom('${r.id}')">${icon('trash')}</button></div>
                  </article>
                `).join('')}
              </div>
            </section>
          </div>
        </section>
      `}
  </div>
  `;
}
function sortRoomItems(items){
  const getValue = (item, field) => item?.dataset
    ? item.dataset[`room${field[0].toUpperCase()}${field.slice(1)}`] || ''
    : item?.[field] || '';
  const compare = (a,b) => String(a || '').localeCompare(String(b || ''),undefined,{numeric:true,sensitivity:'base'});
  return [...items].sort((a,b) => {
    if(ROOM_DIRECTORY_SORT === 'name-desc') return compare(getValue(b,'name'),getValue(a,'name'));
    if(ROOM_DIRECTORY_SORT === 'building') return compare(getValue(a,'building'),getValue(b,'building')) || compare(getValue(a,'floor'),getValue(b,'floor')) || compare(getValue(a,'name'),getValue(b,'name'));
    if(ROOM_DIRECTORY_SORT === 'floor') return compare(getValue(a,'floor'),getValue(b,'floor')) || compare(getValue(a,'building'),getValue(b,'building')) || compare(getValue(a,'name'),getValue(b,'name'));
    return compare(getValue(a,'name'),getValue(b,'name'));
  });
}
function roomDirectorySortOptionsHtml(){
  return [['name-asc','Room name (A–Z)'],['name-desc','Room name (Z–A)'],['building','Building'],['floor','Floor']]
    .map(([value,label]) => `<option value="${value}" ${ROOM_DIRECTORY_SORT===value?'selected':''}>${label}</option>`).join('');
}
function setRoomDirectorySort(value){
  const allowed = ['name-asc','name-desc','building','floor'];
  ROOM_DIRECTORY_SORT = allowed.includes(value) ? value : 'name-asc';
  document.querySelectorAll('.room-directory .room-tile-grid').forEach(grid => {
    sortRoomItems([...grid.querySelectorAll(':scope > .room-tile')]).forEach(tile => grid.appendChild(tile));
  });
}
function roomAvailabilitySearchText(room){
  const assignedTeachers = SCHEDULES
    .filter(schedule => String(schedule.room_id) === String(room.id))
    .map(schedule => SERVER_USERS.find(user => String(user.id) === String(schedule.teacher_id))?.name);
  const currentTeacher = SERVER_USERS.find(user => String(user.id) === String(room.teacher_id))?.name;
  return [room.name,room.building,room.floor,room.status === 'occupied' ? 'occupied in use' : 'available vacant',currentTeacher,...assignedTeachers].filter(Boolean).join(' ');
}
function filterRoomDirectory(input){
  const directory = input.closest('.room-directory');
  if(!directory) return;
  const query = input.value.trim().toLocaleLowerCase();
  const groups = [...directory.querySelectorAll('[data-room-directory-group]')];
  let total = 0;
  let matches = 0;

  groups.forEach(group => {
    const rooms = [...group.querySelectorAll('[data-room-search]')];
    total += rooms.length;
    let groupMatches = 0;
    rooms.forEach(room => {
      const isMatch = !query || (room.dataset.roomSearch || '').toLocaleLowerCase().includes(query);
      room.hidden = !isMatch;
      if(isMatch) groupMatches++;
    });
    matches += groupMatches;
    const groupCount = group.querySelector('[data-room-group-count]');
    if(groupCount) groupCount.textContent = String(query ? groupMatches : rooms.length);
    group.hidden = query ? groupMatches === 0 : false;
  });

  const resultCount = directory.querySelector('.room-directory-result-count');
  if(resultCount) resultCount.textContent = query ? `${matches} of ${total} rooms` : `${total} rooms`;
  const noResults = directory.querySelector('.room-directory-no-results');
  if(noResults) noResults.hidden = !query || matches > 0;
}
async function addRoom(){
  const nameInput = document.getElementById('rm-name');
  const name = nameInput.value.trim();
  const bldg = document.getElementById('rm-bldg').value.trim();
  const floor = document.getElementById('rm-floor').value.trim();

  if(!name){
    nameInput.reportValidity();
    nameInput.focus();
    return;
  }

  const roomCode = 'R' + Date.now();

  try{
    const response = await apiFetch(API_BASE + '/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room_code: roomCode, name, building: bldg || null, floor: floor || null })
    });
    const data = await response.json();
    if(!response.ok){
      queueToast(data.error || 'Failed to add room.', 'error', 'Unable to add room');
      render();
      return;
    }
    await loadRoomsFromServer();
    notifyUpdate('The room is ready for a QR code.', 'success', 'Room added');
  }catch(error){
    console.error('ADD ROOM ERROR:', error);
    queueToast('Cannot connect to the server.', 'error', 'Unable to add room');
    render();
  }
}
function deleteRoom(id){
  const room = ROOMS.find(item => String(item.id) === String(id));
  if(!room) return;
  requestConfirmation({
    title:'Delete this room?',
    message:`${room.name} and its reservations will be removed.`,
    actionLabel:'Delete room'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/rooms/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to delete room.', 'error', 'Unable to delete room');
        render();
        return;
      }
      await loadRoomsFromServer();
      notifyUpdate('The room was removed.', 'success', 'Room deleted');
    }catch(error){
      console.error('DELETE ROOM ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to delete room');
      render();
    }
  });
}

/* ----- QR modal ----- */
function openQR(roomId){ VIEW.qrModalRoomId = roomId; render(); }
function closeQR(){ VIEW.qrModalRoomId = null; render(); }
const QR_PRINT_FORMATS = {
  a4:{ page:'210mm 297mm', width:8.27, height:11.69, qr:4.4 },
  a5:{ page:'148mm 210mm', width:5.83, height:8.27, qr:3.1 },
  shortBond:{ page:'8.5in 11in', width:8.5, height:11, qr:4.5 },
  longBond:{ page:'8.5in 13in', width:8.5, height:13, qr:4.6 },
  legal:{ page:'8.5in 14in', width:8.5, height:14, qr:4.6 },
  a3:{ page:'297mm 420mm', width:11.69, height:16.54, qr:5.3 }
};
function applyQRPrintFormat(){
  const selectedSize = document.getElementById('qr-paper-size')?.value || 'shortBond';
  const format = QR_PRINT_FORMATS[selectedSize] || QR_PRINT_FORMATS.shortBond;
  const margin = 0.25;
  const printableWidth = format.width - margin * 2;
  const printableHeight = format.height - margin * 2;
  const qrSize = Math.floor(Math.min(format.qr, printableWidth - 0.25, printableHeight - 0.7) * 100) / 100;
  const qrTop = Math.floor((printableHeight - qrSize) * 50) / 100;
  const titleTop = Math.floor(printableHeight * 10) / 100;
  let printStyle = document.getElementById('qr-page-format-style');
  if(!printStyle){
    printStyle = document.createElement('style');
    printStyle.id = 'qr-page-format-style';
    document.head.appendChild(printStyle);
  }
  printStyle.textContent = `@media print{
    @page{size:${format.page};margin:${margin}in;}
    #qr-print-area{position:relative!important;width:${printableWidth}in!important;height:${printableHeight}in!important;max-width:none!important;min-height:0!important;}
    #qr-print-area #qr-print-content{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;}
    #qr-print-area .qr-room-name{position:absolute!important;top:${titleTop}in!important;left:50%!important;transform:translateX(-50%)!important;width:${qrSize}in!important;max-width:${qrSize}in!important;margin:0!important;font-size:22pt!important;line-height:1.15!important;}
    #qr-print-area #qrbox{position:absolute!important;top:${qrTop}in!important;left:50%!important;transform:translateX(-50%)!important;margin:0!important;width:${qrSize}in!important;height:${qrSize}in!important;}
    #qr-print-area #qr-canvas-target,#qr-print-area #qr-canvas-target img{width:${qrSize}in!important;height:${qrSize}in!important;}
  }`;
}
function printRoomQR(){
  if(!VIEW.qrModalRoomId) return;
  const target = document.getElementById('qr-canvas-target');
  if(!target || !target.querySelector('canvas,img')){
    queueToast('The QR code is still loading. Try again in a moment.', 'warning', 'QR not ready');
    return;
  }
  applyQRPrintFormat();
  window.print();
}
function renderQRModal(){
  const room = ROOMS.find(r => String(r.id) === String(VIEW.qrModalRoomId));
  if(!room) return '';
  return `
  <div class="modal-bg" onclick="if(event.target===this)closeQR()">
    <div class="modal qr-modal">
      <div class="qr-print-brand">CLASSROOM RESERVATION <span>MC SPACE MANAGEMENT</span></div>
      <div id="qr-print-area" class="qr-print-area">
        <div id="qr-print-content" class="qr-print-content">
          <h3 class="qr-room-name">${escapeAttr(room.name)}</h3>
          <div id="qrbox"><div id="qr-canvas-target"></div></div>
        </div>
      </div>
      <div class="rid">CODE: CRS-ROOM-${escapeAttr(room.room_code)}</div>
      <p class="qr-print-note">Post this code on the classroom door. Teachers scan it to check in and out.</p>
      <label class="qr-paper-size">
        <span>Paper size</span>
        <select id="qr-paper-size" aria-label="Print paper size" onchange="applyQRPrintFormat()">
          <option value="shortBond" selected>Letter / Short bond · 8.5 × 11 in</option>
          <option value="longBond">Long bond · 8.5 × 13 in</option>
          <option value="a4">A4 · 210 × 297 mm</option>
          <option value="a5">A5 · 148 × 210 mm</option>
          <option value="legal">Legal · 8.5 × 14 in</option>
          <option value="a3">A3 · 297 × 420 mm</option>
        </select>
        <small>QR size adapts to the paper; the room name stays paired above it.</small>
      </label>
      <div class="qr-modal-actions">
        <button class="btn-sm" type="button" onclick="closeQR()">Close</button>
        <button class="btn-sm primary" type="button" onclick="printRoomQR()">${icon('printer')}Print QR</button>
      </div>
    </div>
  </div>`;
}
function drawQR(targetId, roomId){
  const el = document.getElementById(targetId);
  if(!el || typeof QRCode==='undefined') return;

  const room = ROOMS.find(r => String(r.id) === String(roomId));
  if(!room) return;

  el.innerHTML = '';

  new QRCode(el, {
    text: 'CRS-ROOM-' + room.room_code,
    width: 1200,
    height: 1200,
    colorDark: '#22201B',
    colorLight: '#ffffff'
  });
}

/* ----- person info modal ----- */
function openPersonModal(userId){ VIEW.personModalId = userId; render(); }
function closePersonModal(){ VIEW.personModalId = null; render(); }
function renderPersonModal(){
  const person = SERVER_USERS.find(u => String(u.id) === String(VIEW.personModalId));
  if(!person) return '';
  const details = [];
  if(person.username) details.push(['Email', person.username]);
  if(person.role === 'teacher' && person.class_subject) details.push(['Department', person.class_subject]);
  if(person.role === 'student'){
    if(person.student_id) details.push(['Student ID', person.student_id]);
    if(person.course) details.push(['Course', person.course]);
    if(person.year) details.push(['Year', person.year]);
    if(person.block) details.push(['Block', person.block]);
  }
  return `
  <div class="modal-bg" onclick="if(event.target===this)closePersonModal()">
    <div class="modal">
      <div class="profile-photo" style="margin:0 auto;">${profilePhotoContent(person)}</div>
      <h3 style="margin-top:14px;">${person.name}</h3>
      <p class="hint" style="text-transform:capitalize;margin-bottom:14px;">${person.role}</p>
      ${details.length === 0
        ? `<p class="hint" style="margin-bottom:16px;">No additional information provided yet.</p>`
        : `<div style="text-align:left;margin-bottom:16px;">${details.map(([label,value])=>`
            <div style="padding:8px 0;border-bottom:1px solid var(--border);">
              <div class="hint" style="font-size:11px;text-transform:uppercase;">${label}</div>
              <div style="font-size:13.5px;margin-top:2px;">${value}</div>
            </div>
          `).join('')}</div>`
      }
      <button class="btn-sm primary" onclick="closePersonModal()" style="width:100%;">Close</button>
    </div>
  </div>`;
}

/* ----- users, approvals, reports ----- */
function renderAdminUsers(){
  const byName = (a, b) => String(a.name).localeCompare(String(b.name));
  const groups = [
    { title:'Admins', list: SERVER_USERS.filter(u => u.role === 'admin').sort(byName) },
    { title:'Teachers', list: SERVER_USERS.filter(u => u.role === 'teacher').sort(byName) },
    { title:'Students', list: SERVER_USERS.filter(u => u.role === 'student').sort(byName) }
  ];

  const userRow = u => `
    <tr data-user-search="${escapeAttr((u.name + ' ' + u.username).toLowerCase())}">
      <td data-label="Name">
        <div class="person-row" style="cursor:pointer;" onclick="openPersonModal(${u.id})">
          ${userAvatar(u)}
          <div class="person-name">${u.name}</div>
        </div>
      </td>
      <td data-label="Username">${u.username}</td>
      <td data-label="Role" style="text-transform:capitalize;">${u.role}</td>
      <td data-label="Action">
        <div class="action-row" style="justify-content:flex-end;">
          ${u.username!==CURRENT_USER.username
            ? `<button class="btn-sm" onclick="openPersonModal(${u.id})">${icon('info')}View info</button><button class="btn-sm danger" onclick="deleteUser('${u.username}')">${icon('trash')}Remove</button>`
            : `<span class="hint">You</span>`
          }
        </div>
      </td>
    </tr>`;

  return `
  <div class="page-head"><h2>Manage Users</h2><p>Everyone registered in the system.</p></div>
  <div class="user-toolbar" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
    <label class="room-search-field" style="flex:1;min-width:240px;">${icon('search')}<input type="search" aria-label="Search users" placeholder="Search by name or email" value="${escapeAttr(VIEW.userQuery || '')}" oninput="filterUsers(this)"/></label>
    <div class="user-filter" style="display:flex;gap:8px;">
      <button type="button" class="btn-sm" data-role="all" onclick="setUserFilter('all')">All</button>
      <button type="button" class="btn-sm" data-role="teacher" onclick="setUserFilter('teacher')">Teachers</button>
      <button type="button" class="btn-sm" data-role="student" onclick="setUserFilter('student')">Students</button>
    </div>
  </div>
  ${groups.filter(g => g.list.length > 0).map(g => `
    <div data-user-group="${g.title.slice(0, -1).toLowerCase()}">
      <div class="page-head" style="margin-top:22px;"><h3 style="font-size:16px;">${g.title} <span class="hint" data-user-count>(${g.list.length})</span></h3></div>
      <div class="card table-card">
        <table class="responsive-table user-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
          <tbody>${g.list.map(userRow).join('')}</tbody>
        </table>
      </div>
    </div>`).join('')}
  <div id="user-empty" class="empty" style="display:none;margin-top:22px;">No users match your search.</div>`;
}

function setUserFilter(role){ VIEW.userFilter = role; applyUserFilter(); }
function filterUsers(input){ VIEW.userQuery = input.value; applyUserFilter(); }
function applyUserFilter(){
  const q = (VIEW.userQuery || '').trim().toLowerCase();
  const role = VIEW.userFilter || 'all';
  document.querySelectorAll('.user-filter button').forEach(b => b.classList.toggle('active', b.dataset.role === role));
  let any = false;
  document.querySelectorAll('[data-user-group]').forEach(g => {
    const roleOk = role === 'all' || g.dataset.userGroup === role;
    let visible = 0;
    g.querySelectorAll('tbody tr').forEach(tr => {
      const show = roleOk && (!q || tr.dataset.userSearch.includes(q));
      tr.style.display = show ? '' : 'none';
      if(show) visible++;
    });
    g.style.display = visible ? '' : 'none';
    const c = g.querySelector('[data-user-count]');
    if(c) c.textContent = `(${visible})`;
    if(visible) any = true;
  });
  const empty = document.getElementById('user-empty');
  if(empty) empty.style.display = any ? 'none' : '';
}

function deleteUser(username){
  const user = SERVER_USERS.find(u => u.username === username);
  if(!user) return;
  requestConfirmation({
    title:'Remove this user?',
    message:`${user.name} will be permanently removed, along with their reservations, follows, and activity history.`,
    actionLabel:'Remove user'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/users/${user.id}`, { method: 'DELETE' });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to delete user.', 'error', 'Unable to remove user');
        render();
        return;
      }
      await loadUsersFromServer();
      await loadRoomsFromServer();
      await loadReservationsFromServer();
      await loadFollowsFromServer();
      await loadActivityLogsFromServer();
      notifyUpdate('The user and their related records were removed.', 'success', 'User removed');
    }catch(error){
      console.error('DELETE USER ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to remove user');
      render();
    }
  });
}
function renderAdminApprovals(){
  return `
    <div class="page-head"><h2>Approvals</h2><p>Review teacher sign-up requests.</p></div>
    <div class="card teacher-directory">
      ${PENDING_TEACHERS.length === 0 ? `<div class="empty">No pending teacher sign in requests.</div>` : PENDING_TEACHERS.map(t => `
        <div class="teacher-list-item">
          <div class="person-row">${userAvatar(t)}<div><div class="person-name">${t.name}</div><div class="person-sub">@${t.username} · wants to join as a teacher</div></div></div>
          <div class="action-row">
            <button class="btn-sm primary" onclick="approveTeacher(${t.id}, '${t.name}')">${icon('check')}Approve</button>
            <button class="btn-sm danger" onclick="rejectTeacherSignup(${t.id}, '${t.name}')">${icon('close')}Reject</button>
          </div>
        </div>
      `).join('')}
    </div>`;
}
async function approveTeacher(teacherId, teacherName){
  requestConfirmation({
    title:'Approve this teacher?',
    message:`${teacherName} will be able to sign in once approved.`,
    actionLabel:'Approve',
    tone:'primary'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/users/${teacherId}/approve`, { method: 'PUT' });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to approve teacher.', 'error', 'Unable to approve');
        render();
        return;
      }
      await loadPendingTeachersFromServer();
      await loadUsersFromServer();
      notifyUpdate(`${teacherName} can now sign in.`, 'success', 'Teacher approved');
    }catch(error){
      console.error('APPROVE TEACHER ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to approve');
      render();
    }
  });
}
async function rejectTeacherSignup(teacherId, teacherName){
  requestConfirmation({
    title:'Reject this teacher?',
    message:`${teacherName} will not be able to sign in.`,
    actionLabel:'Reject'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/users/${teacherId}/reject`, { method: 'PUT' });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to reject teacher.', 'error', 'Unable to reject');
        render();
        return;
      }
      await loadPendingTeachersFromServer();
      notifyUpdate(`${teacherName}'s request was rejected.`, 'success', 'Teacher rejected');
    }catch(error){
      console.error('REJECT TEACHER ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to reject');
      render();
    }
  });
}
function renderAdminReports(){
  const logs = ACTIVITY_LOGS;
  return `
  <div class="page-head"><h2>Reports</h2><p>Check-in and check-out history across all rooms.</p></div>
  <div class="card table-card">
    ${logs.length===0 ? `<div class="empty">No activity yet. Once teachers start scanning room codes, it'll show up here.</div>` : `
    <table class="responsive-table report-table">
      <thead><tr><th>When</th><th>Teacher</th><th>Room</th><th>Action</th></tr></thead>
      <tbody>
        ${logs.map(l=>`
          <tr>
            <td data-label="When">${new Date(l.timestamp).toLocaleString()}</td>
            <td data-label="Teacher">${l.teacher_name}</td>
            <td data-label="Room">${l.room_name}</td>
            <td data-label="Action"><span class="badge ${l.action==='check-in'?'occupied':'vacant'}">${l.action==='check-in'?'Checked in':'Checked out'}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>`}
  </div>`;
}

/* ===================== SCHEDULE (Manila time) ===================== */
const DAY_NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

function manilaNow(){
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone:'Asia/Manila', year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
  }).formatToParts(new Date());
  const get = t => parts.find(p => p.type === t).value;
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  const time = `${get('hour')}:${get('minute')}:${get('second')}`;
  return { date, time, full:`${date} ${time}` };
}
function weekDates(){
  const now = manilaNow();
  const base = new Date(now.date + 'T00:00:00Z');
  const jsDay = base.getUTCDay();
  const iso = jsDay === 0 ? 7 : jsDay;
  base.setUTCDate(base.getUTCDate() - (iso - 1));
  return Array.from({length:7}, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + i);
    return d.toISOString().slice(0,10);
  });
}
function isRoomFixedScheduledNow(roomId){
  const now = manilaNow();
  const jsDay = new Date(now.date + 'T00:00:00Z').getUTCDay();
  const day = jsDay === 0 ? 7 : jsDay;
  return SCHEDULES.some(s => s.room_id === roomId && s.day_of_week === day && s.start_time <= now.time && s.end_time > now.time);
}
function roomLive(room){
  const now = manilaNow();
  if(room.status === 'occupied'){
    const teacher = SERVER_USERS.find(u => String(u.id) === String(room.teacher_id));
    const session = RESERVATIONS.find(r => r.room_id === room.id && r.status === 'approved' && String(r.teacher_id) === String(room.teacher_id) && r.start_time <= now.full && r.end_time > now.full);
    return { state:'occupied', teacher, session };
  }
  if(isRoomFixedScheduledNow(room.id)) return { state:'scheduled' };
  return { state:'vacant' };
}
function formatTime12(t){
  if(!t) return '';
  const [h,m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2,'0')} ${period}`;
}
function scheduleTimeRange(start, end){
  return `<span class="sched-time-start">${formatTime12(start)}</span><span class="sched-time-dash" aria-hidden="true">–</span><span class="sched-time-end">${formatTime12(end)}</span>`;
}
function scheduleLegendHtml(extraClass=''){
  return `<div class="schedule-legend${extraClass ? ` ${extraClass}` : ''}" role="group" aria-label="Schedule status legend"><span class="badge fixed">Fixed class</span><span class="badge schedule-reserved">Reserved</span><span class="badge schedule-occupied">Occupied</span></div>`;
}

function renderTeacherFixedSchedule(){
  const teacherId = String(CURRENT_USER.id);
  const teacherSchedules = SCHEDULES
    .filter(schedule => String(schedule.teacher_id) === teacherId)
    .sort((a,b) => Number(a.day_of_week) - Number(b.day_of_week) || String(a.start_time).localeCompare(String(b.start_time)));
  const roomIds = new Set(teacherSchedules.map(schedule => String(schedule.room_id)));
  const assignedRooms = ROOMS
    .filter(room => roomIds.has(String(room.id)))
    .sort((a,b) => String(a.building || '').localeCompare(String(b.building || '')) || String(a.name || '').localeCompare(String(b.name || '')));
  const otherRooms = ROOMS
    .filter(room => !roomIds.has(String(room.id)))
    .sort((a,b) => String(a.building || '').localeCompare(String(b.building || '')) || String(a.name || '').localeCompare(String(b.name || '')));
  const totalClasses = teacherSchedules.length;
  const today = manilaNow();
  const todayJsDay = new Date(`${today.date}T00:00:00Z`).getUTCDay();
  const defaultDay = ((todayJsDay + 6) % 7) + 1;

  return `
    <section class="teacher-fixed-schedule">
      <header class="teacher-fixed-head">
        <div>
          <h3>Fixed Schedule</h3>
          <p>Your rooms are sorted by building, with classes grouped by day and time.</p>
        </div>
        <div class="teacher-fixed-stats" aria-label="Your fixed schedule totals">
          <span><strong>${assignedRooms.length}</strong> ${assignedRooms.length === 1 ? 'room' : 'rooms'}</span>
          <span><strong>${totalClasses}</strong> ${totalClasses === 1 ? 'class' : 'classes'}</span>
        </div>
      </header>
      ${scheduleLegendHtml('teacher-fixed-legend')}
      ${assignedRooms.length === 0 ? `
        <div class="empty teacher-fixed-empty">No rooms have a fixed schedule assigned to you yet.</div>
      ` : `
            <div class="teacher-assigned-room-grid">
              ${assignedRooms.map(room => {
                const roomSchedules = teacherSchedules.filter(schedule => String(schedule.room_id) === String(room.id));
                const dayNumbers = [...new Set(roomSchedules.map(schedule => Number(schedule.day_of_week)))].filter(day => day >= 1 && day <= 7).sort((a,b) => a-b);
                return `
                  <article class="card teacher-assigned-room">
                    <header class="teacher-assigned-room-head">
                      <div><h5>${escapeAttr(room.name)}</h5><p>${[room.building, room.floor].filter(Boolean).map(escapeAttr).join(' · ')}</p></div>
                      <span class="teacher-room-class-count">${roomSchedules.length} ${roomSchedules.length === 1 ? 'class' : 'classes'}</span>
                    </header>
                    <div class="teacher-assigned-days">
                      ${dayNumbers.map(dayNumber => {
                        const daySchedules = roomSchedules
                          .filter(schedule => Number(schedule.day_of_week) === dayNumber)
                          .sort((a,b) => String(a.start_time).localeCompare(String(b.start_time)));
                        return `
                          <section class="teacher-assigned-day">
                            <div class="teacher-assigned-day-label"><strong>${DAY_NAMES[dayNumber-1]}</strong><span>${daySchedules.length} ${daySchedules.length === 1 ? 'class' : 'classes'}</span></div>
                            <div class="teacher-assigned-day-classes">
                              ${daySchedules.map(schedule => {
                                const label = schedule.label && schedule.label.trim().toLowerCase() !== String(CURRENT_USER.name || '').trim().toLowerCase() ? schedule.label : 'Fixed class';
                                return `<button type="button" class="teacher-assigned-class" aria-label="Edit ${DAY_NAMES[dayNumber-1]} class in ${escapeAttr(room.name)}" onclick="openScheduleModal(${room.id}, ${dayNumber}, ${schedule.id})"><span class="teacher-assigned-class-time">${formatTime12(schedule.start_time)} <span aria-hidden="true">–</span> ${formatTime12(schedule.end_time)}</span><span class="teacher-assigned-class-name">${escapeAttr(label)}</span>${icon('arrowRight')}</button>`;
                              }).join('')}
                            </div>
                          </section>`;
                      }).join('')}
                    </div>
                    <button type="button" class="btn-sm teacher-assigned-add" onclick="openScheduleModal(${room.id}, ${defaultDay}, null)">${icon('plus')}Add class</button>
                  </article>`;
              }).join('')}
            </div>`}
      ${otherRooms.length ? `
        <details class="teacher-add-room-disclosure" ${assignedRooms.length === 0 ? 'open' : ''}>
          <summary>${assignedRooms.length === 0 ? 'Choose a room for your first fixed class' : 'Add classes in another room'}</summary>
          <div class="teacher-add-room-list">
            ${otherRooms.map(room => `<button type="button" class="teacher-add-room-option" onclick="openScheduleModal(${room.id}, ${defaultDay}, null)"><span><strong>${escapeAttr(room.name)}</strong><small>${[room.building, room.floor].filter(Boolean).map(escapeAttr).join(' · ')}</small></span>${icon('plus')}</button>`).join('')}
          </div>
        </details>` : ''}
    </section>`;
}

function renderScheduleGrid(editable){
  if(editable === 'own'){
    return renderTeacherFixedSchedule();
  }
  const buildings = [...new Set(ROOMS.map(r => r.building).filter(Boolean))].sort();
  if(!VIEW.scheduleBuilding || !buildings.includes(VIEW.scheduleBuilding)){
    VIEW.scheduleBuilding = buildings[0] || '';
  }
  const buildingRooms = ROOMS.filter(r => r.building === VIEW.scheduleBuilding);
  if(VIEW.scheduleRoom && !buildingRooms.some(r => String(r.id) === String(VIEW.scheduleRoom))){
    VIEW.scheduleRoom = '';
  }
  const scheduleRooms = VIEW.scheduleRoom
    ? buildingRooms.filter(r => String(r.id) === String(VIEW.scheduleRoom))
    : buildingRooms;
  const scheduleQuery = String(VIEW.scheduleSearch || '').trim().toLocaleLowerCase();
  const scheduleMatches = room => !scheduleQuery || scheduleRoomSearchText(room).toLocaleLowerCase().includes(scheduleQuery);
  const matchingScheduleRooms = scheduleRooms.filter(scheduleMatches);
  const dates = weekDates();
  const now = manilaNow();
  const todayJsDay = new Date(`${now.date}T00:00:00Z`).getUTCDay();
  const todayIndex = (todayJsDay + 6) % 7;
    const canEdit = s => editable === true || (editable === 'own' && String(s.teacher_id) === String(CURRENT_USER.id));
  if(!Number.isInteger(VIEW.scheduleDay) || VIEW.scheduleDay < 0 || VIEW.scheduleDay > 6){
    VIEW.scheduleDay = todayIndex;
  }

  const roomCell = room => {
    const live = roomLive(room);
    let badge = `<span class="badge vacant">Vacant</span>`;
    let extra = '';
    if(live.state === 'occupied'){
      badge = `<span class="badge occupied">Occupied</span>`;
      const who = live.teacher ? live.teacher.name : 'Unknown teacher';
      const until = live.session ? ` · until ${formatTime12(live.session.end_time.slice(11))}` : '';
      extra = `<div class="hint" style="margin-top:4px;">${who}${until}</div>`;
    }else if(live.state === 'scheduled'){
      badge = `<span class="badge fixed">Fixed class now</span>`;
    }
    return `<strong>${room.name}</strong><div style="margin-top:6px;">${badge}</div>${extra}`;
  };

  const dayCell = (room, idx) => {
    const dow = idx + 1;
    const date = dates[idx];
    const fixed = SCHEDULES.filter(s => s.room_id === room.id && s.day_of_week === dow);
    const booked = RESERVATIONS.filter(r =>
  r.room_id === room.id &&
  r.status === 'approved' &&
  r.start_time.slice(0,10) === date &&
  r.end_time > now.full &&
  !(
    isCheckedInTo(r) &&
    RESERVATIONS.some(active =>
      active.id !== r.id &&
      String(active.room_id) === String(r.room_id) &&
      String(active.teacher_id) === String(r.teacher_id) &&
      active.status === 'approved' &&
      active.start_time <= now.full &&
      active.end_time > now.full &&
      active.start_time < r.start_time
    )
  )
);

    const overriddenByBooking = s => booked.some(r => r.start_time.slice(11) < s.end_time && r.end_time.slice(11) > s.start_time);

        const fixedItems = fixed.filter(s => !overriddenByBooking(s)).map(s => {
      const inner = `<div class="sched-chip-time">${scheduleTimeRange(s.start_time, s.end_time)}</div>${s.label ? `<div class="sched-chip-label">${s.label}</div>` : ''}`;
      const html = canEdit(s)
        ? `<div class="sched-chip fixed" style="cursor:pointer;" onclick="openScheduleModal(${room.id}, ${dow}, ${s.id})">${inner}</div>`
        : `<div class="sched-chip fixed">${inner}</div>`;
      return { start: s.start_time, html };
    });

    const bookedItems = booked.map(r => {
      const isLive = room.status === 'occupied' && String(room.teacher_id) === String(r.teacher_id) && r.start_time <= now.full;
      const stateClass = isLive ? 'occupied' : 'reserved';
      const html = `<div class="sched-chip ${stateClass}"><div class="sched-chip-time">${scheduleTimeRange(r.start_time.slice(11), r.end_time.slice(11))}</div><div class="sched-chip-label">${r.teacher_name}</div></div>`;
      return { start: r.start_time.slice(11), html };
    });

    const allBlocks = [...fixedItems, ...bookedItems].sort((a, b) => a.start.localeCompare(b.start)).map(x => x.html).join('');

    const empty = !editable && fixed.length === 0 && booked.length === 0 ? `<span class="hint">&mdash;</span>` : '';
    const addBtn = editable ? `<button type="button" class="btn-sm" onclick="openScheduleModal(${room.id}, ${dow}, null)">${icon('plus')}Add</button>` : '';

    return `<td style="vertical-align:top;min-width:125px;${date === now.date ? 'background:var(--soft,#F6F9FF);' : ''}"><div style="display:flex;flex-direction:column;gap:4px;">${allBlocks}${empty}${addBtn}</div></td>`;
  };

  const mobileSchedule = `
    <div class="mobile-schedule">
      <div class="mobile-schedule-days" role="group" aria-label="Choose a day">
        ${DAY_NAMES.map((day, idx) => `<button type="button" class="mobile-schedule-day${idx === VIEW.scheduleDay ? ' active' : ''}${idx === todayIndex ? ' today' : ''}" aria-pressed="${idx === VIEW.scheduleDay}" onclick="setScheduleDay(${idx})"><span>${day.slice(0,3)}</span><strong>${dates[idx].slice(8)}</strong></button>`).join('')}
      </div>
      <div class="mobile-schedule-list">
        ${scheduleRooms.length === 0 ? `<div class="empty">No rooms in this building yet.</div>` : scheduleRooms.map(room => {
          const idx = VIEW.scheduleDay;
          const dow = idx + 1;
          const date = dates[idx];
          const fixed = SCHEDULES.filter(s => s.room_id === room.id && s.day_of_week === dow);
          const booked = RESERVATIONS.filter(r =>
  r.room_id === room.id &&
  r.status === 'approved' &&
  r.start_time.slice(0,10) === date &&
  r.end_time > now.full &&
  !(
    isCheckedInTo(r) &&
    RESERVATIONS.some(active =>
      active.id !== r.id &&
      String(active.room_id) === String(r.room_id) &&
      String(active.teacher_id) === String(r.teacher_id) &&
      active.status === 'approved' &&
      active.start_time <= now.full &&
      active.end_time > now.full &&
      active.start_time < r.start_time
    )
  )
);
          const overriddenByBooking = s => booked.some(r => r.start_time.slice(11) < s.end_time && r.end_time.slice(11) > s.start_time);
          const fixedItems = fixed.filter(s => !overriddenByBooking(s)).map(s => {
            const inner = `<div class="sched-chip-time">${scheduleTimeRange(s.start_time, s.end_time)}</div>${s.label ? `<div class="sched-chip-label">${escapeAttr(s.label)}</div>` : ''}`;
            const html = canEdit(s)
              ? `<button type="button" class="sched-chip mobile-schedule-chip fixed" onclick="openScheduleModal(${room.id}, ${dow}, ${s.id})">${inner}</button>`
              : `<div class="sched-chip mobile-schedule-chip fixed">${inner}</div>`;
            return { start: s.start_time, html };
          });
          const bookedItems = booked.map(r => {
            const isLive = room.status === 'occupied' && String(room.teacher_id) === String(r.teacher_id) && r.start_time <= now.full;
            const stateClass = isLive ? 'occupied' : 'reserved';
            const html = `<div class="sched-chip mobile-schedule-chip ${stateClass}"><div class="sched-chip-time">${scheduleTimeRange(r.start_time.slice(11), r.end_time.slice(11))}</div><div class="sched-chip-label">${escapeAttr(r.teacher_name)}</div></div>`;
            return { start: r.start_time.slice(11), html };
          });
          const allBlocks = [...fixedItems, ...bookedItems].sort((a, b) => a.start.localeCompare(b.start)).map(x => x.html).join('');
          const hasItems = allBlocks !== '';
          const classCount = fixedItems.length + bookedItems.length;
          const addBtn = editable ? `<button type="button" class="btn-sm mobile-schedule-add" onclick="openScheduleModal(${room.id}, ${dow}, null)">${icon('plus')}Add fixed class</button>` : '';
          return `<article class="card mobile-schedule-room" data-schedule-room-search="${escapeAttr(scheduleRoomSearchText(room))}"${scheduleMatches(room)?'':' hidden'}><div class="mobile-schedule-room-head"><div class="mobile-schedule-room-name">${roomCell(room)}</div><span class="hint">${classCount} ${classCount === 1 ? 'class' : 'classes'}</span></div><div class="mobile-schedule-entries">${hasItems ? allBlocks : `<div class="mobile-schedule-empty">No classes scheduled</div>`}${addBtn}</div></article>`;
        }).join('')}
      </div>
    </div>`;

  return `
    <div class="page-head schedule-page-head"><div><span class="eyebrow">WEEKLY PLANNER</span><h3>Fixed Schedule</h3><p>Filter by building, room, or search to review the week's occupancy.</p></div></div>
    ${buildings.length === 0 ? `<div class="empty">No buildings yet.</div>` : `
    <div class="schedule-filter-row">
      <div class="schedule-filters">
        <div class="field schedule-filter-field">
          <label for="schedule-building-filter">Building</label>
          <select id="schedule-building-filter" onchange="setScheduleBuilding(this.value)">
            ${buildings.map(b => `<option value="${escapeAttr(b)}" ${b===VIEW.scheduleBuilding?'selected':''}>${escapeAttr(b)}</option>`).join('')}
          </select>
        </div>
        <div class="field schedule-filter-field">
          <label for="schedule-room-filter">Room number</label>
          <select id="schedule-room-filter" onchange="setScheduleRoom(this.value)">
            <option value="" ${!VIEW.scheduleRoom?'selected':''}>All rooms</option>
            ${buildingRooms.map(room => `<option value="${escapeAttr(room.id)}" ${String(room.id)===String(VIEW.scheduleRoom)?'selected':''}>${escapeAttr(room.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="schedule-room-search"><label class="room-search-field">${icon('search')}<input type="search" aria-label="Search fixed schedule rooms" placeholder="Search rooms or teachers" value="${escapeAttr(VIEW.scheduleSearch||'')}" oninput="filterScheduleRooms(this)"/></label><span class="schedule-room-search-count" aria-live="polite">${scheduleQuery ? `${matchingScheduleRooms.length} of ${scheduleRooms.length} rooms` : `${scheduleRooms.length} rooms`}</span></div>
    </div>
    <div class="schedule-room-no-results"${scheduleQuery && matchingScheduleRooms.length===0?'':' hidden'}>No rooms match this search in the selected view.</div>

    ${scheduleLegendHtml()}

    <div class="card table-card schedule-desktop schedule-table-card">
      <table style="min-width:920px;">
        <thead>
          <tr>
            <th style="min-width:150px;">Room</th>
            ${DAY_NAMES.map((d, i) => `<th>${d.slice(0,3)}<br><span style="font-weight:400;letter-spacing:0;">${dates[i].slice(5).replace('-','/')}</span></th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${scheduleRooms.length === 0 ? `<tr><td colspan="8"><div class="empty" style="border:0;">No rooms in this building yet.</div></td></tr>` : scheduleRooms.map(room => `
            <tr data-schedule-room-search="${escapeAttr(scheduleRoomSearchText(room))}"${scheduleMatches(room)?'':' hidden'}>
              <td style="vertical-align:top;">${roomCell(room)}</td>
              ${DAY_NAMES.map((_, idx) => dayCell(room, idx)).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ${mobileSchedule}
    `}
  `;
}
function scheduleRoomSearchText(room){
  const classes = SCHEDULES
    .filter(schedule => String(schedule.room_id) === String(room.id))
    .flatMap(schedule => [schedule.label,SERVER_USERS.find(user => String(user.id) === String(schedule.teacher_id))?.name]);
  const reservations = RESERVATIONS
    .filter(reservation => String(reservation.room_id) === String(room.id))
    .map(reservation => reservation.teacher_name);
  return [room.name,room.building,room.floor,...classes,...reservations].filter(Boolean).join(' ');
}
function filterScheduleRooms(input){
  const section = input.closest('.manage-schedule-section');
  if(!section) return;
  const query = input.value.trim().toLocaleLowerCase();
  VIEW.scheduleSearch = input.value;
  const entries = [...section.querySelectorAll('[data-schedule-room-search]')];
  entries.forEach(entry => {
    entry.hidden = !!query && !(entry.dataset.scheduleRoomSearch || '').toLocaleLowerCase().includes(query);
  });
  const tableRows = [...section.querySelectorAll('.schedule-desktop tbody tr[data-schedule-room-search]')];
  const roomRows = tableRows.length ? tableRows : [...section.querySelectorAll('.mobile-schedule-room[data-schedule-room-search]')];
  const matches = roomRows.filter(row => !query || (row.dataset.scheduleRoomSearch || '').toLocaleLowerCase().includes(query)).length;
  const total = roomRows.length;
  const resultCount = section.querySelector('.schedule-room-search-count');
  if(resultCount) resultCount.textContent = query ? `${matches} of ${total} rooms` : `${total} rooms`;
  const noResults = section.querySelector('.schedule-room-no-results');
  if(noResults) noResults.hidden = !query || matches > 0;
}
function setScheduleBuilding(b){ VIEW.scheduleBuilding = b; VIEW.scheduleRoom = ''; render(); }
function setScheduleRoom(roomId){ VIEW.scheduleRoom = roomId; render(); }
function setScheduleDay(day){ VIEW.scheduleDay = day; render(); }

function openScheduleModal(roomId, dayOfWeek, scheduleId){
  const room = ROOMS.find(r => r.id === roomId);
  const existing = scheduleId ? SCHEDULES.find(s => s.id === scheduleId) : null;
  VIEW.scheduleModal = {
    roomId,
    roomName: room ? room.name : '',
    dayOfWeek,
    editingId: scheduleId || null,
    startTime: existing ? existing.start_time.slice(0,5) : '',
    endTime: existing ? existing.end_time.slice(0,5) : '',
    teacherId: CURRENT_USER.role === 'teacher' ? String(CURRENT_USER.id) : (existing && existing.teacher_id ? String(existing.teacher_id) : '')
  };
  render();
}
function closeScheduleModal(){ VIEW.scheduleModal = null; render(); }
function setScheduleModalDay(dayOfWeek){
  const m = VIEW.scheduleModal;
  if(!m || dayOfWeek < 1 || dayOfWeek > 7) return;
  captureScheduleModalFields();
  m.dayOfWeek = dayOfWeek;
  render();
}
function captureScheduleModalFields(){
  const m = VIEW.scheduleModal;
  if(!m) return;
  const start = document.getElementById('sched-start');
  const end = document.getElementById('sched-end');
  const teacher = document.getElementById('sched-teacher');
  if(start) m.startTime = start.value;
  if(end) m.endTime = end.value;
  if(teacher) m.teacherId = teacher.value;
}
function openScheduleTimePicker(which){
  const m = VIEW.scheduleModal;
  if(!m || !['start','end'].includes(which)) return;
  captureScheduleModalFields();
  const value = m[`${which}Time`];
  const [rawHour,rawMinute] = value ? value.split(':').map(Number) : [which === 'start' ? 8 : 9, 0];
  VIEW.timePicker = {
    field:which,
    hour:rawHour % 12 || 12,
    minute:rawMinute,
    period:rawHour >= 12 ? 'PM' : 'AM',
    stage:'hour'
  };
  render();
}
function setSchedulePickerStage(stage){
  if(!VIEW.timePicker || !['hour','minute'].includes(stage)) return;
  VIEW.timePicker.stage = stage;
  render();
}
function setSchedulePickerPart(part,value){
  if(!VIEW.timePicker || !['hour','minute'].includes(part)) return;
  VIEW.timePicker[part] = Number(value);
  if(part === 'hour') VIEW.timePicker.stage = 'minute';
  render();
}
function setSchedulePickerPeriod(period){
  if(!VIEW.timePicker || !['AM','PM'].includes(period)) return;
  VIEW.timePicker.period = period;
  render();
}
function closeScheduleTimePicker(){ VIEW.timePicker = null; render(); }
function commitScheduleTime(){
  const picker = VIEW.timePicker;
  const m = VIEW.scheduleModal;
  if(!picker || !m) return;
  const hour24 = (picker.hour % 12) + (picker.period === 'PM' ? 12 : 0);
  m[`${picker.field}Time`] = `${String(hour24).padStart(2,'0')}:${String(picker.minute).padStart(2,'0')}`;
  VIEW.timePicker = null;
  render();
}
function renderScheduleTimePicker(){
  const picker = VIEW.timePicker;
  if(!picker) return '';
  const label = picker.field === 'start' ? 'start' : 'end';
  const values = picker.stage === 'hour'
    ? Array.from({length:12}, (_, idx) => idx + 1)
    : Array.from({length:12}, (_, idx) => idx * 5);
  return `
    <div class="time-picker-bg" onclick="if(event.target===this)closeScheduleTimePicker()">
      <section class="time-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="time-picker-title">
        <header class="time-picker-head">
          <span class="time-picker-icon">${icon('clock')}</span>
          <div><span class="eyebrow">CLASS TIME</span><h3 id="time-picker-title">Choose ${label} time</h3></div>
          <button type="button" class="schedule-modal-close" aria-label="Close time picker" onclick="closeScheduleTimePicker()">${icon('close')}</button>
        </header>
        <div class="time-picker-readout" aria-live="polite">
          <span class="time-picker-clock">${String(picker.hour).padStart(2,'0')}<span>:</span>${String(picker.minute).padStart(2,'0')}</span>
          <div class="time-picker-period" role="group" aria-label="AM or PM">
            ${['AM','PM'].map(period => `<button type="button" class="${picker.period === period ? 'active' : ''}" aria-pressed="${picker.period === period}" onclick="setSchedulePickerPeriod('${period}')">${period}</button>`).join('')}
          </div>
        </div>
        <div class="time-picker-tabs" role="group" aria-label="Choose hour or minute">
          <button type="button" class="${picker.stage === 'hour' ? 'active' : ''}" aria-pressed="${picker.stage === 'hour'}" onclick="setSchedulePickerStage('hour')">Hour</button>
          <button type="button" class="${picker.stage === 'minute' ? 'active' : ''}" aria-pressed="${picker.stage === 'minute'}" onclick="setSchedulePickerStage('minute')">Minute</button>
        </div>
        <div class="time-picker-grid" role="group" aria-label="Choose ${picker.stage}">
          ${values.map(value => {
            const selected = picker[ picker.stage ] === value;
            const text = picker.stage === 'hour' ? String(value).padStart(2,'0') : String(value).padStart(2,'0');
            return `<button type="button" class="time-picker-value${selected ? ' active' : ''}" aria-pressed="${selected}" onclick="setSchedulePickerPart('${picker.stage}',${value})">${text}</button>`;
          }).join('')}
        </div>
        <footer class="time-picker-footer">
          <button type="button" class="btn-sm" onclick="closeScheduleTimePicker()">Cancel</button>
          <button type="button" class="btn-sm primary" onclick="commitScheduleTime()">Use this time</button>
        </footer>
      </section>
    </div>`;
}
function scheduleTimeSummary(start, end){
  if(!start || !end) return { text:'Choose both times to see the class length.', invalid:false };
  if(start >= end) return { text:'End time must be later than start time.', invalid:true };
  const [startHour,startMinute] = start.split(':').map(Number);
  const [endHour,endMinute] = end.split(':').map(Number);
  const duration = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  const durationText = [hours ? `${hours} hr` : '', minutes ? `${minutes} min` : ''].filter(Boolean).join(' ');
  return { text:`${formatTime12(start)} – ${formatTime12(end)} · ${durationText}`, invalid:false };
}
function updateScheduleTimeSummary(){
  const start = document.getElementById('sched-start')?.value || '';
  const end = document.getElementById('sched-end')?.value || '';
  const summary = document.getElementById('schedule-time-summary');
  if(!summary) return;
  const result = scheduleTimeSummary(start, end);
  summary.textContent = result.text;
  summary.classList.toggle('is-error', result.invalid);
}
function renderScheduleModal(){
  const m = VIEW.scheduleModal;
  if(!m) return '';
  const dates = weekDates();
  const selectedDate = new Date(`${dates[m.dayOfWeek-1]}T00:00:00Z`).toLocaleDateString('en-US', { month:'short', day:'numeric', timeZone:'UTC' });
  const timeSummary = scheduleTimeSummary(m.startTime, m.endTime);
  return `
  <div class="modal-bg" onclick="if(event.target===this)closeScheduleModal()">
    <section class="modal schedule-modal-card" role="dialog" aria-modal="true" aria-labelledby="schedule-modal-title">
      <header class="schedule-modal-head">
        <span class="schedule-modal-icon">${icon('calendar')}</span>
        <div class="schedule-modal-heading">
          <span class="eyebrow">WEEKLY FIXED CLASS</span>
          <h3 id="schedule-modal-title">${m.editingId ? 'Edit schedule' : 'Add schedule'}</h3>
          <p>${escapeAttr(m.roomName)} <span aria-hidden="true">·</span> ${DAY_NAMES[m.dayOfWeek-1]}, ${selectedDate}</p>
        </div>
        <button class="schedule-modal-close" type="button" aria-label="Close schedule panel" onclick="closeScheduleModal()">${icon('close')}</button>
      </header>
      <div class="schedule-modal-body">
        <div class="schedule-date-picker">
          <div class="schedule-section-heading"><span>Class day</span><small>This week</small></div>
          <div class="schedule-date-options" role="group" aria-label="Choose class day">
            ${DAY_NAMES.map((day, idx) => `<button type="button" class="schedule-date-option${idx + 1 === m.dayOfWeek ? ' active' : ''}" aria-pressed="${idx + 1 === m.dayOfWeek}" aria-label="${day}, ${dates[idx]}" onclick="setScheduleModalDay(${idx + 1})"><span>${day.slice(0,3)}</span><strong>${dates[idx].slice(8)}</strong></button>`).join('')}
          </div>
        </div>
        <div class="schedule-time-section">
          <div class="schedule-section-heading"><span>Class time</span><small>5-minute steps</small></div>
        <div class="schedule-time-row">
          <div class="field schedule-time-field"><label for="sched-start-trigger">Starts at</label><button type="button" id="sched-start-trigger" class="schedule-time-trigger" aria-label="Choose class start time" aria-haspopup="dialog" aria-expanded="${VIEW.timePicker?.field === 'start'}" onclick="openScheduleTimePicker('start')"><span>${m.startTime ? formatTime12(m.startTime) : 'Choose time'}</span>${icon('clock')}</button><input type="hidden" id="sched-start" value="${m.startTime}"></div>
          <div class="field schedule-time-field"><label for="sched-end-trigger">Ends at</label><button type="button" id="sched-end-trigger" class="schedule-time-trigger" aria-label="Choose class end time" aria-haspopup="dialog" aria-expanded="${VIEW.timePicker?.field === 'end'}" onclick="openScheduleTimePicker('end')"><span>${m.endTime ? formatTime12(m.endTime) : 'Choose time'}</span>${icon('clock')}</button><input type="hidden" id="sched-end" value="${m.endTime}"></div>
        </div>
          <div id="schedule-time-summary" class="schedule-time-summary${timeSummary.invalid ? ' is-error' : ''}" aria-live="polite">${timeSummary.text}</div>
        </div>
        <div class="field schedule-class-field"><label for="sched-teacher">Teacher</label>
          <select id="sched-teacher" onchange="VIEW.scheduleModal.teacherId = this.value" ${CURRENT_USER.role === 'teacher' ? 'disabled' : ''}>
            <option value="">Select a teacher</option>
            ${SERVER_USERS.filter(u => u.role === 'teacher' && (CURRENT_USER.role !== 'teacher' || String(u.id) === String(CURRENT_USER.id))).map(t => `<option value="${t.id}" ${String(t.id) === m.teacherId ? 'selected' : ''}>${escapeAttr(t.name)}</option>`).join('')}
          </select>
        </div>
        <div class="schedule-repeat-note">${icon('calendar')}<span>Repeats every <strong>${DAY_NAMES[m.dayOfWeek-1]}</strong> in this room.</span></div>
        <div id="schedule-message" aria-live="polite"></div>
      </div>
      <footer class="schedule-modal-footer">
        ${m.editingId ? `<button class="btn-sm danger schedule-delete" type="button" onclick="deleteScheduleEntry(${m.editingId})">${icon('trash')}Delete</button>` : `<span></span>`}
        <div class="schedule-modal-actions">
          <button class="btn-sm schedule-cancel" type="button" onclick="closeScheduleModal()">Cancel</button>
          <button class="btn-sm primary schedule-save" type="button" onclick="saveScheduleEntry()">${icon('save')}${m.editingId ? 'Save changes' : 'Save class'}</button>
        </div>
      </footer>
    </section>
  </div>`;
}
async function saveScheduleEntry(){
  const m = VIEW.scheduleModal;
  const start = document.getElementById('sched-start').value;
  const end = document.getElementById('sched-end').value;
  const teacherId = document.getElementById('sched-teacher').value;

  if(!start || !end){
    setInlineMessage('schedule-message', 'err', 'Start and end time are required.');
    return;
  }
  if(start >= end){
    setInlineMessage('schedule-message', 'err', 'End time must be later than start time.');
    return;
  }

  if(!teacherId){
    setInlineMessage('schedule-message', 'err', 'Please choose a teacher.');
    return;
  }

    const payload = { room_id: m.roomId, teacher_id: Number(teacherId), day_of_week: m.dayOfWeek, start_time: start, end_time: end, requester_id: CURRENT_USER.id, requester_role: CURRENT_USER.role };

  try{
    const response = m.editingId
      ? await apiFetch(`${API_BASE}/api/schedules/${m.editingId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      : await apiFetch(`${API_BASE}/api/schedules`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });

    const data = await response.json();
    if(!response.ok){
      setInlineMessage('schedule-message', 'err', data.error || 'Failed to save schedule.');
      return;
    }

    await loadSchedulesFromServer();
    closeScheduleModal();
    queueToast('Schedule saved.', 'success', 'Saved');
  }catch(error){
    console.error('SAVE SCHEDULE ERROR:', error);
    setInlineMessage('schedule-message', 'err', 'Cannot connect to the server.');
  }
}
async function deleteScheduleEntry(id){
  try{
    const response = await apiFetch(`${API_BASE}/api/schedules/${id}?requester_id=${CURRENT_USER.id}&requester_role=${CURRENT_USER.role}`, { method: 'DELETE' });
    const data = await response.json();
    if(!response.ok){
      setInlineMessage('schedule-message', 'err', data.error || 'Failed to delete schedule.');
      return;
    }
    await loadSchedulesFromServer();
    closeScheduleModal();
    queueToast('Schedule entry removed.', 'success', 'Removed');
  }catch(error){
    console.error('DELETE SCHEDULE ERROR:', error);
    setInlineMessage('schedule-message', 'err', 'Cannot connect to the server.');
  }
}

/* ===================== TEACHER ===================== */
function myOccupiedRoom(){
  return ROOMS.find(r =>
    r.status === 'occupied' &&
    String(r.teacher_id) === String(CURRENT_USER.id)
  );
}
function renderTeacher(){
  if(VIEW.tab==='status') return renderTeacherStatus();
  if(VIEW.tab==='reservations') return renderTeacherReservations();
  if(VIEW.tab==='scan') return renderTeacherScan();
  return renderTeacherFollowers();
}
function renderTeacherStatus(){
  const mine = myOccupiedRoom();
  const availableRooms = sortRoomItems(ROOMS.filter(room => room.status !== 'occupied'));
  const inUseRooms = sortRoomItems(ROOMS.filter(room => room.status === 'occupied'));
  return `
  <div class="teacher-status-page">
    <div class="page-head my-room-page-head"><div><span class="eyebrow">ROOM STATUS</span><h2>My Room</h2><p>Your current classroom and weekly schedule.</p></div></div>
    ${mine ? `
    <section class="status-card my-room-current is-occupied" aria-label="Current room: ${escapeAttr(mine.name)}">
      <div class="status-strip occupied"></div>
      <div class="status-body">
        <div class="row-between my-room-current-head">
          <div><span class="eyebrow">CURRENT ROOM</span><h3>${escapeAttr(mine.name)}</h3><p class="hint my-room-location">${[mine.building,mine.floor].filter(Boolean).map(escapeAttr).join(' · ')}</p></div>
          <span class="badge occupied">Checked in</span>
        </div>
        <p class="my-room-guidance">Scan this room's QR code again at the door to check out, or open Scan QR.</p>
      </div>
    </section>` : `
    <section class="status-card my-room-current is-vacant" aria-label="No current room">
      <div class="status-strip vacant"></div>
      <div class="status-body">
        <span class="eyebrow">CURRENT ROOM</span><h3>You're not in a room right now</h3>
        <p class="my-room-guidance">Reserve a room and time to get started.</p>
        <button type="button" class="btn-sm primary my-room-reserve" onclick="goTab('reservations')">Reserve a room ${icon('arrowRight')}</button>
      </div>
    </section>`}

    ${renderScheduleGrid('own')}

    <section class="room-directory my-room-directory" aria-labelledby="my-room-directory-title">
      <header class="room-directory-head"><div><span class="eyebrow">CAMPUS ROOMS</span><h3 id="my-room-directory-title">Room availability</h3><p>See which classrooms are free or currently in use.</p></div><span class="room-directory-total">${ROOMS.length} total</span></header>
      <div class="room-directory-toolbar"><label class="room-search-field">${icon('search')}<input type="search" aria-label="Search rooms" placeholder="Room, building, floor or teacher" oninput="filterRoomDirectory(this)"/></label><label class="room-sort-field"><span>Sort</span><select aria-label="Sort rooms" onchange="setRoomDirectorySort(this.value)">${roomDirectorySortOptionsHtml()}</select></label><span class="room-directory-result-count" aria-live="polite">${ROOMS.length} rooms</span></div>
      <div class="room-directory-no-results" hidden>No rooms match your search. Try a different name or location.</div>
      <div class="room-directory-grid">
        <section class="room-directory-group available-room-group${ROOMS.filter(r=>r.status!=='occupied').length === 0 ? ' is-empty' : ''}" data-room-directory-group="available">
          <header class="room-directory-group-head"><h4>Available rooms</h4><span data-room-group-count>${ROOMS.filter(r=>r.status!=='occupied').length}</span></header>
          <div class="room-tile-grid">
            ${availableRooms.length===0 ? `<div class="empty">No vacant rooms right now.</div>` : availableRooms.map(r=>{ const scheduled = isRoomFixedScheduledNow(r.id); return `
              <article class="room-item room-tile" data-room-name="${escapeAttr(r.name)}" data-room-building="${escapeAttr(r.building||'')}" data-room-floor="${escapeAttr(r.floor||'')}" data-room-search="${escapeAttr(roomAvailabilitySearchText(r))}"><div class="room-tile-head"><div class="room-item-summary"><div class="rname">${escapeAttr(r.name)}</div><div class="rloc">${[r.building,r.floor].filter(Boolean).map(escapeAttr).join(' · ')}</div></div><span class="badge ${scheduled ? 'scheduled' : 'vacant'}">${scheduled ? 'Scheduled now' : 'Vacant'}</span></div></article>
            `; }).join('')}
          </div>
        </section>
        <section class="room-directory-group occupied-room-group${ROOMS.filter(r=>r.status==='occupied').length === 0 ? ' is-empty' : ''}" data-room-directory-group="occupied">
          <header class="room-directory-group-head"><h4>Occupied rooms</h4><span data-room-group-count>${ROOMS.filter(r=>r.status==='occupied').length}</span></header>
          <div class="room-tile-grid">
            ${inUseRooms.length===0 ? `<div class="empty">No occupied rooms right now.</div>` : inUseRooms.map(r=>`
              <article class="room-item room-tile" data-room-name="${escapeAttr(r.name)}" data-room-building="${escapeAttr(r.building||'')}" data-room-floor="${escapeAttr(r.floor||'')}" data-room-search="${escapeAttr(roomAvailabilitySearchText(r))}"><div class="room-tile-head"><div class="room-item-summary"><div class="rname">${escapeAttr(r.name)}</div><div class="rloc">${[r.building,r.floor].filter(Boolean).map(escapeAttr).join(' · ')}</div><div class="room-item-occupant">In use by <strong>${escapeAttr(SERVER_USERS.find(u => String(u.id) === String(r.teacher_id))?.name || 'Unknown teacher')}</strong></div></div><span class="badge occupied">Occupied</span></div></article>
            `).join('')}
          </div>
        </section>
      </div>
    </section>
  </div>`;
}

/* ----- reservations ----- */

const RESERVATION_DAY_START = 5 * 60;
const RESERVATION_DAY_END = 22 * 60;
const RESERVATION_TIME_STEP = 1;

function reservationAvailabilityDataReady(){
  return DATA_STATUS.reservations === true && DATA_STATUS.schedules === true;
}
function reservationClockMinutes(value){
  const match = String(value || '').match(/(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
}
function reservationClockValue(minutes){
  return `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`;
}
function reservationDateWeekday(date){
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}
function reservationDateLabel(date, options={weekday:'long',month:'long',day:'numeric'}){
  return new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`));
}
function reservationConflictsForDate(roomId,date){
  if(!roomId || !date) return [];
  const weekday = reservationDateWeekday(date);
  const intervals = [];
  SCHEDULES.filter(schedule => String(schedule.room_id) === String(roomId) && Number(schedule.day_of_week) === weekday).forEach(schedule => {
    const start = reservationClockMinutes(schedule.start_time);
    const end = reservationClockMinutes(schedule.end_time);
    if(Number.isFinite(start) && Number.isFinite(end) && end > start) intervals.push({start,end,type:'fixed'});
  });
  const cancelledStatuses = new Set(['cancelled','canceled','rejected','declined','denied']);
  RESERVATIONS.filter(reservation => String(reservation.room_id) === String(roomId) && String(reservation.start_time || '').slice(0,10) === date && !cancelledStatuses.has(String(reservation.status || '').toLowerCase())).forEach(reservation => {
    const start = reservationClockMinutes(reservation.start_time);
    const end = reservationClockMinutes(reservation.end_time);
    if(Number.isFinite(start) && Number.isFinite(end) && end > start) intervals.push({start,end,type:'reservation'});
  });
  if(date === manilaNow().date){
    const room = ROOMS.find(item => String(item.id) === String(roomId));
    const now = reservationClockMinutes(manilaNow().time);
    const knownActiveBlock = intervals.some(interval => interval.start <= now && interval.end > now);
    if(room?.status === 'occupied' && Number.isFinite(now) && !knownActiveBlock){
      intervals.push({start:now,end:RESERVATION_DAY_END,type:'occupied'});
    }
  }
  return intervals.sort((a,b) => a.start - b.start || a.end - b.end);
}
function reservationIntervalIsFree(start,end,intervals){
  return end > start && !intervals.some(interval => start < interval.end && end > interval.start);
}
function reservationStartMinutes(roomId,date){
  if(!roomId || !date || !reservationAvailabilityDataReady()) return [];
  const intervals = reservationConflictsForDate(roomId,date);
  let earliest = RESERVATION_DAY_START;
  if(date === manilaNow().date){
    const current = reservationClockMinutes(manilaNow().time);
    if(Number.isFinite(current)) earliest = Math.max(earliest,Math.floor(current / RESERVATION_TIME_STEP) * RESERVATION_TIME_STEP + RESERVATION_TIME_STEP);
  }
  const starts = [];
  for(let start=earliest; start + RESERVATION_TIME_STEP <= RESERVATION_DAY_END; start+=RESERVATION_TIME_STEP){
    if(reservationIntervalIsFree(start,start + RESERVATION_TIME_STEP,intervals)) starts.push(start);
  }
  return starts;
}
function reservationEndMinutes(roomId,date,startValue){
  const start = reservationClockMinutes(startValue);
  if(!Number.isFinite(start) || !reservationStartMinutes(roomId,date).includes(start)) return [];
  const intervals = reservationConflictsForDate(roomId,date);
  const nextConflict = intervals.find(interval => interval.start > start);
  const latest = Math.min(RESERVATION_DAY_END,nextConflict ? nextConflict.start : RESERVATION_DAY_END);
  const ends = [];
  for(let end=start + RESERVATION_TIME_STEP; end<=latest; end+=RESERVATION_TIME_STEP){
    if(reservationIntervalIsFree(start,end,intervals)) ends.push(end);
  }
  return ends;
}
function reservationDateAvailability(roomId,date){
  return {available:reservationStartMinutes(roomId,date).length > 0};
}
function ensureReservationPickerState(){
  const today = manilaNow().date;
  if(!RESERVATION_PICKER.month) RESERVATION_PICKER.month = today.slice(0,7);
  if(!ROOMS.some(room => String(room.id) === String(RESERVATION_PICKER.roomId))){
    RESERVATION_PICKER.roomId = ROOMS.length ? String(ROOMS[0].id) : '';
    RESERVATION_PICKER.date = '';
    RESERVATION_PICKER.start = '';
    RESERVATION_PICKER.end = '';
  }
  if(RESERVATION_PICKER.date){
    if(RESERVATION_PICKER.date < today || !reservationDateAvailability(RESERVATION_PICKER.roomId,RESERVATION_PICKER.date).available){
      RESERVATION_PICKER.date = '';
      RESERVATION_PICKER.start = '';
      RESERVATION_PICKER.end = '';
    }else{
      const starts = reservationStartMinutes(RESERVATION_PICKER.roomId,RESERVATION_PICKER.date).map(reservationClockValue);
      if(!starts.includes(RESERVATION_PICKER.start)){
        RESERVATION_PICKER.start = '';
        RESERVATION_PICKER.end = '';
      }else if(!reservationEndMinutes(RESERVATION_PICKER.roomId,RESERVATION_PICKER.date,RESERVATION_PICKER.start).map(reservationClockValue).includes(RESERVATION_PICKER.end)){
        RESERVATION_PICKER.end = '';
      }
    }
  }
}
function renderReservationCalendar(){
  const [year,month] = RESERVATION_PICKER.month.split('-').map(Number);
  const firstDate = new Date(Date.UTC(year,month-1,1));
  const firstWeekday = firstDate.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year,month,0)).getUTCDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const today = manilaNow().date;
  const monthLabel = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(firstDate);
  const previousMonth = new Date(Date.UTC(year,month-2,1)).toISOString().slice(0,7);
  const canGoBack = previousMonth >= today.slice(0,7);
  const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const cells = [];
  let availableDateCount = 0;
  for(let index=0; index<cellCount; index++){
    const day = index - firstWeekday + 1;
    if(day < 1 || day > daysInMonth){ cells.push('<span class="reservation-calendar-blank" aria-hidden="true"></span>'); continue; }
    const date = `${RESERVATION_PICKER.month}-${String(day).padStart(2,'0')}`;
    const isPast = date < today;
    const available = !isPast && reservationDateAvailability(RESERVATION_PICKER.roomId,date).available;
    if(available) availableDateCount++;
    const selected = RESERVATION_PICKER.date === date;
    const stateClass = isPast ? ' is-past' : available ? ' is-available' : ' is-unavailable';
    const dateDescription = `${reservationDateLabel(date)}, ${isPast ? 'past date' : available ? 'available' : reservationAvailabilityDataReady() ? 'no available times' : 'availability unavailable'}`;
    cells.push(`<button type="button" class="reservation-date-day${stateClass}${selected?' is-selected':''}${date===today?' is-today':''}" data-date="${date}" aria-label="${escapeAttr(dateDescription)}" aria-pressed="${selected}" title="${escapeAttr(isPast?'Past date':available?'Available':reservationAvailabilityDataReady()?'No available times':'Availability unavailable')}" ${isPast || !available?'disabled':''} onclick="selectReservationDate('${date}')"><span>${day}</span></button>`);
  }
  const emptyMessage = !reservationAvailabilityDataReady()
    ? 'Room availability could not be loaded. Reconnect and return to this page to try again.'
    : 'No open times for this room this month. Try another month or room.';
  return `
    <section class="reservation-date-panel" aria-labelledby="reservation-calendar-title">
      <div class="reservation-calendar-head"><div><h3 id="reservation-calendar-title">Choose a date</h3><p>Only dates with an open time can be selected.</p></div><div class="reservation-month-nav"><button id="reservation-month-prev" type="button" aria-label="Previous month" ${canGoBack?'':'disabled'} onclick="shiftReservationMonth(-1)">‹</button><strong>${monthLabel}</strong><button id="reservation-month-next" type="button" aria-label="Next month" onclick="shiftReservationMonth(1)">›</button></div></div>
      <div class="reservation-calendar-weekdays" aria-hidden="true">${weekdays.map((name,index)=>`<span aria-label="${name}">${['S','M','T','W','T','F','S'][index]}</span>`).join('')}</div>
      <div class="reservation-calendar-grid">${cells.join('')}</div>
      ${availableDateCount===0 ? `<p class="reservation-month-empty">${emptyMessage}</p>` : ''}
      <div class="reservation-calendar-key"><span><i class="available" aria-hidden="true"></i>Available</span><span><i class="unavailable" aria-hidden="true"></i>${reservationAvailabilityDataReady()?'Fully booked':'Unavailable'}</span></div>
    </section>`;
}
function reservationTimeOptionsHtml(options,placeholder,selected=''){
  return `<option value="">${placeholder}</option>${options.map(minutes=>{
    const value = reservationClockValue(minutes);
    return `<option value="${value}" ${value===selected?'selected':''}>${formatTime12(value)}</option>`;
  }).join('')}`;
}
function renderReservationPicker(){
  ensureReservationPickerState();
  const state = RESERVATION_PICKER;
  const starts = state.date ? reservationStartMinutes(state.roomId,state.date) : [];
  const ends = state.start ? reservationEndMinutes(state.roomId,state.date,state.start) : [];
  const endValues = ends.map(reservationClockValue);
  return `
    <div class="reservation-picker-layout">
      ${renderReservationCalendar()}
      <section class="reservation-times-panel" aria-labelledby="reservation-times-title">
        <div class="reservation-times-head"><span class="eyebrow">OPEN SLOTS</span><h3 id="reservation-times-title"><p>Times are in Manila time, in 1-minute steps. End times stop at the next class or reservation.</p></div>
        ${state.date ? `<div class="reservation-selected-date">${icon('calendar')}<span>${reservationDateLabel(state.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</span></div>
          <div class="reservation-time-fields">
            <div class="field"><label for="reservation-start">Starts at</label><select id="reservation-start" required onchange="setReservationStart(this.value)">${reservationTimeOptionsHtml(starts,'Choose start time',state.start)}</select></div>
            <div class="field"><label for="reservation-end">Ends at</label><select id="reservation-end" required ${state.start?'':'disabled'} onchange="setReservationEnd(this.value)">${reservationTimeOptionsHtml(ends,'Choose end time',state.end)}</select></div>
          </div>
          ${state.start && endValues.length===0 ? `<p class="reservation-no-times">No time remains after this start. Choose another start time.</p>` : ''}`
          : `<div class="reservation-time-empty">${icon('clock')}<span>${reservationAvailabilityDataReady() ? 'Pick an available date to see its open start and end times.' : 'Room availability could not be loaded. Reconnect and reload to choose an open date.'}</span></div>`}
      </section>
    </div>
    <input type="hidden" id="reservation-date" value="${escapeAttr(state.date)}">`;
}
function updateReservationPicker(focusId=''){
  const picker = document.getElementById('reservation-picker');
  if(picker) picker.innerHTML = renderReservationPicker();
  const submit = document.getElementById('reservation-submit');
  if(submit) submit.disabled = !(RESERVATION_PICKER.roomId && RESERVATION_PICKER.date && RESERVATION_PICKER.start && RESERVATION_PICKER.end);
  const message = document.getElementById('reservation-message');
  if(message) message.innerHTML = '';
  if(focusId){
    const target = focusId.startsWith('[') ? document.querySelector(focusId) : document.getElementById(focusId);
    target?.focus();
  }
}
function setReservationRoom(roomId){
  RESERVATION_PICKER.roomId = String(roomId || '');
  RESERVATION_PICKER.date = '';
  RESERVATION_PICKER.start = '';
  RESERVATION_PICKER.end = '';
  updateReservationPicker();
}
function shiftReservationMonth(amount){
  const [year,month] = RESERVATION_PICKER.month.split('-').map(Number);
  const next = new Date(Date.UTC(year,month-1+amount,1));
  RESERVATION_PICKER.month = next.toISOString().slice(0,7);
  RESERVATION_PICKER.date = '';
  RESERVATION_PICKER.start = '';
  RESERVATION_PICKER.end = '';
  updateReservationPicker(amount < 0 ? 'reservation-month-prev' : 'reservation-month-next');
}
function selectReservationDate(date){
  RESERVATION_PICKER.date = date;
  RESERVATION_PICKER.month = date.slice(0,7);
  RESERVATION_PICKER.start = '';
  RESERVATION_PICKER.end = '';
  updateReservationPicker(`[data-date="${date}"]`);
}
function setReservationStart(value){
  RESERVATION_PICKER.start = String(value || '');
  RESERVATION_PICKER.end = '';
  updateReservationPicker('reservation-start');
}
function setReservationEnd(value){
  RESERVATION_PICKER.end = String(value || '');
  updateReservationPicker('reservation-end');
}

function renderTeacherReservations(){
  ensureReservationPickerState();
const myReservations = RESERVATIONS.filter(r =>
  String(r.teacher_id) === String(CURRENT_USER.id) &&
  ['pending', 'approved'].includes(r.status) &&
  r.type !== 'walk-in' &&
  r.end_time > manilaNow().full &&
  (r.status !== 'approved' || !isCheckedInTo(r))
);
  return `
    <div class="teacher-reservations-page">
      <div class="page-head reservation-page-head"><div><span class="eyebrow">CLASSROOM BOOKING</span><h2>Reservations</h2><p>Choose an open date and time for a room.</p></div></div>

      <section class="card reservation-create-card">
        <form class="reservation-create-form" onsubmit="event.preventDefault();createReservation()">
          <div class="field reservation-room-field">
            <label for="reservation-room">Room</label>
            <select id="reservation-room" ${ROOMS.length?'':'disabled'} onchange="setReservationRoom(this.value)">
              ${ROOMS.length ? ROOMS.map(r => `<option value="${escapeAttr(r.id)}" ${String(r.id)===String(RESERVATION_PICKER.roomId)?'selected':''}>${escapeAttr(r.name)} — ${escapeAttr([r.building,r.floor].filter(Boolean).join(' · '))}</option>`).join('') : '<option value="">No rooms are available</option>'}
            </select>
          </div>
          <div id="reservation-picker">${renderReservationPicker()}</div>
          <button class="btn-sm primary reservation-submit" id="reservation-submit" type="submit" ${RESERVATION_PICKER.roomId && RESERVATION_PICKER.date && RESERVATION_PICKER.start && RESERVATION_PICKER.end?'':'disabled'}>${icon('calendar')}Reserve room</button>
        </form>
      </section>

      <div id="reservation-message"></div>

      <div id="my-reservations-section" class="page-head reservation-list-head"><div><h2>My Reservations</h2><p>Your submitted classroom reservations.</p></div></div>
      <p class="hint reservation-scan-note">Once you've reserved a room, scan its QR code at your scheduled time to check in. <a onclick="goTab('scan')">Scan QR</a></p>

      <div id="reservation-list" class="card">
        ${myReservations.length === 0
          ? `<div class="empty">No reservations yet.</div>`
          : `<div class="reservation-list">${myReservations
              .map(r => `
                <article class="reservation-item">
                  <div class="row-between"><strong class="reservation-title">${escapeAttr(r.room_name)}</strong></div>
                  <div class="reservation-meta">${new Date(r.start_time).toLocaleString()} — ${new Date(r.end_time).toLocaleTimeString()}</div>
                  <div class="action-row">
                    ${(r.status === 'pending' || r.status === 'approved')
                      ? `<button class="btn-sm danger" onclick="cancelReservation(${r.id})">${icon('close')}Cancel reservation</button>`
                      : ''}
                  </div>
                </article>
              `).join('')}</div>`
        }
      </div>
    </div>
  `;
}
async function createReservation(){
  const roomInput = document.getElementById('reservation-room');
  const dateInput = document.getElementById('reservation-date');
  const startInput = document.getElementById('reservation-start');
  const endInput = document.getElementById('reservation-end');
  const roomId = roomInput?.value || '';
  const date = dateInput?.value || '';
  const start = startInput?.value || '';
  const end = endInput?.value || '';

  if(!roomId || !date || !start || !end){
    const message = !roomId ? 'Choose a room to continue.' : !date ? 'Choose an available date to continue.' : !start ? 'Choose an available start time.' : 'Choose an available end time.';
    setInlineMessage('reservation-message','warn',message);
    const target = !roomId ? roomInput : !date ? document.getElementById('reservation-calendar-title') : !start ? startInput : endInput;
    target?.focus();
    return;
  }

  const availableStarts = reservationStartMinutes(roomId,date).map(reservationClockValue);
  const availableEnds = reservationEndMinutes(roomId,date,start).map(reservationClockValue);
  if(!availableStarts.includes(start) || !availableEnds.includes(end)){
    RESERVATION_PICKER.start = '';
    RESERVATION_PICKER.end = '';
    updateReservationPicker('reservation-start');
    setInlineMessage('reservation-message','warn','That time is no longer open. Choose from the updated availability.');
    return;
  }

  const startTime = `${date} ${start}:00`;
  const endTime = `${date} ${end}:00`;
  if(reservationClockMinutes(end) <= reservationClockMinutes(start)){
    setInlineMessage('reservation-message','warn','The end time must be later than the start time.');
    endInput?.focus();
    return;
  }
  try{
    const response = await apiFetch(API_BASE + '/api/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room_id: roomId, teacher_id: CURRENT_USER.id, start_time: startTime, end_time: endTime })
    });
    const data = await response.json();
    if(!response.ok){
      await Promise.all([loadReservationsFromServer(),loadSchedulesFromServer()]);
      updateReservationPicker();
      if(data.scheduleConflict){
        setInlineMessage('reservation-message', 'warn', `This room has a fixed class at ${formatTime12(data.schedule_start)} – ${formatTime12(data.schedule_end)}${data.label ? ` (${escapeAttr(data.label)})` : ''}. Choose another open time or room.`);
      }else{
        setInlineMessage('reservation-message', 'warn', data.error || 'That room is already reserved during this time.');
      }
      return;
    }
    await loadReservationsFromServer();
    RESERVATION_PICKER.date = '';
    RESERVATION_PICKER.start = '';
    RESERVATION_PICKER.end = '';
    notifyUpdate('Your reservation is confirmed.', 'success', 'Reservation confirmed');
  }catch(error){
    console.error('CREATE RESERVATION ERROR:', error);
    setInlineMessage('reservation-message', 'err', 'Cannot connect to the server.');
  }
}
function cancelReservation(reservationId){
  const reservation = RESERVATIONS.find(item => Number(item.id) === Number(reservationId));
  if(!reservation || (CURRENT_USER.role !== 'admin' && reservation.teacher_id !== CURRENT_USER.id)){
    queueToast('This reservation can no longer be changed.', 'error', 'Unable to cancel');
    render();
    return;
  }
  requestConfirmation({
    title:'Cancel this reservation?',
    message:`${reservation.room_name} will be released for other users.`,
    actionLabel:'Cancel reservation'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/reservations/${reservationId}/cancel`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: CURRENT_USER.id, role: CURRENT_USER.role })
      });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to cancel reservation.', 'error', 'Unable to cancel');
        render();
        return;
      }
      await loadReservationsFromServer();
      notifyUpdate('The room has been released.', 'success', 'Reservation cancelled');
    }catch(error){
      console.error('CANCEL RESERVATION ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to cancel');
      render();
    }
  });
}

/* ----- followers ----- */
function renderTeacherFollowers(){
  const requests = FOLLOWS.filter(f => f.teacher_id === CURRENT_USER.id && f.status === 'pending');
  const followers = FOLLOWS.filter(f => f.teacher_id === CURRENT_USER.id && f.status === 'accepted');
  return `
    <div class="page-head"><h2>Followers</h2><p>Manage students who want to follow you.</p></div>
    <div class="card teacher-directory">
      ${requests.length === 0 ? `<div class="empty">No follower requests yet.</div>` : requests.map(f => `
        <div class="teacher-list-item">
          <div class="person-row" style="cursor:pointer;" onclick="openPersonModal(${f.student_id})">${userAvatar(SERVER_USERS.find(user => String(user.id) === String(f.student_id)) || { name:f.student_name })}<div><div class="person-name">${f.student_name}</div><div class="person-sub">Wants to follow you</div></div></div>
          <div class="action-row"><button class="btn-sm primary" onclick="approveFollow(${f.id})">${icon('check')}Approve</button><button class="btn-sm danger" onclick="rejectFollow(${f.id})">${icon('close')}Reject</button></div>
        </div>`).join('')}
    </div>
    <div class="page-head" style="margin-top:26px;"><h3 style="font-size:16px;">Your followers</h3></div>
    <div class="card teacher-directory">
      ${followers.length === 0 ? `<div class="empty">No one is following you yet.</div>` : followers.map(f => `
        <div class="teacher-list-item">
          <div class="person-row" style="cursor:pointer;" onclick="openPersonModal(${f.student_id})">${userAvatar(SERVER_USERS.find(user => String(user.id) === String(f.student_id)) || { name:f.student_name })}<div><div class="person-name">${f.student_name}</div><div class="person-sub">Following you</div></div></div>
          <div class="action-row" style="justify-content:flex-end;">
            <button class="btn-sm" onclick="openPersonModal(${f.student_id})">${icon('info')}View info</button>
            <button class="btn-sm danger" onclick="rejectFollow(${f.id})">${icon('trash')}Remove</button>
          </div>
        </div>`).join('')}
    </div>`;
}
async function approveFollow(followId){
  try{
    const response = await apiFetch(`${API_BASE}/api/follows/${followId}/approve`, { method: 'PUT' });
    const data = await response.json();
    if(!response.ok){
      queueToast(data.error || 'Failed to approve follow request.', 'error', 'Unable to approve');
      render();
      return;
    }
    await loadFollowsFromServer();
    notifyUpdate('The student can now see your room status.', 'success', 'Follower approved');
  }catch(error){
    console.error('APPROVE FOLLOW ERROR:', error);
    queueToast('Cannot connect to the server.', 'error', 'Unable to approve');
    render();
  }
}
async function rejectFollow(followId){
  try{
    const response = await apiFetch(`${API_BASE}/api/follows/${followId}/reject`, { method: 'PUT' });
    const data = await response.json();
    if(!response.ok){
      queueToast(data.error || 'Failed to reject follow request.', 'error', 'Unable to decline');
      render();
      return;
    }
    await loadFollowsFromServer();
    notifyUpdate('The follow request was declined.', 'success', 'Request declined');
  }catch(error){
    console.error('REJECT FOLLOW ERROR:', error);
    queueToast('Cannot connect to the server.', 'error', 'Unable to decline');
    render();
  }
}

/* ----- QR scan / check-in ----- */
function renderTeacherScan(){
  const mine = myOccupiedRoom();
  return `
  <div class="page-head"><h2>Scan Room QR</h2><p>Scan the code on the classroom door to check in — scan it again to check out.</p></div>
  <p class="hint" style="margin-bottom:14px;">Even if a room has a fixed class scheduled, you can still check in — scan its QR, enter your time, then choose "Room's empty, check in instead."</p>
  ${VIEW.notice ? `<div class="msg-banner ${VIEW.notice.type}">${VIEW.notice.text}</div>` : ''}
  <div class="card">
    <div id="scanner-area">
      ${SCAN.active ? `
        <div class="scan-video-wrap">
          <video id="scan-video" autoplay playsinline muted></video>
          <div class="scan-frame"></div>
        </div>
        <button class="btn-sm" onclick="stopScanner(); render();">${icon('close')}Stop camera</button>
      ` : `
        <button class="btn-sm primary" onclick="beginScanner()">${icon('camera')}Open camera to scan</button>
      `}
    </div>
    <div style="margin-top:18px;padding-top:18px;border-top:1px solid var(--border);">
      <p class="hint" style="margin-bottom:8px;">No camera access? Search for the room instead.</p>
      <div class="field" style="max-width:340px;margin-bottom:10px;">
        <input placeholder="Search room by name" value="${VIEW.scanRoomQ||''}" oninput="setScanRoomQ(this.value, this.selectionStart)"/>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
        ${(() => {
          const q = (VIEW.scanRoomQ||'').toLowerCase();
          const matches = ROOMS.filter(r => r.name.toLowerCase().includes(q));
          if(matches.length===0) return `<p class="hint">No rooms match your search.</p>`;
          return matches.map(r => `
            <button type="button" class="btn-sm" style="text-align:left;" onclick="manualScanRoom('${r.room_code}')">
              ${r.name}<span class="hint" style="margin-left:6px;">${[r.building, r.floor].filter(Boolean).join(' · ')}</span>
            </button>
          `).join('');
        })()}
      </div>
    </div>
  </div>
  ${mine ? `<p class="hint">Currently checked into <strong>${mine.name}</strong>.</p>` : ''}
  `;
}
function setScanRoomQ(v, pos){
  VIEW.scanRoomQ = v;
  render();
  const input = document.querySelector('#scanner-area')?.parentElement.querySelector('.field input');
  if(input){ input.focus(); input.setSelectionRange(pos, pos); }
}
function manualScanRoom(roomCode){
  handleScannedCode('CRS-ROOM-' + roomCode);
}
function beginScanner(){ SCAN.active = true; VIEW.notice=null; render(); }
async function setupCameraIfNeeded(){
  if(SCAN.stream) return;
  try{
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'environment' } });
    SCAN.stream = stream;
    const video = document.getElementById('scan-video');
    if(!video) return;
    video.srcObject = stream;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    function tick(){
      if(!SCAN.active) return;
      if(video.readyState === video.HAVE_ENOUGH_DATA){
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        const imgData = ctx.getImageData(0,0,canvas.width,canvas.height);
        const code = typeof jsQR!=='undefined' ? jsQR(imgData.data, imgData.width, imgData.height) : null;
        if(code && code.data){ handleScannedCode(code.data); return; }
      }
      SCAN.raf = requestAnimationFrame(tick);
    }
    SCAN.raf = requestAnimationFrame(tick);
  }catch(e){
    SCAN.active = false;
    VIEW.notice = { type:'warn', text:"Couldn't reach the camera in this environment. Use the manual code entry below instead." };
    render();
  }
}
function stopScanner(){
  SCAN.active = false;
  if(SCAN.raf) cancelAnimationFrame(SCAN.raf);
  if(SCAN.stream){ SCAN.stream.getTracks().forEach(t=>t.stop()); SCAN.stream=null; }
}
async function handleScannedCode(data){
  stopScanner();
  const match = /^CRS-ROOM-(.+)$/.exec((data || '').trim());
  if(!match){
    VIEW.notice = { type:'err', text:'That code is not a recognized room QR.' };
    render();
    return;
  }

  await loadRoomsFromServer();
  const room = ROOMS.find(item => String(item.room_code) === String(match[1]));
  if(!room){
    VIEW.notice = { type:'err', text:'That room no longer exists.' };
    render();
    return;
  }

  try{
    if(room.status === 'occupied' && String(room.teacher_id) === String(CURRENT_USER.id)){
      const response = await apiFetch(`${API_BASE}/api/rooms/${room.id}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teacher_id: CURRENT_USER.id })
      });
      const result = await response.json();
      if(!response.ok){
        VIEW.notice = { type:'err', text: result.error || 'Failed to check out.' };
        render();
        return;
      }
      VIEW.notice = { type:'ok', text:`Checked out of ${room.name}.` };
    }else if(room.status === 'occupied'){
      VIEW.notice = { type:'err', text:`${room.name} is currently occupied by another teacher.` };
      render();
      return;
    }else{
      await attemptCheckin(room, null, false);
      return;
    }

    await loadRoomsFromServer();
    VIEW.tab = 'scan';
    persistWorkspace();
    render();
  }catch(error){
    console.error('CHECK-IN/OUT ERROR:', error);
    VIEW.notice = { type:'err', text:'Cannot connect to the server.' };
    render();
  }
}
async function attemptCheckin(room, endTime, force){
  try{
    const response = await apiFetch(`${API_BASE}/api/rooms/${room.id}/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teacher_id: CURRENT_USER.id, end_time: endTime, force })
    });
    const result = await response.json();

    if(response.status === 422 && result.needsTime){
      openCheckinTimeModal(room);
      return;
    }

    if(response.status === 409 && result.scheduleConflict){
      requestConfirmation({
        title:`This room has a fixed sched at ${formatTime12(result.schedule_start)} – ${formatTime12(result.schedule_end)}`,
        message: result.label ? `${result.label}. If nobody is actually using the room, you can check in instead.` : `If nobody is actually using the room, you can check in instead.`,
        actionLabel:"Room's empty, check in instead",
        tone:'primary'
      }, () => attemptCheckin(room, endTime, true));
      return;
    }

    if(!response.ok){
      VIEW.notice = { type:'err', text: result.error || 'Failed to check in.' };
      render();
      return;
    }

    VIEW.notice = { type:'ok', text:`Checked in to ${room.name}.` };
    await loadRoomsFromServer();
    await loadReservationsFromServer();
    VIEW.tab = 'scan';
    persistWorkspace();
    render();
  }catch(error){
    console.error('CHECK-IN ERROR:', error);
    VIEW.notice = { type:'err', text:'Cannot connect to the server.' };
    render();
  }
}
function openCheckinTimeModal(room){
  VIEW.checkinModal = { roomId: room.id, roomName: room.name };
  render();
}
function closeCheckinTimeModal(){ VIEW.checkinModal = null; render(); }
function renderCheckinTimeModal(){
  const m = VIEW.checkinModal;
  if(!m) return '';
  return `
  <div class="modal-bg" onclick="if(event.target===this)closeCheckinTimeModal()">
    <div class="modal confirm-card" style="max-width:380px;">
      <h3>Check in to ${m.roomName}</h3>
      <p class="hint" style="margin-bottom:14px;">You're checking in now. Until what time will you use this room?</p>
      <div class="field"><label>End time</label><input type="time" id="checkin-end"></div>
      <div id="checkin-message" aria-live="polite"></div>
      <div class="confirm-actions">
        <button class="btn-sm" type="button" onclick="closeCheckinTimeModal()">Cancel</button>
        <button class="btn-sm primary" type="button" onclick="submitCheckinTime()">${icon('check')}Check in</button>
      </div>
    </div>
  </div>`;
}
async function submitCheckinTime(){
  const m = VIEW.checkinModal;
  const value = document.getElementById('checkin-end').value;
  if(!value){
    setInlineMessage('checkin-message', 'err', 'Please enter an end time.');
    return;
  }
  const room = ROOMS.find(r => r.id === m.roomId);
  VIEW.checkinModal = null;
  render();
  if(room) await attemptCheckin(room, value, false);
}

/* ===================== STUDENT ===================== */
function renderStudent(){
  if(VIEW.tab==='rooms') return renderStudentRooms();
  if(VIEW.tab==='search') return renderStudentSearch();
  if(VIEW.tab==='activity') return renderStudentActivity();
  return renderStudentFollows();
}
function renderStudentActivity(){
  const myId = String(CURRENT_USER.id);
  const followedIds = FOLLOWS
    .filter(f => String(f.student_id) === myId && f.status === 'accepted')
    .map(f => String(f.teacher_id));
  const logs = ACTIVITY_LOGS.filter(l => followedIds.includes(String(l.teacher_id)));
  return `
  <div class="page-head"><h2>Teacher Logs</h2><p>Check-in and check-out history of teachers you follow.</p></div>
  <div class="card table-card">
    ${logs.length===0 ? `<div class="empty">No activity yet from the teachers you follow.</div>` : `
    <table class="responsive-table report-table">
      <thead><tr><th>When</th><th>Teacher</th><th>Room</th><th>Action</th></tr></thead>
      <tbody>
        ${logs.map(l=>`
          <tr>
            <td data-label="When">${new Date(l.timestamp).toLocaleString()}</td>
            <td data-label="Teacher">${l.teacher_name}</td>
            <td data-label="Room">${l.room_name}</td>
            <td data-label="Action"><span class="badge ${l.action==='check-in'?'occupied':'vacant'}">${l.action==='check-in'?'Checked in':'Checked out'}</span></td>
          </tr>
        `).join('')}
      </tbody>
    </table>`}
  </div>`;
}
function renderStudentRooms(){
  const vacant = ROOMS.filter(r => r.status !== 'occupied');
  const occupied = ROOMS.filter(r => r.status === 'occupied');
  return `
  <div class="page-head"><h2>Rooms</h2><p>See which rooms are free right now.</p></div>

  <div class="overview" aria-label="Room summary">
    <div class="overview-item"><span class="overview-label">All rooms</span><strong class="overview-value">${ROOMS.length}</strong></div>
    <div class="overview-item available"><span class="overview-label">Available</span><strong class="overview-value">${vacant.length}</strong></div>
    <div class="overview-item in-use"><span class="overview-label">In use</span><strong class="overview-value">${occupied.length}</strong></div>
  </div>

  <div class="page-head"><h3 style="font-size:16px;">Vacant rooms</h3></div>
  <div class="room-list">
    ${vacant.length === 0 ? `<div class="empty">No vacant rooms right now.</div>` : vacant.map(r => {
      const scheduled = isRoomFixedScheduledNow(r.id);
      return `
      <div class="room-item">
        <div class="row-between">
          <div class="rname">${r.name}</div>
          <span class="badge" style="${scheduled ? 'background:#E2E2E2;color:#545454;' : 'background:var(--vacant-bg);color:var(--vacant);'}">${scheduled ? 'Scheduled now' : 'Vacant'}</span>
        </div>
        <div class="rloc">${[r.building, r.floor].filter(Boolean).join(' · ')}</div>
      </div>`;
    }).join('')}
  </div>

  <div class="page-head" style="margin-top:26px;"><h3 style="font-size:16px;">Occupied rooms</h3></div>
  <div class="room-list">
    ${occupied.length === 0 ? `<div class="empty">No occupied rooms right now.</div>` : occupied.map(r => `
      <div class="room-item">
        <div class="row-between">
          <div class="rname">${r.name}</div>
          <span class="badge occupied">Occupied</span>
        </div>
        <div class="rloc">${[r.building, r.floor].filter(Boolean).join(' · ')}</div>
      </div>
    `).join('')}
  </div>`;
}
function renderStudentSearch(){
  const q = (VIEW.searchQ||'').toLowerCase();
  const allTeachers = SERVER_USERS.filter(u => String(u.role).toLowerCase() === 'teacher');
  const teachers = allTeachers.filter(u => String(u.name).toLowerCase().includes(q));
  return `
  <div class="page-head"><h2>Follow Teachers</h2><p>Browse the teacher directory and follow the people you want to track.</p></div>
  <div class="field search-field" style="max-width:340px;margin-bottom:20px;">
    <input placeholder="Search teacher by name" value="${VIEW.searchQ||''}" oninput="setSearchQ(this.value, this.selectionStart)"/>
  </div>
  <div class="card teacher-directory">
    <div class="teacher-directory-head">
      <h3>Teacher directory</h3>
      <span class="teacher-count">${teachers.length} ${teachers.length===1?'teacher':'teachers'}</span>
    </div>
    ${!DATA_STATUS.users
      ? `<div class="empty" style="border:0;border-radius:0;">The teacher directory could not be loaded. Refresh when the server is available.</div>`
      : teachers.length===0
        ? `<div class="empty" style="border:0;border-radius:0;">${allTeachers.length===0 ? 'No teacher accounts are registered yet.' : 'No teachers match your search yet.'}</div>`
        : teachers.map(t=>{
            const f = FOLLOWS.find(x => x.student_id === CURRENT_USER.id && x.teacher_id === t.id);
            let action;
            if(!f) action = `<button class="btn-sm primary" onclick="followTeacher('${t.username}')">${icon('follow')}Follow</button>`;
            else if(f.status==='pending') action = `<span class="badge pending">Requested</span>`;
            else if(f.status==='accepted') action = `<button class="btn-sm danger" onclick="unfollowTeacher(${t.id})">${icon('close')}Unfollow</button>`;
            else action = `<button class="btn-sm" onclick="followTeacher('${t.username}')">${icon('follow')}Request again</button>`;
            return `
            <div class="teacher-list-item">
              <div class="person-row" style="cursor:pointer;" onclick="openPersonModal(${t.id})">
                ${userAvatar(t)}
                <div>
                  <div class="person-name">${t.name}</div>
                  <div class="person-sub">Teacher · @${t.username}</div>
                </div>
              </div>
              <div class="action-row">
                <button class="btn-sm" onclick="openPersonModal(${t.id})">${icon('info')}View info</button>
                ${action}
              </div>
            </div>`;
          }).join('')}
  </div>
  `;
}
function setSearchQ(v, pos){
  VIEW.searchQ = v;
  persistWorkspace();
  render();
  const input = document.querySelector('.field input');
  if(input){
    input.focus();
    input.setSelectionRange(pos, pos);
  }
}
function unfollowTeacher(teacherId){
  const follow = FOLLOWS.find(f => f.student_id === CURRENT_USER.id && f.teacher_id === teacherId);
  if(!follow) return;

  requestConfirmation({
    title:'Unfollow this teacher?',
    message:`You'll no longer see ${follow.teacher_name}'s room status.`,
    actionLabel:'Unfollow'
  }, async () => {
    try{
      const response = await apiFetch(`${API_BASE}/api/follows/${follow.id}`, { method: 'DELETE' });
      const data = await response.json();
      if(!response.ok){
        queueToast(data.error || 'Failed to unfollow.', 'error', 'Unable to unfollow');
        render();
        return;
      }
      await loadFollowsFromServer();
      notifyUpdate(`You unfollowed ${follow.teacher_name}.`, 'success', 'Unfollowed');
    }catch(error){
      console.error('UNFOLLOW ERROR:', error);
      queueToast('Cannot connect to the server.', 'error', 'Unable to unfollow');
      render();
    }
  });
}
async function followTeacher(teacherUsername){
  const teacher = SERVER_USERS.find(u => u.username === teacherUsername);

  if(!teacher){
    queueToast('This teacher account is no longer available.', 'error', 'Unable to follow');
    render();
    return;
  }

  try{
    const response = await apiFetch(API_BASE + '/api/follows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: CURRENT_USER.id, teacher_id: teacher.id })
    });
    const data = await response.json();
    if(!response.ok){
      queueToast(data.error || 'Failed to send follow request.', 'error', 'Unable to follow');
      render();
      return;
    }
    await loadFollowsFromServer();
    notifyUpdate(`Your follow request for ${teacher.name} is pending approval.`, 'success', 'Request sent');
  }catch(error){
    console.error('FOLLOW ERROR:', error);
    queueToast('Cannot connect to the server.', 'error', 'Unable to follow');
    render();
  }
}
function renderStudentFollows(){
  const mine = FOLLOWS.filter(f => f.student_id === CURRENT_USER.id);

  if(mine.length === 0) return `
    <div class="page-head">
      <h2>My Follows</h2>
      <p>Teachers you're tracking.</p>
    </div>

    <div class="empty">
      You're not following any teacher yet.
      Go to Find Teachers to send a request.
    </div>
  `;

  return `
    <div class="page-head">
      <h2>Track Teachers</h2>
      <p>Live room status for teachers you follow.</p>
    </div>

    ${mine.map(f => {
      if(f.status === 'pending') return `
        <div class="status-card">
          <div class="status-strip pending"></div>
          <div class="status-body">
            <div class="row-between">
              <h3 style="font-size:15.5px;">${f.teacher_name}</h3>
              <span class="badge pending">Waiting for approval</span>
            </div>
          </div>
        </div>
      `;

      if(f.status === 'rejected') return `
        <div class="status-card">
          <div class="status-strip occupied"></div>
          <div class="status-body">
            <div class="row-between">
              <h3 style="font-size:15.5px;">${f.teacher_name}</h3>
              <span class="badge occupied">Request declined</span>
            </div>
          </div>
        </div>
      `;

      const room = ROOMS.find(r => r.teacher_id === f.teacher_id && r.status === 'occupied');

      if(room) return `
        <div class="status-card">
          <div class="status-strip occupied"></div>
          <div class="status-body">
            <div class="row-between">
              <div>
                <h3 style="font-size:15.5px;">${f.teacher_name}</h3>
                <p class="hint" style="margin-top:3px;">${room.name} · ${room.building}</p>
              </div>
              <span class="badge occupied">In a room</span>
            </div>
          </div>
        </div>
      `;

      return `
        <div class="status-card">
          <div class="status-strip vacant"></div>
          <div class="status-body">
            <div class="row-between">
              <h3 style="font-size:15.5px;">${f.teacher_name}</h3>
              <span class="badge vacant">Not in a room</span>
            </div>
          </div>
        </div>
      `;
    }).join('')}
  `;
}

/* ===================== DASHBOARDS (admin / teacher / student) ===================== */

/* ---------- helpers ---------- */
function greetingNow(){
  const h = Number(manilaNow().time.slice(0,2));
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
function todayLabel(){
  return new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',weekday:'long',month:'long',day:'numeric'}).format(new Date());
}
function logTime(ts){
  const d = new Date(ts);
  if(isNaN(d)) return timeAgo(ts);
  return timeAgo(ts) + ' · ' + d.toLocaleString([], {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
}
function dayLabel(dateStr){
  const today = manilaNow().date;
  const t = new Date(today + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + 1);
  const tomorrow = t.toISOString().slice(0,10);
  if(dateStr === today) return 'Today';
  if(dateStr === tomorrow) return 'Tomorrow';
  return new Date(dateStr + 'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',weekday:'short',month:'short',day:'numeric'});
}
function welcomeBanner({eyebrow, title, subtitle, ic, primary, secondary}){
  return `
    <div class="welcome-banner hero">
      <div class="hero-text">
        <div class="hero-eyebrow">${eyebrow}</div>
        <h2>${title}</h2>
        <p>${subtitle}</p>
        ${primary || secondary ? `<div class="hero-actions">
          ${primary ? `<button class="hero-btn" onclick="${primary.go}">${primary.label}</button>` : ''}
          ${secondary ? `<button class="hero-link" onclick="${secondary.go}">${secondary.label}</button>` : ''}
        </div>` : ''}
      </div>
      <div class="hero-icon" style="color:#fff;">${icon(ic)}</div>
    </div>`;
}
function statCard({color, ic, label, value, sub='', go, valueStyle='', labelFirst=false}){
  const labelHtml = labelFirst
    ? `<div class="label" style="margin:0 0 6px; font-size:13px; font-weight:600; color:var(--ink-soft);">${label}</div>`
    : `<div class="label">${label}</div>`;
  const valueHtml = `<div class="value" style="${valueStyle}">${value}</div>`;
  return `
    <div class="stat-card c-${color}${go ? '' : ' is-static'}"${go ? ` style="cursor:pointer;" onclick="${go}"` : ''}>
      <div class="stat-icon ${color}">${icon(ic)}</div>
      <div class="stat-content">
        ${labelFirst ? labelHtml + valueHtml : valueHtml + labelHtml}
        ${sub ? `<div class="sub">${sub}</div>` : ''}
      </div>
    </div>`;
}
function cardHead(title, sub, right=''){
  return `<div class="card-head"><h3>${title}</h3>${right}</div>${sub ? `<p class="card-sub">${sub}</p>` : ''}`;
}
function cardLink(label, go){
  return `<button class="card-link" onclick="${go}">${label}</button>`;
}
function itemBox({title, sub='', lead='', right='', go=''}){
  return `
    <div class="item-box"${go ? ` style="cursor:pointer;" onclick="${go}"` : ''}>
      ${lead ? `<div class="item-lead">${lead}</div>` : ''}
      <div class="item-main"><div class="item-title">${title}</div>${sub ? `<div class="item-sub">${sub}</div>` : ''}</div>
      ${right}
    </div>`;
}
function arrowBtn(){ return `<span class="item-arrow">${icon('arrowRight')}</span>`; }
function pill(kind, text){ return `<span class="status-pill ${kind}"><span class="dot"></span>${text}</span>`; }
function emptyNote(text){ return `<p style="color:var(--ink-soft); text-align:center; padding:20px 10px;">${text}</p>`; }
function avatarBig(user, size=48){
  const photo = user && user.profile_image;
  const style = `width:${size}px;height:${size}px;font-size:${Math.round(size*.38)}px;` + (photo ? '' : 'background:#EEF2FF;color:var(--forest);');
  return `<div class="avatar${photo ? ' has-photo' : ''}" style="${style}">${photo ? `<img src="${photo}" alt="${escapeAttr(user.name)}">` : initials(user && user.name)}</div>`;
}
function activityTimeline(logs, emptyText){
  if(logs.length === 0) return `<p class="hint">${emptyText}</p>`;
  return `<div class="timeline">${logs.map(l => `
    <div class="timeline-item">
      <div class="timeline-dot ${l.action === 'check-in' ? 'in' : 'out'}">${icon(l.action === 'check-in' ? 'check' : 'arrowRight')}</div>
      <div class="timeline-content">
        <div class="timeline-title"><strong>${l.teacher_name}</strong> ${l.action === 'check-in' ? 'checked into' : 'left'} <strong>${l.room_name}</strong></div>
        <div class="timeline-time">${logTime(l.timestamp)}</div>
      </div>
    </div>`).join('')}</div>`;
}

/* ---------- ADMIN ---------- */
function renderAdminDashboard(){
  const total = ROOMS.length;
  const occupiedRooms = ROOMS.filter(r => r.status === 'occupied');
  const occupied = occupiedRooms.length;
  const vacant = ROOMS.filter(r => r.status === 'vacant').length;
  const pct = total === 0 ? 0 : Math.round((occupied / total) * 100);
  const teacherName = id => (SERVER_USERS.find(u => String(u.id) === String(id)) || {}).name || 'Teacher';
  const recentLogs = ACTIVITY_LOGS.slice(0, 5);
  const pending = PENDING_TEACHERS.length;

  return `
  <div class="admin-dashboard">
    ${welcomeBanner({
      eyebrow: todayLabel().toUpperCase(),
      title: `${greetingNow()}, ${CURRENT_USER.name}.`,
      subtitle: `Here's what's happening on campus right now.`,
      ic: 'building',
      primary: { label: pending > 0 ? 'Review approvals' : 'Manage rooms', go: pending > 0 ? "goTab('approvals')" : "goTab('rooms')" },
      secondary: { label: 'View reports', go: "goTab('reports')" }
    })}

    <div class="stat-grid">
      ${statCard({color:'orange', ic:'clock', label:'Pending approvals', value:pending, sub: pending === 0 ? 'Nothing to review' : 'Teacher sign-ups to review', go:"goTab('approvals')"})}
      ${statCard({color:'green', ic:'check', label:'Available now', value:vacant, sub:`of ${total} room${total === 1 ? '' : 's'}`, go:'goToVacantRooms()'})}
      ${statCard({color:'red', ic:'door', label:'Occupied now', value:occupied, sub: occupied === 0 ? 'All rooms are free' : 'Rooms in use', go:'goToOccupiedRooms()'})}
    </div>

    <div class="dash-grid">
      <div class="dash-col">
        <div class="card">
          ${cardHead('Campus occupancy', 'Live room usage across campus.', pill('vacant', 'Live data'))}
          <div class="donut-wrap">
            <div class="donut" style="background: conic-gradient(var(--occupied) 0% ${pct}%, var(--vacant) ${pct}% 100%);">
              <div class="donut-inner"><strong>${pct}%</strong><span>Occupied</span></div>
            </div>
            <div class="legend">
              <div class="legend-item"><div class="legend-dot" style="background:var(--occupied);"></div> Occupied rooms (${occupied})</div>
              <div class="legend-item"><div class="legend-dot" style="background:var(--vacant);"></div> Available rooms (${vacant})</div>
            </div>
          </div>
        </div>

        <div class="card">
          ${cardHead('Live room status', 'Rooms being used right now.', cardLink('View all', "goToFixedSchedule()"))}
          ${occupiedRooms.length === 0 ? emptyNote('No rooms are currently occupied.') : occupiedRooms.map(r => itemBox({
            title: r.name,
            sub: `${[r.building, r.floor].filter(Boolean).join(' · ')} · by ${teacherName(r.teacher_id)}`,
            right: pill('occupied', 'In use'),
            go: "goTab('rooms')"
          })).join('')}
        </div>
      </div>

      <div class="dash-col">
        <div class="card">
          ${cardHead('Recent activity', 'Latest check-ins and check-outs.', cardLink('View all', "goTab('reports')"))}
          ${activityTimeline(recentLogs, 'No recent activity.')}
        </div>
      </div>
    </div>
      </div>
  `;
}

/* ---------- TEACHER ---------- */

function isCheckedInTo(r){
  const room = ROOMS.find(x => String(x.id) === String(r.room_id));
  return !!room && room.status === 'occupied'
    && String(room.teacher_id) === String(r.teacher_id)
    && r.start_time <= manilaNow().full;
}

function renderTeacherDashboard(){
  const now = manilaNow();
  const myId = String(CURRENT_USER.id);
  const mine = myOccupiedRoom();

  const upcoming = RESERVATIONS
        .filter(r => String(r.teacher_id) === myId && r.status === 'approved' && r.end_time > now.full && r.type !== 'walk-in' && !isCheckedInTo(r))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const todayLeft = upcoming.filter(r => r.start_time.slice(0,10) === now.date).length;
  const pendingFollowers = FOLLOWS.filter(f => String(f.teacher_id) === myId && f.status === 'pending').length;
  const vacantRooms = ROOMS.filter(r => r.status !== 'occupied' && !isRoomFixedScheduledNow(r.id));

  const subtitle = todayLeft === 0
    ? 'No reservations left today.'
    : `You have ${todayLeft} reservation${todayLeft === 1 ? '' : 's'} left today.`;

  return `
  <div class="teacher-dashboard">
    ${welcomeBanner({
      eyebrow: todayLabel().toUpperCase(),
      title: `${greetingNow()}, ${CURRENT_USER.name}.`,
      subtitle,
      ic: 'calendar',
      primary: { label: mine ? 'Scan to check out' : 'Scan to check in', go: "goTab('scan')" },
      secondary: { label: 'Reserve a room', go: "goTab('reservations')" }
    })}

    <div class="stat-grid">
      ${statCard({color:'red', ic:'door', label:'Current status', value: mine ? mine.name : 'Not checked in', sub: mine ? [mine.building, mine.floor].filter(Boolean).join(' · ') : 'Scan a room QR to check in', go:"goTab('scan')", labelFirst:true, valueStyle:'font-size:16px; font-weight:800; line-height:1.2; white-space:nowrap; overflow:visible;'})}
      ${statCard({color:'blue', ic:'calendar', label:'Reservations today', value:todayLeft, sub:`${upcoming.length} upcoming in total`, go:'goToMyReservations()'})}
      ${statCard({color:'orange', ic:'follow', label:'Follower requests', value:pendingFollowers, sub: pendingFollowers === 0 ? 'No requests' : 'Waiting for your reply', go:"goTab('followers')"})}
      ${statCard({color:'green', ic:'rooms', label:'Vacant rooms', value:vacantRooms.length, sub:'Free right now'})}
    </div>

    <div class="dash-grid">
      <div class="dash-col">
        <div class="card">
          ${cardHead('Upcoming reservations', 'Your next booked classes.', cardLink('View all', "goTab('reservations')"))}
          ${upcoming.length === 0 ? emptyNote('No upcoming reservations.') : upcoming.slice(0, 4).map(r => itemBox({
            title: r.room_name,
            sub: `${dayLabel(r.start_time.slice(0,10))} · ${formatTime12(r.start_time.slice(11,16))} – ${formatTime12(r.end_time.slice(11,16))}`,
            right: arrowBtn(),
            go: "goTab('reservations')"
          })).join('')}
        </div>
      </div>

      <div class="dash-col">
        <div class="card">
          ${cardHead('Vacant rooms', 'Rooms you can use right now.', cardLink('Reserve a room', "goTab('reservations')"))}
          ${vacantRooms.length === 0 ? emptyNote('No vacant rooms right now.') : vacantRooms.slice(0, 5).map(r => itemBox({
            title: r.name,
            sub: [r.building, r.floor].filter(Boolean).join(' · '),
            right: pill('vacant', 'Vacant'),
            go: "goTab('reservations')"
          })).join('')}
          ${vacantRooms.length > 5 ? `<p class="hint">+${vacantRooms.length - 5} more</p>` : ''}
        </div>
      </div>
    </div>
      </div>
  `;
}

/* ---------- STUDENT ---------- */
function renderStudentDashboard(){
  const myId = String(CURRENT_USER.id);
  const myFollows = FOLLOWS.filter(f => String(f.student_id) === myId);
  const accepted = myFollows.filter(f => f.status === 'accepted');
  const pending = myFollows.filter(f => f.status === 'pending');
  const roomOf = f => ROOMS.find(r => String(r.teacher_id) === String(f.teacher_id) && r.status === 'occupied');
  const activeCount = accepted.filter(roomOf).length;
  const sorted = [...accepted].sort((a, b) => (roomOf(b) ? 1 : 0) - (roomOf(a) ? 1 : 0));

  const subtitle = accepted.length === 0
    ? 'Follow a teacher to see where they are in real time.'
    : `${activeCount} of ${accepted.length} followed teacher${accepted.length === 1 ? '' : 's'} ${activeCount === 1 ? 'is' : 'are'} in class right now.`;

  const followedIds = accepted.map(f => String(f.teacher_id));
  const feed = ACTIVITY_LOGS.filter(l => followedIds.includes(String(l.teacher_id))).slice(0, 6);

  return `
  <div class="student-dashboard">
    ${welcomeBanner({
      eyebrow: todayLabel().toUpperCase(),
      title: `Hello, ${CURRENT_USER.name}.`,
      subtitle,
      ic: 'users',
      primary: { label: 'Browse rooms', go: "goTab('rooms')" },
      secondary: { label: 'Follow teachers', go: "goTab('search')" }
    })}

    <div class="dash-grid">
      <div class="dash-col">
        <div class="stat-grid" style="margin-bottom:0;">
          ${statCard({color:'green', ic:'users', label:'Teachers followed', value:accepted.length, sub:`${pending.length} request${pending.length === 1 ? '' : 's'} pending`})}
          ${statCard({color:'blue', ic:'door', label:'In class now', value:activeCount, sub:`of ${accepted.length} followed`})}
        </div>

        <div class="card">
          ${cardHead('Live teacher status', 'Where your teachers are right now.', accepted.length > 2 ? cardLink('View all', "goTab('follows')") : '')}
          ${accepted.length === 0 ? `<div class="empty">You aren't following any teachers yet.</div>` : sorted.slice(0, 2).map(f => {
            const room = roomOf(f);
            const teacher = SERVER_USERS.find(u => String(u.id) === String(f.teacher_id)) || { name: f.teacher_name };
            return itemBox({
              title: f.teacher_name,
              sub: room ? `In ${room.name} · ${[room.building, room.floor].filter(Boolean).join(' · ')}` : 'Not in a room right now',
              lead: avatarBig(teacher, 46),
              right: pill(room ? 'occupied' : 'vacant', room ? 'In class' : 'Vacant')
            });
          }).join('')}

          ${pending.length > 0 ? `
            <div style="margin-top:22px; padding-top:20px; border-top:1px solid var(--border);">
              <h4 style="font-size:14px; color:var(--ink-soft); margin-bottom:12px;">Pending requests</h4>
              ${pending.map(f => itemBox({
                title: f.teacher_name,
                right: `<span class="badge pending">Waiting for approval</span>`
              })).join('')}
            </div>` : ''}
        </div>
      </div>

      <div class="dash-col">
        <div class="card">
          ${cardHead('Teacher activity', 'Latest check-ins from teachers you follow.', cardLink('View all', "goTab('activity')"))}
          ${activityTimeline(feed, 'No recent activity from your teachers.')}
        </div>
      </div>
    </div>
    </div>
  `;
}

/* ===================== POLLING (live-ish updates) ===================== */
let POLLING_BUSY = false;
let LAST_RENDER_MINUTE = '';

function dataSignature(){
  return JSON.stringify([ROOMS, RESERVATIONS, ACTIVITY_LOGS, FOLLOWS, SERVER_USERS, SCHEDULES, PENDING_TEACHERS]);
}
function userIsBusy(){
  const active = document.activeElement;
  const typing = active && (active.tagName==='INPUT' || active.tagName==='SELECT' || active.tagName==='TEXTAREA');
  return !!(typing || SCAN.active || VIEW.confirm || VIEW.tab === 'info' || VIEW.scheduleModal || VIEW.checkinModal || VIEW.timePicker || document.querySelector('#reservation-message .msg-banner'));
}
function startPolling(){
  stopPolling();
  POLL_TIMER = setInterval(async ()=>{
    if(POLLING_BUSY || userIsBusy()) return;
    POLLING_BUSY = true;
    try{
      const before = dataSignature();
      await loadRoomsFromServer();
      await loadReservationsFromServer();
      await loadActivityLogsFromServer();
      await loadFollowsFromServer();
      await loadUsersFromServer();
      await loadSchedulesFromServer();
      if(CURRENT_USER.role === 'admin'){
        await loadPendingTeachersFromServer();
      }

      if(CURRENT_USER && !SERVER_USERS.some(u => String(u.id) === String(CURRENT_USER.id))){
        performLogout();
        AUTH_MODE = 'login';
        VIEW.err = "You've been removed by the admin.";
        render();
        return;
      }

      // the user started something while the data was loading: don't redraw
      if(userIsBusy()) return;

      // redraw only if the data changed, or once every minute (for time-based labels)
      const minute = manilaNow().full.slice(0, 16);
      if(dataSignature() === before && minute === LAST_RENDER_MINUTE) return;
      LAST_RENDER_MINUTE = minute;
      render();
    } finally {
      POLLING_BUSY = false;
    }
  }, 4000);
}
function stopPolling(){ if(POLL_TIMER) clearInterval(POLL_TIMER); POLL_TIMER=null; }

/* ===================== BOOT ===================== */
function themeKey(){
  return CURRENT_USER ? `crs-theme-${CURRENT_USER.id}` : 'crs-theme';
}
function applyTheme(){
  document.documentElement.dataset.theme = CURRENT_USER ? (localStorage.getItem(themeKey()) || 'light') : 'light';
}

function toggleMobileMenu(){
  VIEW.mobileMenu = !VIEW.mobileMenu;
  render();
}

function toggleTheme(){
  localStorage.setItem(themeKey(), document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  applyTheme();
  render();
}
applyTheme();
(async function boot(){
  render();
  await restoreWorkspace();
})();

window.addEventListener('pageshow', function(event){
  if(event.persisted){
    stopPolling();
    stopScanner();
    restoreWorkspace();
  }
});
window.addEventListener('error', function(ev){
  const app = document.getElementById('app');
  if(app && !app.innerHTML.trim()){
    app.innerHTML = `<div style="max-width:520px;margin:60px auto;padding:24px;font-family:sans-serif;">
      <h2 style="font-family:serif;">The app didn't load</h2>
      <p style="color:#6B6355;">${ev.message || 'A script failed to load or run.'}</p>
      <button onclick="location.reload()" style="margin-top:12px;padding:8px 14px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;">Reload</button>
    </div>`;
  }
});
