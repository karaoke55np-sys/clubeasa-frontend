/* ================= CLUBEASA MAIN DASHBOARD APP ================= */

const API_URL = 'https://clubeasa-backend.onrender.com';

let currentUser  = null;
let isSubscribed = false;

document.addEventListener('DOMContentLoaded', () => {
    initModeSwitcher();
    initModuleCards();
    initAuthForms();
    checkSession();
    hideLoading();
});

function hideLoading() {
    setTimeout(() => {
        const loader = document.getElementById('loading-overlay');
        if (loader) loader.style.display = 'none';
    }, 800);
}

// ── Mode switcher ─────────────────────────────────────────────
function initModeSwitcher() {
    const savedMode = localStorage.getItem('clubeasa_mode') || 'dark';
    applyMode(savedMode);
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            applyMode(btn.dataset.mode);
            localStorage.setItem('clubeasa_mode', btn.dataset.mode);
        });
    });
}

function applyMode(mode) {
    document.body.classList.remove('light-mode', 'yellow-tint');
    if (mode === 'light')  document.body.classList.add('light-mode');
    if (mode === 'yellow') document.body.classList.add('yellow-tint');
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
}

// ── Module cards ──────────────────────────────────────────────
function initModuleCards() {
    document.querySelectorAll('.module-card:not(.coming-soon)').forEach(card => {
        card.addEventListener('click', () => {
            const path = card.dataset.path;
            if (path) window.location.href = path;
        });
    });
}

// ── Session check ─────────────────────────────────────────────
async function checkSession() {
    const token  = localStorage.getItem('clubeasa_token');
    const userId = localStorage.getItem('clubeasa_userId');

    if (!token || !userId) { showLoginBtn(); return; }

    // Restore cached user immediately for snappy UI
    const cached = localStorage.getItem('clubeasa_user');
    if (cached) {
        currentUser = JSON.parse(cached);
        showUserInfo(currentUser);
    }

    // Then fetch live subscription status
    try {
        const controller = new AbortController();
        const timeoutId  = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(`${API_URL}/api/payment/status`, {
            headers: { 'Authorization': `Bearer ${token}` },
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.ok) {
            const data = await res.json();
            isSubscribed = data.isSubscribed || false;
            if (data.expiry)  localStorage.setItem('clubeasa_expiry',  data.expiry);
            if (data.modules) localStorage.setItem('clubeasa_modules', JSON.stringify(data.modules));
            if (data.moduleAccess) localStorage.setItem('clubeasa_moduleAccess', JSON.stringify(data.moduleAccess));
            if (!isSubscribed) {
                localStorage.removeItem('clubeasa_expiry');
                localStorage.removeItem('clubeasa_modules');
                localStorage.removeItem('clubeasa_moduleAccess');
            }
            updateSubscriptionUI();
        } else if (res.status === 401) {
            logout();
        } else {
            // Fall back to cached values
            const expiry = localStorage.getItem('clubeasa_expiry');
            isSubscribed = expiry ? new Date() < new Date(expiry) : false;
            updateSubscriptionUI();
        }
    } catch(e) {
        // Network error — use cached values
        const expiry = localStorage.getItem('clubeasa_expiry');
        isSubscribed = expiry ? new Date() < new Date(expiry) : false;
        updateSubscriptionUI();
        if (!cached) showLoginBtn();
    }
}

function showUserInfo(user) {
    const userInfo   = document.getElementById('user-info');
    const loginBtn   = document.getElementById('login-nav-btn');
    const userNameEl = document.getElementById('user-name');
    if (userInfo)   userInfo.style.display   = 'flex';
    if (loginBtn)   loginBtn.style.display   = 'none';
    if (userNameEl) userNameEl.textContent   = user.name || user.email;
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.onclick = null;
        logoutBtn.addEventListener('click', logout);
    }
}

