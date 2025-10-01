// Global state
let currentTab = 'profile';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    updateProviderButtons();
    
    // Handle hash navigation
    if (window.location.hash) {
        const tab = window.location.hash.substring(1);
        if (document.getElementById(tab)) {
            switchTab(tab);
        }
    }
}

function setupEventListeners() {
    // Tab navigation
    const navTabs = document.querySelectorAll('.nav-tab');
    navTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            switchTab(tabName);
        });
    });

    // Form submissions
    document.getElementById('profileForm').addEventListener('submit', handleProfileSubmit);
    document.getElementById('emailForm').addEventListener('submit', handleEmailSubmit);
    document.getElementById('passwordForm').addEventListener('submit', handlePasswordSubmit);
    document.getElementById('notificationsForm').addEventListener('submit', handleNotificationsSubmit);

    // Password strength checker
    document.getElementById('newPassword').addEventListener('input', checkPasswordStrength);
}

function initializeParticles() {
    const particlesContainer = document.getElementById('particles');
    
    for (let i = 0; i < 15; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.animationDelay = `${Math.random() * 3}s`;
        particle.style.animationDuration = `${2 + Math.random() * 2}s`;
        particlesContainer.appendChild(particle);
    }
}

function switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    currentTab = tabName;
    
    // Update URL hash
    window.location.hash = tabName;
}

function handleProfileSubmit(event) {
    event.preventDefault();
    showToast('Profile updated successfully');
}

function handleEmailSubmit(event) {
    event.preventDefault();
    const newEmail = document.getElementById('newEmail').value;
    showToast(`Verification email sent to ${newEmail}`);
}

function handlePasswordSubmit(event) {
    event.preventDefault();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    showToast('Password updated successfully');
}

function handleNotificationsSubmit(event) {
    event.preventDefault();
    showToast('Notification preferences saved');
}

function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const strengthBar = document.querySelector('.strength-fill');
    const strengthText = document.querySelector('.strength-text');
    
    let strength = 0;
    let text = 'Weak';
    let color = '#FF007A';
    
    if (password.length >= 8) strength += 25;
    if (password.match(/[a-z]/)) strength += 25;
    if (password.match(/[A-Z]/)) strength += 25;
    if (password.match(/[0-9]/)) strength += 25;
    
    if (strength >= 75) {
        text = 'Strong';
        color = '#6CFF57';
    } else if (strength >= 50) {
        text = 'Medium';
        color = '#FFC857';
    }
    
    strengthBar.style.width = `${strength}%`;
    strengthBar.style.background = color;
    strengthText.textContent = `Password strength: ${text}`;
}

function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const button = field.nextElementSibling;
    const eyeOpen = button.querySelector('.eye-open');
    const eyeClosed = button.querySelector('.eye-closed');
    
    if (field.type === 'password') {
        field.type = 'text';
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        field.type = 'password';
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
}

function uploadAvatar() {
    showToast('Avatar upload functionality would be implemented here');
}

function removeAvatar() {
    showToast('Avatar removed successfully');
}

function resetProfile() {
    if (confirm('Reset all profile changes?')) {
        document.getElementById('profileForm').reset();
        showToast('Profile form reset');
    }
}

function reauthenticate() {
    showToast('Re-authentication would be implemented here');
    document.getElementById('reauthBanner').style.display = 'none';
}

function disable2FA() {
    if (confirm('Are you sure you want to disable two-factor authentication?')) {
        showToast('2FA disabled successfully');
    }
}

function regenerateBackupCodes() {
    if (confirm('Generate new backup codes? This will invalidate existing codes.')) {
        showToast('New backup codes generated');
    }
}

function downloadBackupCodes() {
    showToast('Backup codes downloaded');
}

function toggleSelectAll() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.session-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

function revokeSelected() {
    const selected = document.querySelectorAll('.session-checkbox:checked');
    if (selected.length === 0) {
        showToast('No sessions selected', 'error');
        return;
    }
    
    if (confirm(`Revoke ${selected.length} selected session(s)?`)) {
        showToast(`${selected.length} session(s) revoked`);
    }
}

function revokeAllOthers() {
    if (confirm('Revoke all other sessions except the current one?')) {
        showToast('All other sessions revoked');
    }
}

