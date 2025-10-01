// Global state
let currentAuthMode = 'login';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    updateAuthForm();
}

function setupEventListeners() {
    // Form submission
    document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);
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

function showRegister() {
    currentAuthMode = 'register';
    updateAuthForm();
}

function showLogin() {
    currentAuthMode = 'login';
    updateAuthForm();
}

function showForgotPassword() {
    currentAuthMode = 'forgot';
    updateAuthForm();
}

function updateAuthForm() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const forgotForm = document.getElementById('forgotForm');
    const authSubtitle = document.getElementById('authSubtitle');
    const authLinks = document.getElementById('authLinks');

    // Hide all forms
    loginForm.classList.add('hidden');
    registerForm.classList.add('hidden');
    forgotForm.classList.add('hidden');

    // Show appropriate form and update content
    switch (currentAuthMode) {
        case 'login':
            loginForm.classList.remove('hidden');
            authSubtitle.textContent = 'Secure access to Hunter\'s Terminal';
            authLinks.innerHTML = `
                <p class="auth-text">
                    Need an admin account? 
                    <a href="#" class="auth-link" onclick="showRegister()">Register here</a>
                </p>
            `;
            break;
        case 'register':
            registerForm.classList.remove('hidden');
            authSubtitle.textContent = 'Create your admin account';
            authLinks.innerHTML = `
                <p class="auth-text">
                    Already have an account? 
                    <a href="#" class="auth-link" onclick="showLogin()">Sign in</a>
                </p>
            `;
            break;
        case 'forgot':
            forgotForm.classList.remove('hidden');
            authSubtitle.textContent = 'Reset your admin password';
            authLinks.innerHTML = `
                <p class="auth-text">
                    Remember your password? 
                    <a href="#" class="auth-link" onclick="showLogin()">Sign in</a>
                </p>
            `;
            break;
    }
}

function togglePassword(button) {
    const passwordInput = button.previousElementSibling;
    const eyeOpen = button.querySelector('.eye-open');
    const eyeClosed = button.querySelector('.eye-closed');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        passwordInput.type = 'password';
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
}

function handleAuthSubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    const buttonText = submitButton.querySelector('span');
    const buttonIcon = submitButton.querySelector('svg');
    
    // Show loading state
    const originalText = buttonText.textContent;
    const originalIcon = buttonIcon.outerHTML;
    
    buttonText.textContent = 'Processing...';
    buttonIcon.outerHTML = '<div class="loading-spinner"></div>';
    submitButton.disabled = true;
    
    // Simulate API call
    setTimeout(() => {
        // Reset button state
        buttonText.textContent = originalText;
        submitButton.querySelector('.loading-spinner').outerHTML = originalIcon;
        submitButton.disabled = false;
        
        // Redirect to dashboard
        window.location.href = 'admin-dashboard.html';
    }, 2000);
}