function showLoginBtn() {
    const userInfo = document.getElementById('user-info');
    const loginBtn = document.getElementById('login-nav-btn');
    if (userInfo) userInfo.style.display = 'none';
    if (loginBtn) {
        loginBtn.style.display = 'flex';
        loginBtn.onclick = null;
        loginBtn.addEventListener('click', () => showModal('login-modal'));
    }
}

// ── Module name helpers ───────────────────────────────────────
const MODULE_NAMES = {
    '07': 'Module 07',
    '10': 'Module 10'
};

function getOwnedModules() {
    try {
        const stored = localStorage.getItem('clubeasa_modules');
        return stored ? JSON.parse(stored) : [];
    } catch { return []; }
}

function getDaysRemaining() {
    const expiry = localStorage.getItem('clubeasa_expiry');
    if (!expiry) return null;
    const diffMs = new Date(expiry) - new Date();
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// Read per-module access map from localStorage
function getModuleAccess() {
    try {
        const stored = localStorage.getItem('clubeasa_moduleAccess');
        return stored ? JSON.parse(stored) : {};
    } catch { return {}; }
}

// Days remaining for a specific module
function getModuleDaysLeft(moduleId) {
    const access = getModuleAccess();
    const info = access[moduleId];
    if (!info || !info.expiry) return null;
    const diffMs = new Date(info.expiry) - new Date();
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function updateSubscriptionUI() {
    const ctaTitle   = document.getElementById('cta-title');
    const ctaMessage = document.getElementById('cta-message');
    const ctaButtons = document.getElementById('cta-buttons');

    const owned = getOwnedModules();

    if (isSubscribed && owned.length > 0) {
        // Build a per-module description: "Module 07 (30d) · Module 10 (60d)"
        const parts = owned.map(m => {
            const name = MODULE_NAMES[m] || `Module ${m}`;
            const d    = getModuleDaysLeft(m);
            if (d === null) return name;
            return `${name} (${d}d left)`;
        });
        const label = parts.join(' · ');

        if (ctaTitle)   ctaTitle.textContent   = 'Pro Access Active';
        if (ctaMessage) ctaMessage.textContent = `Access: ${label}`;
        if (ctaButtons) {
            // If they own only one module, encourage buying the other
            const allModules = Object.keys(MODULE_NAMES);
            const missing    = allModules.filter(m => !owned.includes(m));
            if (missing.length > 0) {
                ctaButtons.innerHTML = `
                    <span style="color:var(--accent-color);font-family:'Orbitron',sans-serif;font-size:13px;margin-right:12px;">
                        <i class="fas fa-check-circle"></i> Subscribed
                    </span>
                    <a href="buy-modules.html" class="btn-primary"
                       style="text-decoration:none;display:inline-flex;align-items:center;gap:8px;padding:10px 24px;">
                        <i class="fas fa-plus"></i> Add ${missing.map(m => MODULE_NAMES[m]).join(', ')}
                    </a>`;
            } else {
                ctaButtons.innerHTML = `
                    <span style="color:var(--accent-color);font-family:'Orbitron',sans-serif;font-size:13px;">
                        <i class="fas fa-check-circle"></i> All modules subscribed
                    </span>`;
            }
        }

        // Mark module cards on the dashboard with per-module days-left badges
        markModuleCardsOwned(owned);
    }
}

function markModuleCardsOwned(ownedModules) {
    ownedModules.forEach(mod => {
        const card = document.querySelector(`.module-card[data-module="${mod}"]`);
        if (!card) return;

        // Remove old badge if present
        const oldBadge = card.querySelector('.owned-days-badge');
        if (oldBadge) oldBadge.remove();

        // Add new badge with module-specific days
        const statsRow = card.querySelector('.module-stats');
        if (statsRow) {
            const daysLeft = getModuleDaysLeft(mod);
            const badge = document.createElement('span');
            badge.className = 'owned-days-badge';
            badge.style.cssText = 'background:rgba(0,255,136,0.15);color:var(--accent-color);border:1px solid rgba(0,255,136,0.3);padding:2px 10px;border-radius:12px;font-size:11px;font-weight:600;';
            badge.innerHTML = daysLeft !== null
                ? `<i class="fas fa-unlock"></i> Unlocked · ${daysLeft}d left`
                : `<i class="fas fa-unlock"></i> Unlocked`;
            statsRow.appendChild(badge);
        }
    });
}

function logout() {
    localStorage.removeItem('clubeasa_token');
    localStorage.removeItem('clubeasa_userId');
    localStorage.removeItem('clubeasa_email');
    localStorage.removeItem('clubeasa_user');
    localStorage.removeItem('clubeasa_expiry');
    localStorage.removeItem('clubeasa_subscribed');
    localStorage.removeItem('clubeasa_modules');
    localStorage.removeItem('clubeasa_moduleAccess');
    currentUser  = null;
    isSubscribed = false;
    showLoginBtn();
    showToast('Logged out successfully', 'info');
}

// ── Auth forms ────────────────────────────────────────────────
function initAuthForms() {
    // Login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email    = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            try {
                showToast('Logging in...', 'info');
                const res  = await fetch(`${API_URL}/api/auth/login`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (res.ok) {
                    localStorage.setItem('clubeasa_token',  data.token);
                    localStorage.setItem('clubeasa_userId', data.user.id);
                    localStorage.setItem('clubeasa_email',  data.user.email);
                    localStorage.setItem('clubeasa_user',   JSON.stringify(data.user));
                    currentUser  = data.user;
                    isSubscribed = data.user.isSubscribed || false;
                    if (data.user.subscriptionExpiry) localStorage.setItem('clubeasa_expiry', data.user.subscriptionExpiry);
                    showUserInfo(data.user);
                    updateSubscriptionUI();
                    closeModal('login-modal');
                    showToast(`Welcome back, ${data.user.name}!`, 'success');
                } else {
                    showToast(data.error || 'Login failed', 'error');
                }
            } catch(e) { showToast('Network error. Please try again.', 'error'); }
        });
    }

    // Register
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name     = document.getElementById('signup-name').value.trim();
            const email    = document.getElementById('signup-email').value.trim();
            const password = document.getElementById('signup-password').value;
            if (password.length < 6) { showToast('Password must be at least 6 characters', 'warning'); return; }
            try {
                showToast('Creating account...', 'info');
                const res  = await fetch(`${API_URL}/api/auth/register`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                const data = await res.json();
                if (res.ok) {
                    // New flow: account created but unverified → show "check your email" modal
                    closeModal('signup-modal');
                    showCheckEmailModal(data.email || email);
                } else {
                    if (data.unverified) {
                        // Existing unverified account → offer resend
                        closeModal('signup-modal');
                        showCheckEmailModal(email, true);
                    } else {
                        showToast(data.error || 'Registration failed', 'error');
                    }
                }
            } catch(e) { showToast('Network error. Please try again.', 'error'); }
        });
    }

    // Forgot password
    const forgotForm = document.getElementById('forgot-password-form');
    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('reset-email').value.trim();
            try {
                showToast('Sending reset link...', 'info');
                const res  = await fetch(`${API_URL}/api/password-reset/forgot-password`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                });
                const data = await res.json();
                if (res.ok) {
                    closeModal('forgot-password-modal');
                    showToast(data.message || 'Check your email for the reset link!', 'success');
                } else {
                    showToast(data.error || 'Failed to send reset link', 'error');
                }
            } catch(e) { showToast('Network error. Please try again.', 'error'); }
        });
    }
}

