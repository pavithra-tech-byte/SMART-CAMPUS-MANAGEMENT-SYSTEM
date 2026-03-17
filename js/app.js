// ============================================
//   SMART CAMPUS — CORE APP LOGIC
// ============================================

let selectedRole = 'student';
let sidebarCollapsed = false;
let clockInterval = null;
let allCharts = {};

// ---- Login ----
function selectRole(role, btn) {
  selectedRole = role;
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function handleLogin(e) {
  e.preventDefault();
  AppState.currentRole = selectedRole;
  AppState.currentUser = RoleUsers[selectedRole];
  initApp();
}

function handleLogout() {
  document.getElementById('app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  // Destroy charts
  Object.values(allCharts).forEach(c => { try { c.destroy(); } catch(ex) {} });
  allCharts = {};
  if (clockInterval) clearInterval(clockInterval);
}

// ---- App init ----
function initApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');

  const role = AppState.currentRole;
  const user = AppState.currentUser;

  // Set user info
  document.getElementById('sidebar-username').textContent = user.name;
  document.getElementById('sidebar-role').textContent = RoleNames[role];
  document.getElementById('user-avatar').textContent = user.name[0];

  // Build sidebar nav
  buildSidebarNav(role);

  // Notifications
  buildNotifications(role);

  // Clock
  updateClock();
  clockInterval = setInterval(updateClock, 1000);

  // Load dashboard
  navigateTo('dashboard');
}

function buildSidebarNav(role) {
  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = '';
  const menu = NavMenus[role];
  let lastSection = '';
  menu.forEach(item => {
    if (item.section && item.section !== lastSection) {
      lastSection = item.section;
      const lbl = document.createElement('div');
      lbl.className = 'nav-section-label';
      lbl.textContent = item.section;
      nav.appendChild(lbl);
    }
    const el = document.createElement('div');
    el.className = 'nav-item';
    el.id = `nav-${item.id}`;
    el.innerHTML = `<span class="nav-icon">${item.icon}</span><span class="nav-label">${item.label}</span>`;
    el.onclick = () => navigateTo(item.id);
    nav.appendChild(el);
  });
}

function navigateTo(pageId) {
  AppState.currentPage = pageId;

  // Update active nav
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const activeNav = document.getElementById(`nav-${pageId}`);
  if (activeNav) activeNav.classList.add('active');

  // Update breadcrumb
  const role = AppState.currentRole;
  const menu = NavMenus[role];
  const item = menu.find(m => m.id === pageId);
  document.getElementById('breadcrumb').textContent = item ? item.label : 'Dashboard';

  // Destroy old charts
  Object.values(allCharts).forEach(c => { try { c.destroy(); } catch(ex) {} });
  allCharts = {};

  // Render page
  const content = document.getElementById('page-content');
  content.innerHTML = '';
  content.className = 'page-content page-animate';

  const rolePages = {
    student: { dashboard: renderStudentDashboard, 'gate-pass': renderGatePassPage, 'gate-history': renderGateHistory, 'qr-pass': renderQRPage, 'mess-booking': renderMessBooking, 'mess-menu': renderMessMenu },
    warden: { dashboard: renderWardenDashboard, 'pending-passes': renderPendingPasses, 'all-passes': renderAllPasses, students: renderStudentsPage },
    security: { dashboard: renderSecurityDashboard, scanner: renderScanner, 'entry-exit': renderEntryExit, 'active-passes': renderActivePasses },
    mess: { dashboard: renderMessDashboard, 'meal-counts': renderMealCounts, attendance: renderAttendance, 'menu-mgmt': renderMenuMgmt, feedback: renderFeedback },
    admin: { dashboard: renderAdminDashboard, 'campus-status': renderCampusStatus, 'pending-admin': renderPendingAdmin, 'all-students': renderAllStudents, 'mess-stats': renderMessStats, reports: renderReports },
  };

  const pages = rolePages[AppState.currentRole] || {};
  const renderer = pages[pageId];
  if (renderer) renderer();
  else content.innerHTML = `<div class="empty-state"><div class="empty-icon">🚧</div><p>This page is under construction</p></div>`;

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
  // Close notifications
  document.getElementById('notification-panel').classList.add('hidden');
}

// ---- Sidebar toggle ----
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const main = document.getElementById('main-content');
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle('mobile-open');
  } else {
    sidebarCollapsed = !sidebarCollapsed;
    sidebar.classList.toggle('collapsed', sidebarCollapsed);
    main.classList.toggle('expanded', sidebarCollapsed);
  }
}

// ---- Clock ----
function updateClock() {
  const el = document.getElementById('top-bar-time');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ---- Notifications ----
function buildNotifications(role) {
  const notifs = Notifications[role] || [];
  const list = document.getElementById('notif-list');
  list.innerHTML = '';
  notifs.forEach(n => {
    const colorMap = { green: 'var(--accent-green)', cyan: 'var(--accent-cyan)', orange: 'var(--accent-orange)', red: 'var(--accent-red)' };
    list.innerHTML += `<div class="notif-item">
      <div class="notif-dot" style="background:${colorMap[n.color] || 'var(--accent-primary)'}"></div>
      <div><div class="notif-text">${n.text}</div><div class="notif-time">${n.time}</div></div>
    </div>`;
  });
  document.getElementById('notif-badge').textContent = notifs.length;
}

function toggleNotifications() {
  document.getElementById('notification-panel').classList.toggle('hidden');
}

// ---- Toast ----
function showToast(msg, type = 'success') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ---- Modal helpers ----
function openModal(htmlContent) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = htmlContent;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}

function closeModal() {
  const m = document.getElementById('active-modal');
  if (m) m.remove();
}

// ---- Shared UI builders ----
function buildStatCard(icon, iconClass, value, label, change, changeDir, cardClass) {
  return `<div class="stat-card ${cardClass || ''}">
    <div class="stat-icon ${iconClass}">${icon}</div>
    <div class="stat-info">
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
      ${change ? `<div class="stat-change ${changeDir}">${changeDir === 'up' ? '↑' : '↓'} ${change}</div>` : ''}
    </div>
  </div>`;
}

function buildBadge(status) {
  const map = {
    pending: 'badge-pending',
    approved: 'badge-approved',
    rejected: 'badge-rejected',
    active: 'badge-active',
    inside: 'badge-in',
    outside: 'badge-out',
  };
  return `<span class="badge ${map[status] || 'badge-pending'}">${status}</span>`;
}

function statusDot(status) {
  const c = { approved: 'var(--accent-green)', pending: 'var(--accent-orange)', rejected: 'var(--accent-red)', inside: 'var(--accent-green)', outside: 'var(--accent-red)' };
  return `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${c[status] || '#aaa'};margin-right:6px;box-shadow:0 0 6px ${c[status] || '#aaa'}"></span>`;
}

function createChart(canvasId, config) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const chart = new Chart(canvas, config);
  allCharts[canvasId] = chart;
  return chart;
}

// Chart defaults
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;
