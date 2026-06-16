/* ═══════════════════════════════════════════════════════════════
   SOC Dashboard — Frontend Logic  (Demo + Live Mode)
   ▸ Demo Mode  — full in-browser simulation, no backend needed
   ▸ Live Mode  — connects to Spring Boot at localhost:8080
   Auto-detects which mode to use on page load.
═══════════════════════════════════════════════════════════════ */

const API_BASE            = 'http://localhost:8080';
const REFRESH_INTERVAL_MS = 5000;

// ── STATE ──────────────────────────────────────────────────────
let allEvents    = [];
let allAlerts    = [];
let allRules     = [];
let autoRefresh  = true;
let demoMode     = false;
let refreshTimer = null;
let scenarioRunning = false;
let selectedFile = null;

// Chart handles
let timelineChart, severityChart, eventTypeChart;

// ── SEVERITY COLOURS ───────────────────────────────────────────
const SEV_COLOR = {
  CRITICAL: '#ff3d5a', HIGH: '#ff8c42',
  MEDIUM: '#ffd166', LOW: '#06d6a0', INFO: '#00aaff'
};
const SEV_MAP = {
  LOGIN_FAILED:'HIGH', ERROR:'MEDIUM', WARNING:'MEDIUM',
  LOGIN_SUCCESS:'INFO', LOGOUT:'LOW'
};