// Modal shown after registration: "check your email" with resend option
function showCheckEmailModal(email, isExisting = false) {
    const existing = document.getElementById('check-email-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'check-email-modal';
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content slide-up" style="max-width:460px;">
            <div class="modal-header">
                <h3><i class="fas fa-envelope-open-text"></i> Check Your Email</h3>
                <button class="close-btn" onclick="closeModal('check-email-modal')">&times;</button>
            </div>
            <div class="modal-body" style="text-align:center;padding:20px 24px;">
                <div style="font-size:60px;color:var(--primary-color);margin-bottom:16px;">
                    <i class="fas fa-paper-plane"></i>
                </div>
                <p style="color:rgba(255,255,255,0.9);font-size:15px;margin-bottom:8px;">
                    ${isExisting
                        ? 'An unverified account already exists with this email.'
                        : 'Your account has been created!'}
                </p>
                <p style="color:rgba(255,255,255,0.75);font-size:14px;line-height:1.6;">
                    We've sent a verification link to:<br>
                    <strong style="color:var(--primary-color);">${email}</strong>
                </p>
                <p style="color:rgba(255,255,255,0.6);font-size:13px;margin-top:16px;">
                    Click the link in the email to activate your account.<br>
                    The link will expire in 24 hours.
                </p>
                <p style="color:rgba(255,255,255,0.5);font-size:12px;margin-top:12px;">
                    Didn't receive it? Check your spam folder, or click resend below.
                </p>
                <div style="margin-top:24px;">
                    <button id="resend-verify-btn" class="btn-primary" style="padding:10px 24px;">
                        <i class="fas fa-redo"></i> Resend Verification Email
                    </button>
                    <p id="resend-verify-status" style="margin-top:12px;font-size:13px;color:rgba(255,255,255,0.7);"></p>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('resend-verify-btn').addEventListener('click', async () => {
        const btn = document.getElementById('resend-verify-btn');
        const status = document.getElementById('resend-verify-status');
        btn.disabled = true;
        status.textContent = 'Sending...';
        status.style.color = 'rgba(255,255,255,0.7)';
        try {
            const res = await fetch(`${API_URL}/api/auth/resend-verification`, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ email })
            });
            const data = await res.json();
            if (res.ok) {
                status.textContent = data.message || 'Verification email sent!';
                status.style.color = '#69f0ae';
            } else {
                status.textContent = data.error || 'Failed to send. Please try again.';
                status.style.color = '#ff8a80';
            }
        } catch (e) {
            status.textContent = 'Network error. Please try again.';
            status.style.color = '#ff8a80';
        } finally {
            setTimeout(() => { btn.disabled = false; }, 3000);
        }
    });
}

