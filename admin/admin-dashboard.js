// Global state
let currentTab = 'overview';
let currentPeriod = '7d';

// Sample data for charts
const sampleData = {
    scans: {
        '7d': [1200, 1400, 1100, 1600, 1800, 2100, 2156],
        '30d': Array.from({length: 30}, () => Math.floor(Math.random() * 1000) + 1000),
        '90d': Array.from({length: 90}, () => Math.floor(Math.random() * 1000) + 1000)
    },
    tools: {
        labels: ['Subfinder', 'Naabu', 'Httpx', 'Katana', 'Dnsx', 'Gau', 'GoSpider', 'Hakrawler', 'Linkfinder', 'Github-subdomains'],
        data: [2847, 2156, 1923, 1654, 1432, 1287, 1098, 876, 654, 432]
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    initializeCharts();
    updateTabContent();
}

function setupEventListeners() {
    // Navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const tab = this.dataset.tab;
            if (tab) {
                switchTab(tab);
            }
        });
    });

    // Time filter buttons
    const timeFilters = document.querySelectorAll('.time-filter');
    timeFilters.forEach(filter => {
        filter.addEventListener('click', function() {
            const period = this.dataset.period;
            switchTimePeriod(period);
        });
    });
}

function initializeParticles() {
    const particlesContainer = document.getElementById('particles');
    
    for (let i = 0; i < 12; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.animationDelay = `${Math.random() * 4}s`;
        particle.style.animationDuration = `${3 + Math.random() * 2}s`;
        particlesContainer.appendChild(particle);
    }
}

function switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // Update header
    updateTabContent(tabName);
    
    currentTab = tabName;
}

function switchTimePeriod(period) {
    // Update filter buttons
    document.querySelectorAll('.time-filter').forEach(filter => {
        filter.classList.remove('active');
    });
    document.querySelector(`[data-period="${period}"]`).classList.add('active');

    currentPeriod = period;
    
    // Update charts if on overview tab
    if (currentTab === 'overview') {
        updateCharts();
    }
}

function updateTabContent(tabName = 'overview') {
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');

    const tabInfo = {
        overview: {
            title: 'Dashboard Overview',
            subtitle: 'Monitor and manage your Hunter\'s Terminal platform'
        },
        analytics: {
            title: 'Analytics Dashboard',
            subtitle: 'Advanced analytics and performance metrics'
        },
        users: {
            title: 'User Management',
            subtitle: 'Manage user accounts and permissions'
        },
        scans: {
            title: 'Scan History',
            subtitle: 'View and manage all scan activities'
        },
        tools: {
            title: 'Tools Management',
            subtitle: 'Configure and monitor reconnaissance tools'
        },
        blogs: {
            title: 'Blog Management',
            subtitle: 'Manage blog posts and content'
        },
        admins: {
            title: 'Admin Management',
            subtitle: 'Manage administrator accounts and roles'
        },
        audit: {
            title: 'Audit Logs',
            subtitle: 'System security and activity monitoring'
        },
        settings: {
            title: 'System Settings',
            subtitle: 'Configure platform settings and preferences'
        }
    };

    const info = tabInfo[tabName] || tabInfo.overview;
    pageTitle.textContent = info.title;
    pageSubtitle.textContent = info.subtitle;
}

function initializeCharts() {
    // Initialize scans chart
    const scansCanvas = document.getElementById('scansChart');
    if (scansCanvas) {
        drawLineChart(scansCanvas, sampleData.scans[currentPeriod], 'Daily Scans');
    }

    // Initialize tools chart
    const toolsCanvas = document.getElementById('toolsChart');
    if (toolsCanvas) {
        drawBarChart(toolsCanvas, sampleData.tools.data, sampleData.tools.labels);
    }
}

function updateCharts() {
    const scansCanvas = document.getElementById('scansChart');
    if (scansCanvas) {
        drawLineChart(scansCanvas, sampleData.scans[currentPeriod], 'Daily Scans');
    }
}

function drawLineChart(canvas, data, title) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Set styles
    ctx.strokeStyle = '#00FFE0';
    ctx.fillStyle = 'rgba(0, 255, 224, 0.1)';
    ctx.lineWidth = 2;
    
    // Calculate dimensions
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    
    const maxValue = Math.max(...data);
    const minValue = Math.min(...data);
    const valueRange = maxValue - minValue;
    
    // Draw grid lines
    ctx.strokeStyle = 'rgba(255, 140, 66, 0.1)';
    ctx.lineWidth = 1;
    
    // Horizontal grid lines
    for (let i = 0; i <= 5; i++) {
        const y = padding + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }
    
    // Vertical grid lines
    for (let i = 0; i <= data.length - 1; i++) {
        const x = padding + (chartWidth / (data.length - 1)) * i;
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, height - padding);
        ctx.stroke();
    }
    
    // Draw line chart
    ctx.strokeStyle = '#00FFE0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    data.forEach((value, index) => {
        const x = padding + (chartWidth / (data.length - 1)) * index;
        const y = height - padding - ((value - minValue) / valueRange) * chartHeight;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // Draw area under curve
    ctx.fillStyle = 'rgba(0, 255, 224, 0.1)';
    ctx.beginPath();
    
    data.forEach((value, index) => {
        const x = padding + (chartWidth / (data.length - 1)) * index;
        const y = height - padding - ((value - minValue) / valueRange) * chartHeight;
        
        if (index === 0) {
            ctx.moveTo(x, height - padding);
            ctx.lineTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.lineTo(width - padding, height - padding);
    ctx.closePath();
    ctx.fill();
    
    // Draw data points
    ctx.fillStyle = '#00FFE0';
    data.forEach((value, index) => {
        const x = padding + (chartWidth / (data.length - 1)) * index;
        const y = height - padding - ((value - minValue) / valueRange) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawBarChart(canvas, data, labels) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Calculate dimensions
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    
    const maxValue = Math.max(...data);
    const barWidth = chartWidth / data.length * 0.8;
    const barSpacing = chartWidth / data.length * 0.2;
    
    // Draw bars
    data.forEach((value, index) => {
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + index * (barWidth + barSpacing) + barSpacing / 2;
        const y = height - padding - barHeight;
        
        // Create gradient
        const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
        gradient.addColorStop(0, '#FF8C42');
        gradient.addColorStop(1, 'rgba(255, 140, 66, 0.3)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw border
        ctx.strokeStyle = '#FF8C42';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barWidth, barHeight);
    });
}

function logout() {
    // Add logout animation
    const logoutBtn = document.querySelector('.logout-btn');
    logoutBtn.innerHTML = '<div class="loading-spinner"></div>';
    
    setTimeout(() => {
        window.location.href = 'admin-login.html';
    }, 1000);
}

// Add CSS for loading spinner
const style = document.createElement('style');
style.textContent = `
    .loading-spinner {
        width: 16px;
        height: 16px;
        border: 2px solid transparent;
        border-top: 2px solid var(--admin-orange);
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);