function revokeSession(sessionId) {
    if (confirm('Revoke this session?')) {
        showToast('Session revoked successfully');
    }
}

function unsubscribeAll() {
    if (confirm('Unsubscribe from all marketing emails?')) {
        // Uncheck all marketing toggles
        document.getElementById('promotions').checked = false;
        document.getElementById('newsletter').checked = false;
        showToast('Unsubscribed from all marketing emails');
    }
}

function updateProviderButtons() {
    // Hide provider buttons that are already connected
    const connectedProviders = ['google', 'github'];
    connectedProviders.forEach(provider => {
        const button = document.querySelector(`.provider-btn.${provider}`);
        if (button) {
            button.style.display = 'none';
        }
    });
    
    // Show note if all providers are connected
    const visibleButtons = document.querySelectorAll('.provider-btn:not([style*="display: none"])');
    const note = document.querySelector('.connections-note');
    if (visibleButtons.length === 0 && note) {
        note.style.display = 'block';
    }
}

function connectProvider(provider) {
    showToast(`Connecting to ${provider}...`);
    // Simulate OAuth flow
    setTimeout(() => {
        showToast(`${provider} account connected successfully`);
        updateProviderButtons();
    }, 2000);
}

function unlinkProvider(provider) {
    if (confirm(`Unlink your ${provider} account? You'll need to use your password to sign in.`)) {
        showToast(`${provider} account unlinked`);
        updateProviderButtons();
    }
}

function requestExport() {
    if (confirm('Request a data export? You\'ll receive an email when it\'s ready.')) {
        showToast('Data export requested. You\'ll receive an email when ready.');
    }
}