function showResetLinkModal(resetUrl) {
    const existing = document.getElementById('reset-link-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'reset-link-modal';
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content slide-up" style="max-width:460px;">
            <div class="modal-header">
                <h3><i class="fas fa-key"></i> Password Reset Link</h3>
                <button class="close-btn" onclick="closeModal('reset-link-modal')">&times;</button>
            </div>
            <div class="modal-body">
                <p style="margin-bottom:16px;color:rgba(255,255,255,0.7);">Click the button below to reset your password. This link expires in 1 hour.</p>
                <a href="${resetUrl}" target="_blank" class="btn primary full-width"
                   style="display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;margin-bottom:12px;">
                    <i class="fas fa-external-link-alt"></i> Open Reset Page
                </a>
                <p style="font-size:11px;color:rgba(255,255,255,0.4);word-break:break-all;">${resetUrl}</p>
            </div>
        </div>`;
    document.body.appendChild(modal);
}

// ── Modals ────────────────────────────────────────────────────
function showModal(modalId)  { const m = document.getElementById(modalId); if (m) m.style.display = 'flex'; }
function closeModal(modalId) { const m = document.getElementById(modalId); if (m) m.style.display = 'none'; }
function showLoginModal()    { closeModal('signup-modal'); closeModal('forgot-password-modal'); showModal('login-modal'); }
function showSignupModal()   { closeModal('login-modal'); showModal('signup-modal'); }
function showForgotPasswordModal() { closeModal('login-modal'); showModal('forgot-password-modal'); }

document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) e.target.style.display = 'none';
});

// ── Toast ─────────────────────────────────────────────────────
function showToast(message, type = 'info') {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const icons = { success: 'check-circle', error: 'times-circle', warning: 'exclamation-triangle', info: 'info-circle' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="fas fa-${icons[type]||'info-circle'}"></i> ${message}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
