// Global state
let currentUser = {
    name: 'Alex Chen',
    email: 'alex@example.com',
    plan: 'Pro',
    emailVerified: true,
    lastLogin: '2 hours ago',
    lastLoginIP: '192.168.1.***'
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    updateUserInterface();
}

function setupEventListeners() {
    // Add any specific event listeners here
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

function updateUserInterface() {
    // Show/hide email verification banner
    const emailBanner = document.getElementById('emailVerificationBanner');
    if (!currentUser.emailVerified && emailBanner) {
        emailBanner.style.display = 'block';
    }

    // Update welcome message
    const welcomeText = document.querySelector('.welcome-text h1');
    if (welcomeText) {
        welcomeText.textContent = `Welcome back, ${currentUser.name}`;
    }

    const lastLoginText = document.querySelector('.welcome-text p');
    if (lastLoginText) {
        lastLoginText.innerHTML = `Last login: ${currentUser.lastLogin} from ${currentUser.lastLoginIP} • <a href="account.html#sessions" class="link">View sessions</a>`;
    }
}

function duplicatePreset(presetId) {
    showToast(`Preset ${presetId} duplicated successfully`);
}

function deletePreset(presetId) {
    if (confirm('Are you sure you want to delete this preset?')) {
        showToast(`Preset ${presetId} deleted successfully`);
    }
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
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

// Add CSS for loading spinner
const style = document.createElement('style');
style.textContent = `
    .loading-spinner {
        width: 16px;
        height: 16px;
        border: 2px solid transparent;
        border-top: 2px solid currentColor;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);