/* ════════════════════════════════════════════════════════════════
   DEMO SEED DATA
════════════════════════════════════════════════════════════════ */
const SEED_EVENTS = [
  { id:'e001', timestamp:'2026-06-16T08:00:01', eventType:'LOGIN_SUCCESS', user:'alice',    severity:'INFO',   rawLine:'2026-06-16 LOGIN_SUCCESS alice',    source:'file-upload' },
  { id:'e002', timestamp:'2026-06-16T08:01:15', eventType:'LOGIN_FAILED',  user:'mallory',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED mallory',   source:'file-upload' },
  { id:'e003', timestamp:'2026-06-16T08:01:30', eventType:'LOGIN_FAILED',  user:'mallory',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED mallory',   source:'file-upload' },
  { id:'e004', timestamp:'2026-06-16T08:01:45', eventType:'LOGIN_FAILED',  user:'mallory',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED mallory',   source:'file-upload' },
  { id:'e005', timestamp:'2026-06-16T08:02:00', eventType:'LOGIN_FAILED',  user:'mallory',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED mallory',   source:'file-upload' },
  { id:'e006', timestamp:'2026-06-16T08:02:15', eventType:'LOGIN_FAILED',  user:'mallory',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED mallory',   source:'file-upload' },
  { id:'e007', timestamp:'2026-06-16T08:02:30', eventType:'LOGIN_SUCCESS', user:'bob',      severity:'INFO',   rawLine:'2026-06-16 LOGIN_SUCCESS bob',       source:'file-upload' },
  { id:'e008', timestamp:'2026-06-16T08:03:00', eventType:'ERROR',         user:'system',   severity:'MEDIUM', rawLine:'2026-06-16 ERROR database_conn',     source:'file-upload' },
  { id:'e009', timestamp:'2026-06-16T08:03:10', eventType:'ERROR',         user:'system',   severity:'MEDIUM', rawLine:'2026-06-16 ERROR connection_timeout',source:'file-upload' },
  { id:'e010', timestamp:'2026-06-16T08:03:20', eventType:'WARNING',       user:'sysmon',   severity:'MEDIUM', rawLine:'2026-06-16 WARNING disk_usage_high', source:'file-upload' },
  { id:'e011', timestamp:'2026-06-16T08:04:00', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e012', timestamp:'2026-06-16T08:04:05', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e013', timestamp:'2026-06-16T08:04:10', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e014', timestamp:'2026-06-16T08:04:15', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e015', timestamp:'2026-06-16T08:04:20', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e016', timestamp:'2026-06-16T08:04:25', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e017', timestamp:'2026-06-16T08:04:30', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e018', timestamp:'2026-06-16T08:04:35', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e019', timestamp:'2026-06-16T08:04:40', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e020', timestamp:'2026-06-16T08:04:45', eventType:'LOGIN_FAILED',  user:'attacker1',severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED attacker1', source:'file-upload' },
  { id:'e021', timestamp:'2026-06-16T08:05:00', eventType:'LOGOUT',        user:'alice',    severity:'LOW',    rawLine:'2026-06-16 LOGOUT alice',            source:'file-upload' },
  { id:'e022', timestamp:'2026-06-16T08:05:30', eventType:'LOGIN_FAILED',  user:'charlie',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED charlie',   source:'file-upload' },
  { id:'e023', timestamp:'2026-06-16T08:05:35', eventType:'LOGIN_FAILED',  user:'charlie',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED charlie',   source:'file-upload' },
  { id:'e024', timestamp:'2026-06-16T08:05:40', eventType:'LOGIN_FAILED',  user:'charlie',  severity:'HIGH',   rawLine:'2026-06-16 LOGIN_FAILED charlie',   source:'file-upload' },
  { id:'e025', timestamp:'2026-06-16T08:06:00', eventType:'LOGIN_SUCCESS', user:'dave',     severity:'INFO',   rawLine:'2026-06-16 LOGIN_SUCCESS dave',      source:'file-upload' },
  { id:'e026', timestamp:'2026-06-16T08:06:10', eventType:'ERROR',         user:'api',      severity:'MEDIUM', rawLine:'2026-06-16 ERROR api_timeout',       source:'file-upload' },
  { id:'e027', timestamp:'2026-06-16T08:06:20', eventType:'ERROR',         user:'api',      severity:'MEDIUM', rawLine:'2026-06-16 ERROR socket_exception',  source:'file-upload' },
  { id:'e028', timestamp:'2026-06-16T08:06:30', eventType:'WARNING',       user:'sysmon',   severity:'MEDIUM', rawLine:'2026-06-16 WARNING cpu_usage_high',  source:'file-upload' },
  { id:'e029', timestamp:'2026-06-16T08:07:00', eventType:'LOGOUT',        user:'bob',      severity:'LOW',    rawLine:'2026-06-16 LOGOUT bob',              source:'file-upload' },
  { id:'e030', timestamp:'2026-06-16T08:07:10', eventType:'LOGIN_SUCCESS', user:'charlie',  severity:'INFO',   rawLine:'2026-06-16 LOGIN_SUCCESS charlie',   source:'file-upload' },
];

const SEED_ALERTS = [
  { alertId:'ALT-RULE-AA01', alertName:'Authentication Spike', alertSeverity:'CRITICAL',
    reason:'10 LOGIN_FAILED events detected (threshold: 10). High-volume automated attack or credential stuffing in progress.',
    ruleName:'rule-002', relatedEventCount:10, status:'NEW', alertTime:'2026-06-16T08:04:45' },
  { alertId:'ALT-BF-BB01', alertName:'Brute Force Attempt Detected', alertSeverity:'CRITICAL',
    reason:"User 'attacker1' had 10 consecutive failed login attempts. Possible automated brute-force attack.",
    ruleName:'BRUTE_FORCE_DETECTION', relatedEventCount:10, status:'NEW', alertTime:'2026-06-16T08:04:45' },
  { alertId:'ALT-RULE-AA02', alertName:'Repeated Failed Login', alertSeverity:'HIGH',
    reason:'5 LOGIN_FAILED events from user mallory (threshold: 3). Possible credential attack.',
    ruleName:'rule-001', relatedEventCount:5, status:'ACKNOWLEDGED', alertTime:'2026-06-16T08:02:30' },
  { alertId:'ALT-BF-BB02', alertName:'Brute Force Attempt Detected', alertSeverity:'HIGH',
    reason:"User 'mallory' had 5 consecutive failed login attempts.",
    ruleName:'BRUTE_FORCE_DETECTION', relatedEventCount:5, status:'NEW', alertTime:'2026-06-16T08:02:30' },
  { alertId:'ALT-BF-BB03', alertName:'Brute Force Attempt Detected', alertSeverity:'HIGH',
    reason:"User 'charlie' had 3 consecutive failed login attempts.",
    ruleName:'BRUTE_FORCE_DETECTION', relatedEventCount:3, status:'NEW', alertTime:'2026-06-16T08:05:40' },
];

const DEFAULT_RULES = [
  { ruleId:'rule-001', name:'Repeated Failed Login',
    description:'Detects repeated authentication failures — possible brute-force or compromised credentials.',
    eventType:'LOGIN_FAILED', threshold:3, alertSeverity:'HIGH', enabled:true },
  { ruleId:'rule-002', name:'Authentication Spike',
    description:'High volume of auth failures — automated attack or credential stuffing.',
    eventType:'LOGIN_FAILED', threshold:10, alertSeverity:'CRITICAL', enabled:true },
  { ruleId:'rule-003', name:'High Error Volume',
    description:'Abnormally high number of system errors — instability, misconfiguration, or attack.',
    eventType:'ERROR', threshold:20, alertSeverity:'MEDIUM', enabled:true },
  { ruleId:'rule-004', name:'Warning Flood',
    description:'Excessive system warnings — may indicate resource exhaustion or an emerging failure.',
    eventType:'WARNING', threshold:8, alertSeverity:'LOW', enabled:true },
];

/* ════════════════════════════════════════════════════════════════
   INIT
════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  updateClock();
  setInterval(updateClock, 1000);
  initCharts();
  allRules = JSON.parse(JSON.stringify(DEFAULT_RULES)); // deep copy
  await detectModeAndLoad();
  startAutoRefresh();
});

/* ════════════════════════════════════════════════════════════════
   MODE DETECTION
════════════════════════════════════════════════════════════════ */
async function detectModeAndLoad() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      demoMode = false;
      setStatus('online', 'Backend Online');
      await loadDashboard();
      return;
    }
  } catch (_) {}

  demoMode = true;
  setStatus('demo', 'Demo Mode');
  showDemoBanner();
  loadSeedData();
  document.getElementById('reset-btn').style.display = 'flex';
}

function showDemoBanner() {
  const main = document.querySelector('.main-content');
  if (document.getElementById('demo-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'demo-banner';
  banner.style.cssText = `
    position:sticky; top:64px; left:0; right:0; z-index:499;
    background:linear-gradient(90deg,rgba(255,140,66,0.15),rgba(255,209,102,0.10));
    border-bottom:1px solid rgba(255,140,66,0.3);
    padding:9px 24px; font-size:13px; color:#ffd166;
    display:flex; align-items:center; gap:10px; backdrop-filter:blur(10px);`;
  banner.innerHTML = `
    <span style="font-size:16px;flex-shrink:0">🎭</span>
    <span><strong>Demo Mode</strong> — Backend not detected. Showing live simulation with realistic data.
    Run a <a href="#" onclick="showSection('simulator');return false" style="color:#00d4ff;text-decoration:underline">scenario</a>
    or <a href="#" onclick="showSection('upload');return false" style="color:#00d4ff;text-decoration:underline">upload your own log file</a>.</span>
    <button onclick="this.parentElement.style.display='none'" style="margin-left:auto;background:none;border:none;color:#ffd166;font-size:18px;cursor:pointer;padding:0 4px">×</button>`;
  main.insertBefore(banner, main.querySelector('.section'));
}

function loadSeedData() {
  allEvents = JSON.parse(JSON.stringify(SEED_EVENTS));
  allAlerts = JSON.parse(JSON.stringify(SEED_ALERTS));
  refreshAllUI();
}

function resetDemo() {
  allEvents = JSON.parse(JSON.stringify(SEED_EVENTS));
  allAlerts = JSON.parse(JSON.stringify(SEED_ALERTS));
  allRules  = JSON.parse(JSON.stringify(DEFAULT_RULES));
  clearScenarioLog();
  refreshAllUI();
  renderRulesGrid();
  showToast('Demo data reset to defaults', 'info');
}

/* ════════════════════════════════════════════════════════════════
   CLOCK
════════════════════════════════════════════════════════════════ */
function updateClock() {
  const el = document.getElementById('time-display');
  if (el) el.textContent = new Date().toLocaleTimeString('en-US', { hour12:false });
}

/* ════════════════════════════════════════════════════════════════
   NAVIGATION
════════════════════════════════════════════════════════════════ */
function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${name}`)?.classList.add('active');
  document.getElementById(`nav-${name}`)?.classList.add('active');
  const titles = {
    overview:'Overview', simulator:'Attack Simulator', upload:'Log Upload',
    events:'Live Event Viewer', alerts:'Alert Center', rules:'Detection Rules', search:'Search Dashboard'
  };
  setText('topbar-title', titles[name] || name);
  if (name === 'events')    { demoMode ? filterEvents()  : refreshEvents(); }
  if (name === 'alerts')    { demoMode ? filterAlerts()  : refreshAlerts(); }
  if (name === 'search')    performSearch();
  if (name === 'rules')     renderRulesGrid();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/* ════════════════════════════════════════════════════════════════
   AUTO-REFRESH
════════════════════════════════════════════════════════════════ */
function toggleAutoRefresh(enabled) {
  autoRefresh = enabled;
  if (enabled) { startAutoRefresh(); showToast('Auto-refresh enabled', 'info'); }
  else         { clearInterval(refreshTimer); showToast('Auto-refresh paused', 'warning'); }
}

function startAutoRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    if (!autoRefresh) return;
    if (demoMode) demoTick();
    else          loadDashboard();
  }, REFRESH_INTERVAL_MS);
}

/** Demo heartbeat — adds a random event every ~5 s with 50% probability */
function demoTick() {
  if (scenarioRunning || Math.random() > 0.5) return;
  const types = ['LOGIN_SUCCESS','LOGIN_SUCCESS','LOGIN_SUCCESS','LOGOUT','WARNING','ERROR'];
  const users = ['alice','bob','dave','carol','sysmon','api'];
  const eType = types[Math.floor(Math.random() * types.length)];
  const user  = users[Math.floor(Math.random() * users.length)];
  const now   = nowISO();
  pushEvent({ id:'e-live-'+Date.now(), timestamp:now, eventType:eType,
    user, severity: SEV_MAP[eType]||'INFO', rawLine:`${now.slice(0,10)} ${eType} ${user}`, source:'live' });
  updateTicker(`New event: ${eType} from ${user}`);
}

/* ════════════════════════════════════════════════════════════════
   STATUS
════════════════════════════════════════════════════════════════ */
function setStatus(type, label) {
  const dot  = document.getElementById('status-dot');
  const text = document.getElementById('status-text');
  if (dot)  dot.className  = `status-dot ${type}`;
  if (text) text.textContent = label;
}

function updateTicker(msg) {
  const el = document.getElementById('ticker-text');
  if (el) el.textContent = msg;
}

/* ════════════════════════════════════════════════════════════════
   LIVE MODE — DASHBOARD LOAD
════════════════════════════════════════════════════════════════ */
async function loadDashboard() {
  try {
    const [summary, events, alerts] = await Promise.all([
      fetchJSON('/dashboard/summary'), fetchJSON('/events'), fetchJSON('/alerts')
    ]);
    if (summary) updateMetrics(summary);
    if (events)  { allEvents = events; }
    if (alerts)  { allAlerts = alerts; }
    refreshAllUI();
    setStatus('online', 'Backend Online');
  } catch (e) { console.warn('loadDashboard:', e); }
}

/* ════════════════════════════════════════════════════════════════
   REFRESH ALL UI
════════════════════════════════════════════════════════════════ */
function refreshAllUI() {
  updateMetrics(computeSummary());
  filterEvents();
  filterAlerts();
  renderRecentAlerts();
  updateCharts();
  updateBadge('events-badge', allEvents.length);
  updateBadge('alerts-badge', allAlerts.length);
}

/* ════════════════════════════════════════════════════════════════
   METRICS
════════════════════════════════════════════════════════════════ */
function computeSummary() {
  const s = { CRITICAL:0, HIGH:0, MEDIUM:0, LOW:0, INFO:0 };
  allEvents.forEach(e => { const k = e.severity||'INFO'; if(s[k]!==undefined) s[k]++; });
  return {
    totalLogs:allEvents.length, totalAlerts:allAlerts.length,
    criticalEvents:s.CRITICAL, warnings:s.HIGH+s.MEDIUM,
    activeSources: allEvents.length > 0 ? [...new Set(allEvents.map(e=>e.source))].length : 0,
    highEvents:s.HIGH, mediumEvents:s.MEDIUM, lowEvents:s.LOW, infoEvents:s.INFO
  };
}

function updateMetrics(s) {
  animateCount('m-total-logs',   s.totalLogs      || 0);
  animateCount('m-total-alerts', s.totalAlerts    || 0);
  animateCount('m-critical',     s.criticalEvents || 0);
  animateCount('m-warnings',     s.warnings       || 0);
  animateCount('m-sources',      s.activeSources  || 0);
  setText('m-total-logs-change',   s.totalLogs      ? `${s.totalLogs} events ingested`  : '—');
  setText('m-total-alerts-change', s.totalAlerts    ? `${s.totalAlerts} active alerts`  : '—');
  setText('m-critical-change',     s.criticalEvents ? 'Immediate attention required'     : 'All clear ✓');
  setText('m-warnings-change',     s.warnings       ? 'Review recommended'               : 'None ✓');
  setText('m-sources-change',      s.activeSources  ? `${s.activeSources} log source(s)` : '—');
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const cur  = parseInt(el.textContent.replace(/,/g,'')) || 0;
  if (cur === target) return;
  const step = Math.max(1, Math.ceil(Math.abs(target - cur) / 20));
  let v = cur;
  const iv = setInterval(() => {
    v = v < target ? Math.min(v+step, target) : Math.max(v-step, target);
    el.textContent = v.toLocaleString();
    if (v === target) clearInterval(iv);
  }, 30);
}

function flashCard(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

/* ════════════════════════════════════════════════════════════════
   CHARTS
════════════════════════════════════════════════════════════════ */
function initCharts() {
  Chart.defaults.color       = '#7aa8cc';
  Chart.defaults.borderColor = 'rgba(0,170,255,0.1)';

  const tlCtx = document.getElementById('timelineChart')?.getContext('2d');
  if (tlCtx) {
    timelineChart = new Chart(tlCtx, {
      type:'line',
      data:{ labels:[], datasets:[
        { label:'Events', data:[], borderColor:'#00aaff', backgroundColor:'rgba(0,170,255,0.08)',
          borderWidth:2, pointRadius:4, pointBackgroundColor:'#00d4ff', tension:0.4, fill:true },
        { label:'Alerts', data:[], borderColor:'#ff3d5a', backgroundColor:'rgba(255,61,90,0.05)',
          borderWidth:2, pointRadius:4, pointBackgroundColor:'#ff3d5a', tension:0.4, fill:true }
      ]},
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{ position:'top', labels:{ boxWidth:10, padding:16, font:{size:11} } } },
        scales:{ x:{ grid:{color:'rgba(0,170,255,0.05)'}, ticks:{font:{size:10}} },
                 y:{ grid:{color:'rgba(0,170,255,0.05)'}, beginAtZero:true, ticks:{font:{size:10}} } }
      }
    });
  }

  const sevCtx = document.getElementById('severityChart')?.getContext('2d');
  if (sevCtx) {
    severityChart = new Chart(sevCtx, {
      type:'doughnut',
      data:{ labels:['Critical','High','Medium','Low','Info'],
        datasets:[{ data:[0,0,0,0,0],
          backgroundColor:['#ff3d5a','#ff8c42','#ffd166','#06d6a0','#00aaff'],
          borderWidth:0, hoverOffset:6 }]
      },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'68%',
        plugins:{ legend:{ position:'right', labels:{boxWidth:10,padding:12,font:{size:11}} } }
      }
    });
  }

  const etCtx = document.getElementById('eventTypeChart')?.getContext('2d');
  if (etCtx) {
    eventTypeChart = new Chart(etCtx, {
      type:'bar',
      data:{ labels:['SUCCESS','FAILED','LOGOUT','ERROR','WARNING'],
        datasets:[{ label:'Count', data:[0,0,0,0,0],
          backgroundColor:['rgba(6,214,160,0.7)','rgba(255,61,90,0.7)','rgba(0,170,255,0.7)','rgba(255,140,66,0.7)','rgba(255,209,102,0.7)'],
          borderRadius:6, borderSkipped:false }]
      },
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{display:false} },
        scales:{ x:{ grid:{display:false}, ticks:{font:{size:9}} },
                 y:{ grid:{color:'rgba(0,170,255,0.05)'}, beginAtZero:true, ticks:{font:{size:10}} } }
      }
    });
  }
}

function updateCharts() {
  const grouped = {};
  allEvents.forEach(e => {
    const k = (e.timestamp||'').substring(0,10) || 'Today';
    grouped[k] = (grouped[k]||0) + 1;
  });
  const alertGrouped = {};
  allAlerts.forEach(a => {
    const k = (a.alertTime||'').substring(0,10) || 'Today';
    alertGrouped[k] = (alertGrouped[k]||0) + 1;
  });
  const labels = Object.keys(grouped).slice(-10);
  if (timelineChart) {
    timelineChart.data.labels           = labels;
    timelineChart.data.datasets[0].data = labels.map(k => grouped[k]||0);
    timelineChart.data.datasets[1].data = labels.map(k => alertGrouped[k]||0);
    timelineChart.update('none');
  }
  const sc = { CRITICAL:0, HIGH:0, MEDIUM:0, LOW:0, INFO:0 };
  allEvents.forEach(e => { const k=e.severity||'INFO'; if(sc[k]!==undefined) sc[k]++; });
  if (severityChart) { severityChart.data.datasets[0].data=Object.values(sc); severityChart.update('none'); }

  const ec = { LOGIN_SUCCESS:0, LOGIN_FAILED:0, LOGOUT:0, ERROR:0, WARNING:0 };
  allEvents.forEach(e => { if(ec[e.eventType]!==undefined) ec[e.eventType]++; });
  if (eventTypeChart) { eventTypeChart.data.datasets[0].data=Object.values(ec); eventTypeChart.update('none'); }
}

/* ════════════════════════════════════════════════════════════════
   PUSH HELPERS
════════════════════════════════════════════════════════════════ */
function pushEvent(evt) {
  allEvents.push(evt);
  updateBadge('events-badge', allEvents.length);
  flashCard('mc-logs');
  updateCharts();
  updateMetrics(computeSummary());
  const activeSection = document.querySelector('.section.active')?.id;
  if (activeSection === 'section-events') renderEventsTable(allEvents);
  if (activeSection === 'section-search') performSearch();
}

function pushAlert(alert) {
  allAlerts.push(alert);
  updateBadge('alerts-badge', allAlerts.length);
  flashCard('mc-alerts');
  renderRecentAlerts();
  updateCharts();
  updateMetrics(computeSummary());
  showToast(`🚨 Alert: ${alert.alertName} [${alert.alertSeverity}]`, 'error');
  const activeSection = document.querySelector('.section.active')?.id;
  if (activeSection === 'section-alerts') filterAlerts();
}

/* ════════════════════════════════════════════════════════════════
   EVENTS TABLE
════════════════════════════════════════════════════════════════ */
async function refreshEvents() {
  if (demoMode) { filterEvents(); return; }
  const data = await fetchJSON('/events');
  if (data) { allEvents = data; filterEvents(); }
}

function filterEvents() {
  const sev  = document.getElementById('event-severity-filter')?.value || '';
  const type = document.getElementById('event-type-filter')?.value    || '';
  const filtered = allEvents.filter(e =>
    (!sev  || e.severity  === sev) &&
    (!type || e.eventType === type)
  );
  renderEventsTable(filtered);
}

function renderEventsTable(events) {
  const tbody = document.getElementById('events-tbody');
  if (!tbody) return;
  setText('events-shown', events.length);
  if (!events.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5"><div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
      <p>No events match the current filters.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = [...events].reverse().slice(0,300).map(e => `
    <tr>
      <td class="ts-cell">${formatDate(e.timestamp)}</td>
      <td class="event-type-cell" style="color:${eventTypeColor(e.eventType)}">${e.eventType||'—'}</td>
      <td>${escHtml(e.user||e.source||'—')}</td>
      <td><span class="sev-badge sev-${e.severity||'INFO'}">${e.severity||'INFO'}</span></td>
      <td class="raw-cell" title="${escHtml(e.rawLine||'')}">${escHtml(e.rawLine||'—')}</td>
    </tr>`).join('');
}

function exportEvents() {
  downloadJSON('soc-events.json', allEvents);
  showToast(`Exported ${allEvents.length} events`, 'success');
}

/* ════════════════════════════════════════════════════════════════
   ALERTS
════════════════════════════════════════════════════════════════ */
async function refreshAlerts() {
  if (demoMode) { filterAlerts(); return; }
  const data = await fetchJSON('/alerts');
  if (data) { allAlerts = data; filterAlerts(); }
}

function filterAlerts() {
  const sev    = document.getElementById('alert-severity-filter')?.value || '';
  const status = document.getElementById('alert-status-filter')?.value   || '';
  const filtered = allAlerts.filter(a =>
    (!sev    || a.alertSeverity === sev) &&
    (!status || a.status        === status)
  );
  renderAlertCards(filtered);
  setText('alerts-shown', filtered.length);
}

function renderAlertCards(alerts) {
  const container = document.getElementById('alerts-container');
  if (!container) return;
  if (!alerts.length) {
    container.innerHTML = `<div class="glass-card empty-state-card"><div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
      <p>No alerts match the current filters.</p></div></div>`;
    return;
  }
  container.innerHTML = [...alerts].reverse().map(a => `
    <div class="alert-card sev-${a.alertSeverity}">
      <div class="alert-card-header">
        <span class="alert-name">${escHtml(a.alertName||'Alert')}</span>
        <span class="sev-badge sev-${a.alertSeverity}">${a.alertSeverity}</span>
      </div>
      <div class="alert-body">
        <p class="alert-description">${escHtml(a.reason||'')}</p>
        <div class="alert-meta">
          <div class="alert-meta-row"><span class="alert-meta-label">Alert ID</span><span class="alert-meta-value">${escHtml(a.alertId||'—')}</span></div>
          <div class="alert-meta-row"><span class="alert-meta-label">Detected</span><span class="alert-meta-value">${formatDate(a.alertTime)}</span></div>
          <div class="alert-meta-row"><span class="alert-meta-label">Rule</span><span class="alert-meta-value">${escHtml(a.ruleName||'—')}</span></div>
          <div class="alert-meta-row"><span class="alert-meta-label">Events</span><span class="alert-meta-value">${a.relatedEventCount||0} related events</span></div>
        </div>
      </div>
      <div class="alert-card-footer">
        <span class="status-badge status-${a.status||'NEW'}" title="Click to cycle status"
              onclick="cycleAlertStatus('${escHtml(a.alertId)}')">${a.status||'NEW'}</span>
        <span class="alert-mini-time">${formatDate(a.alertTime)}</span>
      </div>
    </div>`).join('');
}

/** Cycle alert status: NEW → ACKNOWLEDGED → RESOLVED → NEW */
function cycleAlertStatus(alertId) {
  const alert = allAlerts.find(a => a.alertId === alertId);
  if (!alert) return;
  const cycle = { NEW:'ACKNOWLEDGED', ACKNOWLEDGED:'RESOLVED', RESOLVED:'NEW' };
  alert.status = cycle[alert.status] || 'NEW';
  filterAlerts();
  renderRecentAlerts();
  updateTicker(`Alert ${alertId.slice(-6)} → ${alert.status}`);
  showToast(`Status updated: ${alert.status}`, 'info');
}

function renderRecentAlerts() {
  const el = document.getElementById('recent-alerts-list');
  if (!el) return;
  const recent = [...allAlerts].slice(-5).reverse();
  if (!recent.length) {
    el.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
      <p>No alerts yet. Run a scenario or upload logs.</p></div>`;
    return;
  }
  el.innerHTML = recent.map(a => `
    <div class="alert-mini-item sev-${(a.alertSeverity||'').toLowerCase()}">
      <span class="sev-badge sev-${a.alertSeverity}">${a.alertSeverity}</span>
      <span class="alert-mini-name">${escHtml(a.alertName||'Alert')}</span>
      <span class="alert-mini-time">${formatDate(a.alertTime)}</span>
    </div>`).join('');
}

function exportAlerts() {
  downloadJSON('soc-alerts.json', allAlerts);
  showToast(`Exported ${allAlerts.length} alerts`, 'success');
}

/* ════════════════════════════════════════════════════════════════
   DETECTION RULES
════════════════════════════════════════════════════════════════ */
function renderRulesGrid() {
  const grid = document.getElementById('rules-grid');
  if (!grid) return;

  // Count how many events each rule matched
  const matchCounts = {};
  allRules.forEach(r => {
    matchCounts[r.ruleId] = allEvents.filter(e => e.eventType === r.eventType).length;
  });
  const alertCounts = {};
  allRules.forEach(r => {
    alertCounts[r.ruleId] = allAlerts.filter(a => a.ruleName === r.ruleId).length;
  });

  grid.innerHTML = allRules.map(r => `
    <div class="rule-card">
      <div class="rule-card-header">
        <span class="rule-name">${escHtml(r.name)}</span>
        <span class="rule-id">${escHtml(r.ruleId)}</span>
      </div>
      <p class="rule-desc">${escHtml(r.description)}</p>
      <div class="rule-stats">
        <div class="rule-stat">
          <span class="rule-stat-val">${escHtml(r.eventType)}</span>
          <span class="rule-stat-lbl">Event Type</span>
        </div>
        <div class="rule-stat">
          <span class="rule-stat-val">${r.threshold}</span>
          <span class="rule-stat-lbl">Threshold</span>
        </div>
        <div class="rule-stat">
          <span class="rule-stat-val" style="color:${SEV_COLOR[r.alertSeverity]||'#fff'}">${r.alertSeverity}</span>
          <span class="rule-stat-lbl">Severity</span>
        </div>
        <div class="rule-stat">
          <span class="rule-stat-val">${alertCounts[r.ruleId]||0}</span>
          <span class="rule-stat-lbl">Fired</span>
        </div>
      </div>
      <div class="rule-footer">
        <label class="rule-toggle">
          <label class="switch" style="width:34px;height:18px">
            <input type="checkbox" ${r.enabled?'checked':''} onchange="toggleRule('${r.ruleId}',this.checked)">
            <span class="slider"></span>
          </label>
          ${r.enabled ? 'Enabled' : 'Disabled'}
        </label>
        ${r.ruleId.startsWith('rule-00') ? '' : `<button class="rule-delete-btn" onclick="deleteRule('${r.ruleId}')">Delete</button>`}
      </div>
    </div>`).join('');
}

function toggleRule(ruleId, enabled) {
  const rule = allRules.find(r => r.ruleId === ruleId);
  if (rule) { rule.enabled = enabled; showToast(`Rule ${rule.name} ${enabled?'enabled':'disabled'}`, 'info'); }
  renderRulesGrid();
}

function deleteRule(ruleId) {
  allRules = allRules.filter(r => r.ruleId !== ruleId);
  renderRulesGrid();
  showToast('Rule deleted', 'info');
}

function addCustomRule() {
  const name      = document.getElementById('rule-name')?.value.trim();
  const eventType = document.getElementById('rule-event-type')?.value;
  const threshold = parseInt(document.getElementById('rule-threshold')?.value);
  const severity  = document.getElementById('rule-severity')?.value;
  const desc      = document.getElementById('rule-desc')?.value.trim();

  if (!name)          { showToast('Rule name is required.', 'error');    return; }
  if (!threshold || threshold < 1) { showToast('Threshold must be ≥ 1.', 'error'); return; }

  const newRule = {
    ruleId: 'rule-custom-' + Date.now(),
    name, description: desc || `Triggers on ${threshold}+ ${eventType} events.`,
    eventType, threshold, alertSeverity: severity, enabled: true
  };
  allRules.push(newRule);
  renderRulesGrid();
  showToast(`Rule "${name}" added!`, 'success');

  // Clear form
  ['rule-name','rule-threshold','rule-desc'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = id === 'rule-threshold' ? '5' : '';
  });
}

/* ════════════════════════════════════════════════════════════════
   ATTACK SCENARIO SIMULATOR
════════════════════════════════════════════════════════════════ */
const SCENARIOS = {
  bruteforce: {
    label: 'Brute Force Attack',
    events: [
      ...Array.from({length:12}, (_,i) => ({
        eventType:'LOGIN_FAILED', user:'attk-192.168.1.99',
        delay: 250 * (i+1), severity:'HIGH'
      }))
    ]
  },
  spray: {
    label: 'Credential Spray',
    events: [
      ...['user_01','user_02','user_03','user_04','user_05'].flatMap((u, ui) => [
        { eventType:'LOGIN_FAILED', user:u, delay:300*(ui*3+1), severity:'HIGH' },
        { eventType:'LOGIN_FAILED', user:u, delay:300*(ui*3+2), severity:'HIGH' },
        { eventType:'LOGIN_FAILED', user:u, delay:300*(ui*3+3), severity:'HIGH' },
      ])
    ]
  },
  errorcascade: {
    label: 'System Error Cascade',
    events: [
      { eventType:'ERROR', user:'db-primary',   delay:200,  severity:'MEDIUM', note:'Database connection lost' },
      { eventType:'ERROR', user:'db-replica',   delay:400,  severity:'MEDIUM', note:'Replica failover failed' },
      { eventType:'ERROR', user:'cache-server', delay:600,  severity:'MEDIUM', note:'Redis connection timeout' },
      { eventType:'WARNING',user:'load-balancer',delay:700, severity:'MEDIUM', note:'Health check degraded' },
      ...Array.from({length:19}, (_,i) => ({
        eventType:'ERROR', user:['api','worker','scheduler'][i%3],
        delay: 800 + i*200, severity:'MEDIUM',
        note: ['Null pointer exception','Request timeout','Memory overflow','Socket error','Thread deadlock'][i%5]
      }))
    ]
  },
  normal: {
    label: 'Normal Business Traffic',
    events: [
      ...['alice','bob','carol','dave','eve'].flatMap((u,ui) => [
        { eventType:'LOGIN_SUCCESS', user:u, delay:400*(ui+1),   severity:'INFO' },
        { eventType:'LOGOUT',        user:u, delay:400*(ui+1)+200, severity:'LOW' },
      ]),
      ...Array.from({length:10}, (_,i) => ({
        eventType:'LOGIN_SUCCESS', user:`user_${String(i+10).padStart(2,'0')}`,
        delay: 2200 + i*180, severity:'INFO'
      }))
    ]
  }
};

async function runScenario(type) {
  if (scenarioRunning) { showToast('A scenario is already running!', 'warning'); return; }
  const scenario = SCENARIOS[type];
  if (!scenario) return;

  scenarioRunning = true;
  const logEl     = document.getElementById('scenario-log');
  const statusEl  = document.getElementById('scenario-status');
  const btnMap    = { bruteforce:'btn-brute', spray:'btn-spray', errorcascade:'btn-error', normal:'btn-normal' };

  // Disable all buttons
  Object.values(btnMap).forEach(id => {
    const b = document.getElementById(id); if (b) b.disabled = true;
  });

  logEl.innerHTML = '';
  if (statusEl) statusEl.textContent = '● Running';
  if (statusEl) statusEl.style.color = '#00d4ff';

  appendScenarioLine('system', `▶ Scenario started: ${scenario.label}`, 'SYSTEM', 'll-INFO');
  updateTicker(`Scenario: ${scenario.label} running…`);

  const batchEvents = [];

  for (const evt of scenario.events) {
    await sleep(evt.delay - (scenario.events[0]?.delay || 0) < 0 ? evt.delay : Math.max(0, evt.delay - (scenario.events.indexOf(evt) > 0 ? scenario.events[scenario.events.indexOf(evt)-1].delay : 0)));

    const now = nowISO();
    const newEvt = {
      id: 'e-sim-' + Date.now() + Math.random(),
      timestamp: now, eventType: evt.eventType, user: evt.user,
      severity: evt.severity, rawLine: `${now.slice(0,10)} ${evt.eventType} ${evt.user}`, source:'simulator'
    };
    batchEvents.push(newEvt);
    pushEvent(newEvt);

    const note = evt.note ? ` — ${evt.note}` : '';
    appendScenarioLine(evt.user, `${evt.eventType}${note}`, evt.severity, `ll-${evt.severity}`);
    updateTicker(`${evt.eventType} from ${evt.user}`);
    await sleep(50);
  }

  // Wait a beat, then run detection
  await sleep(400);
  appendScenarioLine('detection-engine', 'Running detection rules…', 'INFO', 'll-INFO');
  await sleep(300);

  const newAlerts = runLocalDetection(batchEvents);
  newAlerts.forEach(a => {
    pushAlert(a);
    appendScenarioLine('⚡ ALERT', `${a.alertName} [${a.alertSeverity}]: ${a.reason.substring(0,90)}…`, 'CRITICAL', 'll-ALERT');
  });

  if (newAlerts.length === 0) {
    appendScenarioLine('detection-engine', '✓ No alerts generated — traffic pattern is normal', 'INFO', 'll-INFO');
  }

  appendScenarioLine('system', `■ Scenario complete. ${batchEvents.length} events, ${newAlerts.length} alert(s).`, 'SYSTEM', 'll-INFO');
  if (statusEl) { statusEl.textContent = `Done — ${newAlerts.length} alert(s)`; statusEl.style.color = newAlerts.length ? '#ff3d5a' : '#06d6a0'; }
  updateTicker(`Scenario done: ${newAlerts.length} alert(s) fired`);

  // Re-enable buttons
  Object.values(btnMap).forEach(id => {
    const b = document.getElementById(id); if (b) b.disabled = false;
  });
  scenarioRunning = false;
}

function appendScenarioLine(user, message, severity, cssClass) {
  const logEl = document.getElementById('scenario-log');
  if (!logEl) return;
  const line = document.createElement('div');
  line.className = `log-line ${cssClass}`;
  line.innerHTML = `
    <span class="log-ts">${new Date().toTimeString().slice(0,8)}</span>
    <span class="log-type">${escHtml(severity)}</span>
    <span class="log-user">${escHtml(user)}</span>
    <span class="log-msg">${escHtml(message)}</span>`;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function clearScenarioLog() {
  const logEl = document.getElementById('scenario-log');
  if (logEl) logEl.innerHTML = `<div class="scenario-log-placeholder">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
    <p>Select a scenario above to start the simulation</p></div>`;
  const statusEl = document.getElementById('scenario-status');
  if (statusEl) { statusEl.textContent = 'Idle'; statusEl.style.color = ''; }
}

/* ════════════════════════════════════════════════════════════════
   SEARCH
════════════════════════════════════════════════════════════════ */
function performSearch() {
  const query = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
  const sev   = document.getElementById('search-severity')?.value   || '';
  const type  = document.getElementById('search-event-type')?.value || '';

  const results = allEvents.filter(e => {
    const hay = `${e.eventType} ${e.user} ${e.severity} ${e.rawLine}`.toLowerCase();
    return (!query || hay.includes(query)) && (!sev || e.severity === sev) && (!type || e.eventType === type);
  });

  const tbody = document.getElementById('search-tbody');
  setText('search-count', `${results.length} result${results.length !== 1 ? 's' : ''}`);
  if (!tbody) return;
  if (!results.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5"><div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <p>No results found for the current query.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = results.slice(0,500).map(e => `
    <tr>
      <td class="ts-cell">${formatDate(e.timestamp)}</td>
      <td class="event-type-cell" style="color:${eventTypeColor(e.eventType)}">${e.eventType||'—'}</td>
      <td>${escHtml(e.user||'—')}</td>
      <td><span class="sev-badge sev-${e.severity||'INFO'}">${e.severity||'INFO'}</span></td>
      <td class="raw-cell" title="${escHtml(e.rawLine||'')}">${escHtml(e.rawLine||'—')}</td>
    </tr>`).join('');
}

function clearSearch() {
  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  performSearch();
}

/* ════════════════════════════════════════════════════════════════
   FILE UPLOAD
════════════════════════════════════════════════════════════════ */
function handleDragOver(e) { e.preventDefault(); document.getElementById('drop-zone')?.classList.add('drag-over'); }
function handleDragLeave(e){ e.preventDefault(); document.getElementById('drop-zone')?.classList.remove('drag-over'); }
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('drop-zone')?.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) processSelectedFile(file);
}
function handleFileSelect(e) { const f = e.target.files[0]; if(f) processSelectedFile(f); }

function processSelectedFile(file) {
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!['.txt','.log','.json'].includes(ext)) { showToast(`Invalid file type: ${ext}`, 'error'); return; }
  if (file.size > 10*1024*1024) { showToast('File exceeds 10 MB limit.', 'error'); return; }
  selectedFile = file;
  document.getElementById('file-info-card')?.style.setProperty('display','block');
  setText('file-name-display', file.name);
  setText('file-size-display', formatBytes(file.size));
  setText('file-type-display', ext.toUpperCase() + ' file');
  const iconWrap = document.getElementById('file-icon-wrap');
  if (iconWrap) iconWrap.textContent = ext === '.json' ? '📋' : '📄';
  document.getElementById('upload-result-card')?.style.setProperty('display','none');
  showToast(`Selected: ${file.name}`, 'info');
}

function clearFile() {
  selectedFile = null;
  const inp = document.getElementById('file-input'); if(inp) inp.value='';
  document.getElementById('file-info-card')?.style.setProperty('display','none');
}

async function uploadFile() {
  if (!selectedFile) { showToast('Please select a file first.', 'warning'); return; }
  if (demoMode) { await processFileLocally(selectedFile); return; }

  const btn = document.getElementById('upload-btn');
  const pw  = document.getElementById('progress-wrap');
  const pf  = document.getElementById('progress-fill');
  const pl  = document.getElementById('progress-label');
  if(btn) btn.disabled = true;
  if(pw) pw.style.display = 'block';
  let prog = 0;
  const pt = setInterval(() => {
    prog = Math.min(prog + Math.random()*15, 85);
    if(pf) pf.style.width = prog+'%';
    if(pl) pl.textContent = `Uploading… ${Math.round(prog)}%`;
  }, 200);
  try {
    const fd = new FormData(); fd.append('file', selectedFile);
    const res = await fetch(`${API_BASE}/logs/upload`, { method:'POST', body:fd });
    clearInterval(pt);
    if(pf) pf.style.width='100%'; if(pl) pl.textContent='Done!';
    if(!res.ok) throw new Error(await res.text()||`HTTP ${res.status}`);
    const data = await res.json();
    showUploadResult(data);
    showToast('Logs processed!', 'success');
    setTimeout(() => loadDashboard(), 500);
  } catch(err) {
    clearInterval(pt); if(pw) pw.style.display='none';
    showToast(`Upload failed: ${err.message}`, 'error');
  } finally { if(btn) btn.disabled = false; }
}

async function processFileLocally(file) {
  const btn = document.getElementById('upload-btn');
  const pw  = document.getElementById('progress-wrap');
  const pf  = document.getElementById('progress-fill');
  const pl  = document.getElementById('progress-label');
  if(btn) btn.disabled=true; if(pw) pw.style.display='block';
  let prog = 0;
  const pt = setInterval(() => {
    prog = Math.min(prog+20, 80);
    if(pf) pf.style.width=prog+'%';
    if(pl) pl.textContent=`Parsing… ${Math.round(prog)}%`;
  }, 150);
  try {
    const text      = await readFileAsText(file);
    const newEvents = parseLogText(text, file.name);
    clearInterval(pt);
    if(pf) pf.style.width='100%'; if(pl) pl.textContent='Processing complete!';
    newEvents.forEach(e => allEvents.push(e));
    const newAlerts = runLocalDetection(newEvents);
    newAlerts.forEach(a => pushAlert(a));
    showUploadResult({ eventsProcessed:newEvents.length, alertsGenerated:newAlerts.length, errors:0 });
    showToast(`Parsed ${newEvents.length} events, ${newAlerts.length} alert(s)!`, 'success');
    refreshAllUI();
  } catch(err) {
    clearInterval(pt); if(pw) pw.style.display='none';
    showToast(`Parse error: ${err.message}`, 'error');
  } finally { if(btn) btn.disabled=false; }
}

function readFileAsText(file) {
  return new Promise((res,rej) => {
    const r = new FileReader();
    r.onload  = e => res(e.target.result);
    r.onerror = () => rej(new Error('FileReader error'));
    r.readAsText(file);
  });
}

function parseLogText(text, filename) {
  const events = [];
  if (filename.toLowerCase().endsWith('.json')) {
    const arr = JSON.parse(text);
    (Array.isArray(arr)?arr:[arr]).forEach((node, i) => {
      const eType = (node.event||node.eventType||'UNKNOWN').toUpperCase();
      events.push({ id:'e-'+Date.now()+'-'+i, timestamp:node.timestamp||nowISO().slice(0,10),
        eventType:eType, user:node.user||node.source||'system',
        severity:(node.severity||SEV_MAP[eType]||'INFO').toUpperCase(),
        rawLine:`${node.timestamp||''} ${eType} ${node.user||'system'}`, source:'file-upload' });
    });
  } else {
    text.split('\n').forEach((line,i) => {
      line = line.trim(); if(!line||line.startsWith('#')) return;
      const parts = line.split(/\s+/);
      if(parts.length<2) return;
      const eType = parts[1].toUpperCase();
      events.push({ id:'e-'+Date.now()+'-'+i, timestamp:parts[0], eventType:eType,
        user:parts[2]||'system', severity:SEV_MAP[eType]||'INFO', rawLine:line, source:'file-upload' });
    });
  }
  return events;
}

function runLocalDetection(events) {
  const alerts = [];
  const failed = events.filter(e => e.eventType==='LOGIN_FAILED');
  const errors = events.filter(e => e.eventType==='ERROR');
  const warns  = events.filter(e => e.eventType==='WARNING');

  allRules.filter(r => r.enabled).forEach(r => {
    const matching = events.filter(e => e.eventType === r.eventType);
    if (matching.length >= r.threshold) {
      alerts.push(makeAlert(r.name, r.alertSeverity,
        `Rule '${r.name}' triggered: ${matching.length} '${r.eventType}' events (threshold: ${r.threshold}).`,
        r.ruleId, matching.length));
    }
  });

  // Per-user brute force (always active)
  const byUser = {};
  failed.forEach(e => { byUser[e.user] = (byUser[e.user]||0)+1; });
  Object.entries(byUser).forEach(([user, count]) => {
    if (count >= 3) {
      alerts.push(makeAlert('Brute Force Attempt Detected', count>=8?'CRITICAL':'HIGH',
        `User '${user}' had ${count} consecutive failed login attempts.`,
        'BRUTE_FORCE_DETECTION', count));
    }
  });

  return alerts;
}

function makeAlert(name, severity, reason, ruleName, count) {
  return { alertId:'ALT-'+Math.random().toString(36).substr(2,8).toUpperCase(),
    alertName:name, alertSeverity:severity, reason, ruleName,
    relatedEventCount:count, status:'NEW', alertTime:nowISO() };
}

function showUploadResult(data) {
  const card = document.getElementById('upload-result-card');
  const content = document.getElementById('upload-result-content');
  if (!card||!content) return;
  card.style.display = 'block';
  content.innerHTML = `
    <div class="result-success-banner">✅ Successfully processed ${data.eventsProcessed||0} log events</div>
    <div class="result-stats" style="margin-top:12px">
      <div class="result-stat"><span class="result-stat-value">${data.eventsProcessed||0}</span><span class="result-stat-label">Events</span></div>
      <div class="result-stat"><span class="result-stat-value">${data.alertsGenerated||0}</span><span class="result-stat-label">Alerts</span></div>
      <div class="result-stat"><span class="result-stat-value">${data.errors||0}</span><span class="result-stat-label">Errors</span></div>
    </div>
    ${(data.alertsGenerated||0)>0?`<p style="font-size:13px;color:var(--orange-warn);margin-top:10px">⚠️ ${data.alertsGenerated} alert(s) — <a href="#" onclick="showSection('alerts');return false" style="color:#00d4ff">View Alert Center</a></p>`:''}`;
}

/* ════════════════════════════════════════════════════════════════
   HTTP (LIVE MODE)
════════════════════════════════════════════════════════════════ */
async function fetchJSON(path) {
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal:AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

/* ════════════════════════════════════════════════════════════════
   UTILITIES
════════════════════════════════════════════════════════════════ */
function setText(id, text) { const el=document.getElementById(id); if(el) el.textContent=text; }

function updateBadge(id, count) {
  const el = document.getElementById(id);
  if (el) el.textContent = count > 999 ? '999+' : count;
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(ts) {
  if (!ts) return '—';
  try { return new Date(ts).toLocaleString('en-US',{month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}); }
  catch { return ts; }
}

function formatBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1024*1024) return (b/1024).toFixed(1) + ' KB';
  return (b/(1024*1024)).toFixed(1) + ' MB';
}

function eventTypeColor(type) {
  return { LOGIN_SUCCESS:'#06d6a0', LOGIN_FAILED:'#ff3d5a', LOGOUT:'#00aaff', ERROR:'#ff8c42', WARNING:'#ffd166' }[type] || '#7aa8cc';
}

function nowISO() { return new Date().toISOString().slice(0,19); }

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ════════════════════════════════════════════════════════════════
   TOAST
════════════════════════════════════════════════════════════════ */
function showToast(message, type='info') {
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${escHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('toast-fade'); setTimeout(()=>toast.remove(),300); }, 4000);
}

/* ════════════════════════════════════════════════════════════════
   SECTION: THREAT INTELLIGENCE
════════════════════════════════════════════════════════════════ */

// MITRE ATT&CK techniques relevant to SOC log events (educational)
const MITRE_TECHNIQUES = [
  { id:'T1110',   name:'Brute Force',           tactic:'Credential Access',   eventTypes:['LOGIN_FAILED']          },
  { id:'T1110.001',name:'Password Guessing',    tactic:'Credential Access',   eventTypes:['LOGIN_FAILED']          },
  { id:'T1110.003',name:'Password Spraying',    tactic:'Credential Access',   eventTypes:['LOGIN_FAILED']          },
  { id:'T1078',   name:'Valid Accounts',         tactic:'Initial Access',      eventTypes:['LOGIN_SUCCESS']         },
  { id:'T1499',   name:'Resource Exhaustion',    tactic:'Impact',              eventTypes:['ERROR','WARNING']       },
  { id:'T1486',   name:'Data Encrypted / DoS',   tactic:'Impact',              eventTypes:['ERROR']                 },
  { id:'T1070',   name:'Indicator Removal',      tactic:'Defense Evasion',     eventTypes:['LOGOUT']                },
  { id:'T1059',   name:'Command & Scripting',    tactic:'Execution',           eventTypes:['ERROR']                 },
];

// Simulated geo threat points [x%, y%, severity]
const GEO_SEEDS = [
  [18,35,'CRITICAL'],[22,40,'HIGH'],[75,28,'CRITICAL'],[80,45,'HIGH'],
  [50,25,'MEDIUM'], [60,20,'HIGH'], [30,55,'MEDIUM'], [88,38,'CRITICAL'],
  [12,60,'HIGH'],   [65,65,'MEDIUM'],[40,42,'HIGH'],  [55,50,'MEDIUM'],
  [70,30,'CRITICAL'],[25,30,'HIGH'],[85,55,'HIGH'],   [45,22,'MEDIUM'],
];

let velocityChart = null;
let threatMapAnimFrame = null;

function renderThreatIntel() {
  renderTopAttackers();
  renderIOCList();
  renderMitreGrid();
  initVelocityChart();
  drawThreatMap();
}

function renderTopAttackers() {
  const failedLogins = allEvents.filter(e => e.eventType === 'LOGIN_FAILED');
  const byUser = {};
  failedLogins.forEach(e => { byUser[e.user] = (byUser[e.user]||0)+1; });
  const sorted = Object.entries(byUser).sort((a,b) => b[1]-a[1]).slice(0,8);
  const maxCount = sorted[0]?.[1] || 1;

  const list = document.getElementById('top-attackers-list');
  const countEl = document.getElementById('intel-attacker-count');
  if (countEl) countEl.textContent = `${sorted.length} unique`;

  if (!list) return;
  if (!sorted.length) {
    list.innerHTML = `<div style="color:var(--text-muted);font-size:12px;padding:12px 0">No failed logins in current data</div>`;
    return;
  }

  list.innerHTML = sorted.map(([user, count], i) => {
    const pct  = Math.round((count / maxCount) * 100);
    const tier = i === 0 ? 'tier-1' : i < 3 ? 'tier-2' : 'tier-3';
    const col  = i === 0 ? '#ff3d5a' : i < 3 ? '#ff8c42' : '#ffd166';
    return `<div class="intel-row ${tier}">
      <span class="intel-rank">#${i+1}</span>
      <span class="intel-name">${escHtml(user)}</span>
      <div class="intel-bar-wrap"><div class="intel-bar" style="width:${pct}%;background:${col}"></div></div>
      <span class="intel-count">${count}×</span>
    </div>`;
  }).join('');
}

function renderIOCList() {
  const failedUsers = [...new Set(allEvents.filter(e=>e.eventType==='LOGIN_FAILED').map(e=>e.user))];
  const errorSources= [...new Set(allEvents.filter(e=>e.eventType==='ERROR').map(e=>e.user))];
  // Build IOC entries
  const iocs = [
    ...failedUsers.slice(0,4).map(u => ({ type:'USER', value:u, first: getFirstSeen(u,'LOGIN_FAILED') })),
    ...errorSources.slice(0,3).map(s => ({ type:'SERVICE', value:s, first: getFirstSeen(s,'ERROR') })),
  ];

  const list    = document.getElementById('ioc-list');
  const countEl = document.getElementById('ioc-count');
  if (countEl) countEl.textContent = `${iocs.length} indicator${iocs.length!==1?'s':''}`;
  if (!list) return;
  if (!iocs.length) {
    list.innerHTML = `<div style="color:var(--text-muted);font-size:12px;padding:12px 0">No IOCs derived yet</div>`;
    return;
  }
  list.innerHTML = iocs.map(ioc => `
    <div class="ioc-row">
      <span class="ioc-type">${escHtml(ioc.type)}</span>
      <span class="ioc-value">${escHtml(ioc.value)}</span>
      <span class="ioc-first-seen">${ioc.first ? formatDate(ioc.first) : '—'}</span>
    </div>`).join('');
}

function getFirstSeen(user, eventType) {
  const match = allEvents.find(e => e.user === user && e.eventType === eventType);
  return match?.timestamp || null;
}

function renderMitreGrid() {
  const grid = document.getElementById('mitre-grid');
  if (!grid) return;
  const presentTypes = new Set(allEvents.map(e => e.eventType));
  grid.innerHTML = MITRE_TECHNIQUES.map(t => {
    const hit = t.eventTypes.some(et => presentTypes.has(et));
    return `<div class="mitre-card ${hit?'hit':''}">
      <div class="mitre-id">${t.id}</div>
      <div class="mitre-name">${t.name}</div>
      <div class="mitre-tactic">${t.tactic}</div>
      ${hit ? `<span class="mitre-hit-badge">⚡ Detected in logs</span>` : ''}
    </div>`;
  }).join('');
}

function initVelocityChart() {
  const ctx = document.getElementById('velocityChart')?.getContext('2d');
  if (!ctx) return;
  if (velocityChart) { velocityChart.destroy(); }

  // Build per-minute counts from last 60 events
  const recentEvents = allEvents.slice(-60);
  const buckets = {};
  recentEvents.forEach(e => {
    const ts = e.timestamp || nowISO();
    const key = ts.slice(0,16); // YYYY-MM-DDTHH:MM
    buckets[key] = (buckets[key]||0)+1;
  });
  const labels = Object.keys(buckets).slice(-10).map(k => k.slice(11)); // HH:MM
  const data   = labels.map(k => buckets[Object.keys(buckets).find(b=>b.slice(11)===k)] || 0);

  velocityChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels.length ? labels : ['08:00','08:01','08:02','08:03','08:04','08:05','08:06','08:07','08:08','08:09'],
      datasets:[{ label:'Events/min', data: data.length ? data : [1,2,1,5,10,3,2,4,2,1],
        backgroundColor:'rgba(0,170,255,0.5)', borderColor:'#00aaff',
        borderWidth:1, borderRadius:4 }]
    },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false} },
      scales:{ x:{grid:{display:false},ticks:{font:{size:9}}},
               y:{grid:{color:'rgba(0,170,255,0.05)'},beginAtZero:true,ticks:{font:{size:10}}} }
    }
  });
}

function drawThreatMap() {
  const canvas = document.getElementById('threatMapCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // Draw world map background
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle = '#020c1b';
  ctx.fillRect(0,0,W,H);

  // Draw minimal world map silhouette with simple country-ish blobs
  drawMapSilhouette(ctx, W, H);

  // Draw grid lines
  ctx.strokeStyle = 'rgba(0,100,180,0.15)';
  ctx.lineWidth = 0.5;
  for(let x=0; x<W; x+=W/12) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for(let y=0; y<H; y+=H/6) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }

  // Get real attackers for dynamic dots
  const failedLogins = allEvents.filter(e => e.eventType === 'LOGIN_FAILED');
  const byUser = {};
  failedLogins.forEach(e => { byUser[e.user]=(byUser[e.user]||0)+1; });
  const attackers = Object.entries(byUser).sort((a,b)=>b[1]-a[1]);

  // Seed + dynamic dots
  const allDots = [
    ...GEO_SEEDS,
    ...attackers.slice(0,5).map(([,count], i) => {
      const base = GEO_SEEDS[i] || [50,50,'HIGH'];
      return [base[0]+Math.random()*8-4, base[1]+Math.random()*8-4, count>8?'CRITICAL':count>3?'HIGH':'MEDIUM'];
    })
  ];

  const colorMap = { CRITICAL:'#ff3d5a', HIGH:'#ff8c42', MEDIUM:'#ffd166' };

  allDots.forEach(([xp, yp, sev]) => {
    const x = (xp/100)*W;
    const y = (yp/100)*H;
    const col = colorMap[sev] || '#ffd166';
    const r = sev==='CRITICAL' ? 6 : sev==='HIGH' ? 4 : 3;

    // Outer glow pulse (static approximation)
    const grad = ctx.createRadialGradient(x,y,0,x,y,r*4);
    grad.addColorStop(0, col.replace(')',',0.35)').replace('rgb','rgba').replace('#ff3d5a','rgba(255,61,90,0.35)').replace('#ff8c42','rgba(255,140,66,0.25)').replace('#ffd166','rgba(255,209,102,0.2)'));
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x,y,r*4,0,Math.PI*2);
    ctx.fill();

    // Core dot
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Connection lines from top attacker dots to target (center-right = "your server")
  const targetX = W * 0.72, targetY = H * 0.42;
  ctx.fillStyle = '#00aaff';
  ctx.shadowColor = '#00aaff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(targetX, targetY, 5, 0, Math.PI*2);
  ctx.fill();
  ctx.shadowBlur = 0;

  allDots.filter(d => d[2]==='CRITICAL'||d[2]==='HIGH').slice(0,6).forEach(([xp,yp,sev]) => {
    const x = (xp/100)*W, y = (yp/100)*H;
    const col = colorMap[sev];
    const grad = ctx.createLinearGradient(x,y,targetX,targetY);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,170,255,0.1)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = sev==='CRITICAL'?1.5:0.8;
    ctx.setLineDash([4,6]);
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(targetX,targetY);
    ctx.stroke();
    ctx.setLineDash([]);
  });
}

function drawMapSilhouette(ctx, W, H) {
  // Simplified continental shapes as filled polygons
  ctx.fillStyle = 'rgba(0,60,130,0.25)';

  // North America
  ctx.beginPath();
  ctx.moveTo(W*0.06,H*0.12); ctx.lineTo(W*0.07,H*0.06); ctx.lineTo(W*0.15,H*0.05);
  ctx.lineTo(W*0.28,H*0.12); ctx.lineTo(W*0.30,H*0.22); ctx.lineTo(W*0.25,H*0.35);
  ctx.lineTo(W*0.22,H*0.55); ctx.lineTo(W*0.18,H*0.60); ctx.lineTo(W*0.16,H*0.52);
  ctx.lineTo(W*0.10,H*0.42); ctx.lineTo(W*0.07,H*0.30); ctx.closePath(); ctx.fill();

  // South America
  ctx.beginPath();
  ctx.moveTo(W*0.22,H*0.57); ctx.lineTo(W*0.28,H*0.58); ctx.lineTo(W*0.30,H*0.70);
  ctx.lineTo(W*0.26,H*0.88); ctx.lineTo(W*0.22,H*0.90); ctx.lineTo(W*0.18,H*0.78);
  ctx.lineTo(W*0.19,H*0.65); ctx.closePath(); ctx.fill();

  // Europe
  ctx.beginPath();
  ctx.moveTo(W*0.44,H*0.10); ctx.lineTo(W*0.52,H*0.08); ctx.lineTo(W*0.56,H*0.14);
  ctx.lineTo(W*0.54,H*0.28); ctx.lineTo(W*0.50,H*0.30); ctx.lineTo(W*0.46,H*0.26);
  ctx.lineTo(W*0.42,H*0.20); ctx.closePath(); ctx.fill();

  // Africa
  ctx.beginPath();
  ctx.moveTo(W*0.46,H*0.32); ctx.lineTo(W*0.56,H*0.30); ctx.lineTo(W*0.60,H*0.40);
  ctx.lineTo(W*0.58,H*0.62); ctx.lineTo(W*0.52,H*0.78); ctx.lineTo(W*0.47,H*0.72);
  ctx.lineTo(W*0.44,H*0.55); ctx.lineTo(W*0.44,H*0.40); ctx.closePath(); ctx.fill();

  // Asia
  ctx.beginPath();
  ctx.moveTo(W*0.56,H*0.08); ctx.lineTo(W*0.82,H*0.06); ctx.lineTo(W*0.92,H*0.14);
  ctx.lineTo(W*0.90,H*0.30); ctx.lineTo(W*0.82,H*0.40); ctx.lineTo(W*0.70,H*0.45);
  ctx.lineTo(W*0.62,H*0.40); ctx.lineTo(W*0.56,H*0.28); ctx.closePath(); ctx.fill();

  // Australia
  ctx.beginPath();
  ctx.moveTo(W*0.76,H*0.62); ctx.lineTo(W*0.86,H*0.60); ctx.lineTo(W*0.90,H*0.72);
  ctx.lineTo(W*0.85,H*0.80); ctx.lineTo(W*0.76,H*0.78); ctx.lineTo(W*0.73,H*0.70);
  ctx.closePath(); ctx.fill();
}

/* ════════════════════════════════════════════════════════════════
   SECTION: ANALYST NOTEBOOK
════════════════════════════════════════════════════════════════ */
let savedNotes    = [];
let editingNoteId = null;

function initNotebook() {
  // Load from localStorage if available
  try {
    const stored = localStorage.getItem('soc-notes');
    if (stored) savedNotes = JSON.parse(stored);
  } catch(_) {}
  renderNotesList();

  // Live markdown preview
  const textarea = document.getElementById('note-body');
  if (textarea) {
    textarea.addEventListener('input', () => {
      renderMarkdownPreview(textarea.value);
    });
  }
}

function renderMarkdownPreview(text) {
  const preview = document.getElementById('note-preview');
  if (!preview) return;
  preview.innerHTML = simpleMarkdown(text);
}

/** Minimal markdown → HTML (no external lib needed) */
function simpleMarkdown(md) {
  if (!md) return '<span style="color:var(--text-muted)">Preview will appear here…</span>';
  return md
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/^### (.+)$/gm,   '<h3>$1</h3>')
    .replace(/^## (.+)$/gm,    '<h2>$1</h2>')
    .replace(/^# (.+)$/gm,     '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,     '<em>$1</em>')
    .replace(/`(.+?)`/g,       '<code>$1</code>')
    .replace(/^---+$/gm,       '<hr>')
    .replace(/^> (.+)$/gm,     '<blockquote>$1</blockquote>')
    .replace(/^[-*] (.+)$/gm,  '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, s => `<ul>${s}</ul>`)
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function saveNote() {
  const title   = document.getElementById('note-title')?.value.trim();
  const body    = document.getElementById('note-body')?.value.trim();
  const severity= document.getElementById('note-severity')?.value || 'INFO';
  const tag     = document.getElementById('note-tag')?.value || 'General';

  if (!title) { showToast('Please enter a note title.', 'warning'); return; }
  if (!body)  { showToast('Note body cannot be empty.', 'warning'); return; }

  if (editingNoteId) {
    const idx = savedNotes.findIndex(n => n.id === editingNoteId);
    if (idx > -1) {
      savedNotes[idx] = { ...savedNotes[idx], title, body, severity, tag, updatedAt: nowISO() };
      showToast('Note updated!', 'success');
    }
    editingNoteId = null;
    setText('note-editor-title', 'New Note');
  } else {
    savedNotes.push({ id:'note-'+Date.now(), title, body, severity, tag, createdAt: nowISO() });
    showToast(`Note "${title}" saved!`, 'success');
  }

  persistNotes();
  renderNotesList();
  clearNote();
}

function clearNote() {
  ['note-title','note-body'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  document.getElementById('note-preview').innerHTML = '<span style="color:var(--text-muted)">Preview will appear here…</span>';
  editingNoteId = null;
  setText('note-editor-title', 'New Note');
}

function editNote(noteId) {
  const note = savedNotes.find(n => n.id === noteId);
  if (!note) return;
  editingNoteId = noteId;
  setText('note-editor-title', `Editing: ${note.title}`);
  const t = document.getElementById('note-title'); if(t) t.value = note.title;
  const b = document.getElementById('note-body');  if(b) { b.value = note.body; renderMarkdownPreview(note.body); }
  const s = document.getElementById('note-severity'); if(s) s.value = note.severity;
  const g = document.getElementById('note-tag'); if(g) g.value = note.tag;
  showToast(`Editing: "${note.title}"`, 'info');
}

function deleteNote(noteId) {
  savedNotes = savedNotes.filter(n => n.id !== noteId);
  persistNotes();
  renderNotesList();
  showToast('Note deleted', 'info');
}

function renderNotesList() {
  const list    = document.getElementById('notes-list');
  const countEl = document.getElementById('note-count');
  if (countEl) countEl.textContent = savedNotes.length;
  if (!list) return;

  if (!savedNotes.length) {
    list.innerHTML = `<div class="notes-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="40" height="40"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
      <p>No notes yet. Start writing your investigation findings!</p>
    </div>`;
    return;
  }

  list.innerHTML = [...savedNotes].reverse().map(note => `
    <div class="note-card sev-${note.severity}" onclick="editNote('${note.id}')">
      <div class="note-card-title">${escHtml(note.title)}</div>
      <div class="note-card-meta">
        <span class="sev-badge sev-${note.severity}" style="font-size:9px">${note.severity}</span>
        <span class="note-tag">${escHtml(note.tag)}</span>
        <span class="note-card-time">${formatDate(note.updatedAt||note.createdAt)}</span>
      </div>
      <div class="note-card-body">${escHtml(note.body)}</div>
      <div class="note-card-actions" onclick="event.stopPropagation()">
        <button class="note-action-btn" onclick="editNote('${note.id}')">✏ Edit</button>
        <button class="note-action-btn delete-btn" onclick="deleteNote('${note.id}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

function persistNotes() {
  try { localStorage.setItem('soc-notes', JSON.stringify(savedNotes)); } catch(_) {}
}

function exportNotes() {
  downloadJSON('soc-analyst-notes.json', savedNotes);
  showToast(`Exported ${savedNotes.length} note(s)`, 'success');
}

/* ════════════════════════════════════════════════════════════════
   THEME TOGGLE
════════════════════════════════════════════════════════════════ */
let lightMode = false;

function toggleTheme() {
  lightMode = !lightMode;
  document.body.classList.toggle('light-theme', lightMode);
  document.getElementById('theme-icon-dark').style.display  = lightMode ? 'none'  : 'block';
  document.getElementById('theme-icon-light').style.display = lightMode ? 'block' : 'none';
  try { localStorage.setItem('soc-theme', lightMode?'light':'dark'); } catch(_) {}
  showToast(lightMode ? '☀️ Light mode' : '🌙 Dark mode', 'info');
}

function loadThemePreference() {
  try {
    const saved = localStorage.getItem('soc-theme');
    if (saved === 'light') toggleTheme();
  } catch(_) {}
}

/* ════════════════════════════════════════════════════════════════
   EXTENDED showSection — wire up new sections
════════════════════════════════════════════════════════════════ */
// Patch the existing showSection to handle the new sections
const _originalShowSection = showSection;
// Override
window.showSection = function(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${name}`)?.classList.add('active');
  document.getElementById(`nav-${name}`)?.classList.add('active');
  const titles = {
    overview:'Overview', simulator:'Attack Simulator', upload:'Log Upload',
    events:'Live Event Viewer', alerts:'Alert Center', rules:'Detection Rules',
    search:'Search Dashboard', intel:'Threat Intelligence', notebook:'Analyst Notebook'
  };
  setText('topbar-title', titles[name] || name);
  if (name === 'events')   { demoMode ? filterEvents()  : refreshEvents(); }
  if (name === 'alerts')   { demoMode ? filterAlerts()  : refreshAlerts(); }
  if (name === 'search')   performSearch();
  if (name === 'rules')    renderRulesGrid();
  if (name === 'intel')    renderThreatIntel();
  if (name === 'notebook') { initNotebook(); }
};

// Re-wire the original global
showSection = window.showSection;

/* ════════════════════════════════════════════════════════════════
   EXTENDED INIT — add to DOMContentLoaded flow
════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  loadThemePreference();
  initNotebook();
});