function requestDeletion() {
    const confirmation = prompt('Type "DELETE" to confirm account deletion:');
    if (confirmation === 'DELETE') {
        showToast('Account deletion requested. You have 30 days to cancel.');
    } else if (confirmation !== null) {
        showToast('Account deletion cancelled - confirmation text did not match', 'error');
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    
    // Update toast color based on type
    if (type === 'error') {
        toast.style.borderColor = '#FF007A';
        toast.querySelector('svg').style.color = '#FF007A';
    } else {
        toast.style.borderColor = 'rgba(0, 255, 224, 0.2)';
        toast.querySelector('svg').style.color = '#6CFF57';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = 'index.html';
    }
}

// Add additional CSS for account-specific styles
const style = document.createElement('style');
style.textContent = `
    .page-header {
        text-align: center;
        margin-bottom: 48px;
    }
    
    .page-header h1 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 36px;
        font-weight: 700;
        color: var(--text-main);
        margin-bottom: 12px;
    }
    
    .page-header p {
        font-size: 18px;
        color: var(--text-mute);
    }
    
    .account-layout {
        display: grid;
        grid-template-columns: 280px 1fr;
        gap: 32px;
        align-items: start;
    }
    
    .account-nav {
        padding: 24px;
        position: sticky;
        top: 120px;
    }
    
    .nav-tabs {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    
    .nav-tab {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px;
        background: none;
        border: none;
        color: var(--text-mute);
        cursor: pointer;
        border-radius: 8px;
        transition: all 0.3s ease;
        font-family: inherit;
        font-size: 14px;
        font-weight: 500;
        text-align: left;
        width: 100%;
    }
    
    .nav-tab:hover {
        color: var(--cyber-cyan);
        background: rgba(0, 255, 224, 0.1);
    }
    
    .nav-tab.active {
        color: var(--cyber-cyan);
        background: rgba(0, 255, 224, 0.15);
        border: 1px solid var(--glass-border);
        box-shadow: 0 0 12px var(--glass-glow);
    }
    
    .account-content {
        min-height: 600px;
    }
    
    .tab-content {
        display: none;
    }
    
    .tab-content.active {
        display: block;
    }
    
    .tab-header {
        margin-bottom: 32px;
    }
    
    .tab-header h2 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 28px;
        font-weight: 700;
        color: var(--text-main);
        margin-bottom: 8px;
    }
    
    .tab-header p {
        font-size: 16px;
        color: var(--text-mute);
    }
    
    .profile-form {
        padding: 32px;
        margin-bottom: 32px;
    }
    
    .form-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 24px;
        margin-bottom: 24px;
    }
    
    .form-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    
    .form-group label {
        font-size: 14px;
        font-weight: 500;
        color: var(--text-main);
    }
    
    .form-input {
        padding: 12px 16px;
        background: transparent;
        color: var(--text-main);
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        outline: none;
        transition: all 0.3s ease;
        font-family: inherit;
        font-size: 14px;
    }
    
    .form-input::placeholder {
        color: var(--text-mute);
    }
    
    .form-input:focus {
        border-color: var(--cyber-cyan);
        box-shadow: 0 0 8px rgba(0, 255, 224, 0.2);
    }
    
    .form-input:read-only {
        background: rgba(0, 255, 224, 0.05);
        cursor: not-allowed;
    }
    
    .form-help {
        font-size: 12px;
        color: var(--text-mute);
    }
    
    .form-actions {
        display: flex;
        gap: 16px;
        justify-content: flex-end;
        margin-top: 32px;
    }
    
    .avatar-upload {
        display: flex;
        align-items: center;
        gap: 16px;
    }
    
    .current-avatar .user-avatar {
        width: 64px;
        height: 64px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--cyber-cyan);
    }
    
    .avatar-actions {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    
    .profile-links {
        padding: 24px;
    }
    
    .profile-links h3 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main);
        margin-bottom: 16px;
    }
    
    .link-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    
    .profile-link {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        color: var(--text-mute);
        text-decoration: none;
        border-radius: 8px;
        transition: all 0.3s ease;
        border: 1px solid transparent;
    }
    
    .profile-link:hover {
        color: var(--cyber-cyan);
        background: rgba(0, 255, 224, 0.1);
        border-color: var(--glass-border);
    }
    
    .alert-info {
        background: rgba(0, 255, 224, 0.1);
        border-color: var(--cyber-cyan);
        color: var(--cyber-cyan);
    }
    
    .security-sections {
        display: flex;
        flex-direction: column;
        gap: 32px;
    }
    
    .security-section {
        padding: 32px;
    }
    
    .security-section h3 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 20px;
        font-weight: 600;
        color: var(--text-main);
        margin-bottom: 20px;
    }
    
    .current-setting {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 20px;
        padding: 16px;
        background: rgba(0, 255, 224, 0.05);
        border-radius: 8px;
        border: 1px solid var(--glass-border);
    }
    
    .setting-label {
        font-weight: 500;
        color: var(--text-mute);
    }
    
    .setting-value {
        color: var(--text-main);
        font-weight: 500;
    }
    
    .security-form {
        display: flex;
        flex-direction: column;
        gap: 20px;
        margin-bottom: 16px;
    }
    
    .password-input {
        position: relative;
    }
    
    .password-toggle {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        color: var(--text-mute);
        cursor: pointer;
        transition: color 0.3s ease;
        padding: 4px;
    }
    
    .password-toggle:hover {
        color: var(--cyber-cyan);
    }
    
    .password-strength {
        margin-top: 8px;
    }
    
    .strength-bar {
        width: 100%;
        height: 4px;
        background: rgba(0, 255, 224, 0.1);
        border-radius: 2px;
        overflow: hidden;
        margin-bottom: 4px;
    }
    
    .strength-fill {
        height: 100%;
        background: var(--hack-magenta);
        border-radius: 2px;
        transition: all 0.3s ease;
        width: 0%;
    }
    
    .strength-text {
        font-size: 12px;
        color: var(--text-mute);
    }
    
    .tfa-info {
        margin-bottom: 20px;
    }
    
    .tfa-info p {
        color: var(--text-mute);
        margin-bottom: 4px;
    }
    
    .tfa-actions {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
    }
    
    .security-links {
        padding: 24px;
        margin-top: 32px;
    }
    
    .sessions-actions {
        padding: 20px;
        margin-bottom: 24px;
    }
    
    .bulk-actions {
        display: flex;
        gap: 12px;
    }
    
    .sessions-table {
        padding: 0;
        margin-bottom: 32px;
    }
    
    .sessions-table table {
        width: 100%;
        border-collapse: collapse;
    }
    
    .sessions-table th {
        padding: 16px;
        text-align: left;
        font-weight: 600;
        color: var(--cyber-cyan);
        border-bottom: 1px solid var(--glass-border);
        font-size: 14px;
    }
    
    .sessions-table td {
        padding: 16px;
        border-bottom: 1px solid rgba(0, 255, 224, 0.1);
        font-size: 14px;
        color: var(--text-main);
    }
    
    .sessions-table tr:hover {
        background: rgba(0, 255, 224, 0.05);
    }
    
    .current-session {
        background: rgba(0, 255, 224, 0.1);
    }
    
    .device-info {
        display: flex;
        align-items: center;
        gap: 12px;
    }
    
    .device-icon {
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 255, 224, 0.1);
        border-radius: 6px;
        color: var(--cyber-cyan);
        flex-shrink: 0;
    }
    
    .device-details strong {
        display: block;
        color: var(--text-main);
        font-weight: 500;
    }
    
    .current-badge {
        font-size: 12px;
        color: var(--signal-green);
        font-weight: 500;
    }
    
    .sessions-help {
        padding: 24px;
    }
    
    .notifications-form {
        padding: 32px;
    }
    
    .notification-section {
        margin-bottom: 32px;
        padding-bottom: 24px;
        border-bottom: 1px solid var(--glass-border);
    }
    
    .notification-section:last-child {
        border-bottom: none;
        margin-bottom: 0;
    }
    
    .notification-section h3 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main);
        margin-bottom: 8px;
    }
    
    .section-desc {
        color: var(--text-mute);
        margin-bottom: 20px;
    }
    
    .notification-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        background: rgba(0, 255, 224, 0.05);
        margin-bottom: 12px;
    }
    
    .notification-info strong {
        display: block;
        color: var(--text-main);
        font-weight: 500;
        margin-bottom: 4px;
    }
    
    .notification-info span {
        color: var(--text-mute);
        font-size: 14px;
    }
    
    .toggle-switch {
        position: relative;
        width: 50px;
        height: 24px;
    }
    
    .toggle-switch input {
        opacity: 0;
        width: 0;
        height: 0;
    }
    
    .toggle-switch label {
        position: absolute;
        cursor: pointer;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: var(--glass-bg);
        border: 1px solid var(--glass-border);
        border-radius: 24px;
        transition: all 0.3s ease;
    }
    
    .toggle-switch label:before {
        position: absolute;
        content: "";
        height: 18px;
        width: 18px;
        left: 2px;
        bottom: 2px;
        background: var(--text-mute);
        border-radius: 50%;
        transition: all 0.3s ease;
    }
    
    .toggle-switch input:checked + label {
        background: rgba(0, 255, 224, 0.2);
        border-color: var(--cyber-cyan);
    }
    
    .toggle-switch input:checked + label:before {
        transform: translateX(26px);
        background: var(--cyber-cyan);
    }
    
    .notifications-help {
        padding: 24px;
        margin-top: 32px;
    }
    
    .connections-list {
        padding: 24px;
        margin-bottom: 32px;
    }
    
    .connection-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px;
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        background: rgba(0, 255, 224, 0.05);
        margin-bottom: 16px;
    }
    
    .connection-info {
        display: flex;
        align-items: center;
        gap: 16px;
    }
    
    .connection-icon {
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        flex-shrink: 0;
    }
    
    .connection-icon.google {
        background: rgba(66, 133, 244, 0.1);
        color: #4285F4;
    }
    
    .connection-icon.github {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
    }
    
    .connection-details strong {
        display: block;
        color: var(--text-main);
        font-weight: 500;
        margin-bottom: 4px;
    }
    
    .connection-details span {
        display: block;
        color: var(--text-mute);
        font-size: 14px;
        margin-bottom: 2px;
    }
    
    .connection-details small {
        color: var(--text-mute);
        font-size: 12px;
    }
    
    .add-connections {
        padding: 24px;
        margin-bottom: 32px;
    }
    
    .add-connections h3 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main);
        margin-bottom: 8px;
    }
    
    .add-connections p {
        color: var(--text-mute);
        margin-bottom: 20px;
    }
    
    .provider-buttons {
        display: flex;
        gap: 12px;
        margin-bottom: 16px;
    }
    
    .provider-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 20px;
        border: 1px solid var(--glass-border);
        border-radius: 8px;
        background: var(--glass-bg);
        color: var(--text-main);
        cursor: pointer;
        transition: all 0.3s ease;
        font-family: inherit;
        font-size: 14px;
        font-weight: 500;
    }
    
    .provider-btn.google:hover {
        border-color: #4285F4;
        box-shadow: 0 0 12px rgba(66, 133, 244, 0.3);
    }
    
    .provider-btn.github:hover {
        border-color: #ffffff;
        box-shadow: 0 0 12px rgba(255, 255, 255, 0.3);
    }
    
    .connections-note {
        color: var(--text-mute);
        font-size: 14px;
        text-align: center;
        display: none;
    }
    
    .connections-help {
        padding: 24px;
    }
    
    .privacy-sections {
        display: flex;
        flex-direction: column;
        gap: 32px;
    }
    
    .privacy-section {
        padding: 32px;
    }
    
    .privacy-section h3 {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 20px;
        font-weight: 600;
        color: var(--text-main);
        margin-bottom: 16px;
    }
    
    .privacy-content p {
        color: var(--text-mute);
        margin-bottom: 20px;
        line-height: 1.6;
    }
    
    .export-status {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 20px;
        padding: 16px;
        background: rgba(0, 255, 224, 0.05);
        border-radius: 8px;
        border: 1px solid var(--glass-border);
    }
    
    .status-label {
        font-weight: 500;
        color: var(--text-mute);
    }
    
    .status-value {
        color: var(--text-main);
        font-weight: 500;
    }
    
    .danger-section {
        border-color: var(--hack-magenta);
        background: rgba(255, 0, 122, 0.05);
    }
    
    .danger-warning {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 16px;
        background: rgba(255, 0, 122, 0.1);
        border: 1px solid var(--hack-magenta);
        border-radius: 8px;
        margin-bottom: 20px;
    }
    
    .danger-warning svg {
        color: var(--hack-magenta);
        flex-shrink: 0;
        margin-top: 2px;
    }
    
    .danger-warning span {
        color: var(--hack-magenta);
        font-size: 14px;
        line-height: 1.5;
    }
    
    .danger-button {
        padding: 12px 24px;
        border: 2px solid var(--hack-magenta);
        border-radius: 8px;
        background: transparent;
        color: var(--hack-magenta);
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        font-family: inherit;
        font-size: 14px;
    }
    
    .danger-button:hover {
        background: rgba(255, 0, 122, 0.1);
        box-shadow: 0 0 12px rgba(255, 0, 122, 0.3);
    }
    
    .residency-info {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    
    .residency-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        background: rgba(0, 255, 224, 0.05);
        border-radius: 6px;
        border: 1px solid var(--glass-border);
    }
    
    .residency-label {
        font-weight: 500;
        color: var(--text-mute);
        min-width: 120px;
    }
    
    .residency-value {
        color: var(--text-main);
        font-weight: 500;
    }
    
    .privacy-help {
        padding: 24px;
        margin-top: 32px;
    }
    
    @media (max-width: 1024px) {
        .account-layout {
            grid-template-columns: 1fr;
            gap: 24px;
        }
        
        .account-nav {
            position: static;
        }
        
        .nav-tabs {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 8px;
        }
        
        .form-row {
            grid-template-columns: 1fr;
        }
        
        .avatar-upload {
            flex-direction: column;
            align-items: flex-start;
        }
        
        .bulk-actions {
            flex-direction: column;
        }
        
        .provider-buttons {
            flex-direction: column;
        }
    }
    
    @media (max-width: 768px) {
        .container {
            padding: 0 16px;
        }
        
        .page-header h1 {
            font-size: 28px;
        }
        
        .tab-header h2 {
            font-size: 24px;
        }
        
        .profile-form,
        .security-section,
        .notifications-form,
        .connections-list,
        .add-connections,
        .privacy-section {
            padding: 20px;
        }
        
        .form-actions {
            flex-direction: column;
        }
        
        .tfa-actions {
            flex-direction: column;
        }
        
        .sessions-table {
            font-size: 12px;
        }
        
        .sessions-table th,
        .sessions-table td {
            padding: 12px 8px;
        }
        
        .notification-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
        }
        
        .connection-item {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
        }
    }
`;
document.head.appendChild(style);