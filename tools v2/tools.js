// Global state
let currentSession = 1;
let sessions = {
    1: { name: 'Session 1', tools: [], connections: [], tabs: 1 }
};
let canvasTools = [];
let connections = [];
let draggedTool = null;
let selectedNode = null;
let connectionStart = null;
let toolCounter = 0;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    setupDragAndDrop();
    updateCanvasStats();
}

function setupEventListeners() {
    // Tool search
    document.getElementById('toolSearch').addEventListener('input', filterTools);
    
    // Canvas events
    const canvas = document.getElementById('workflowCanvas');
    canvas.addEventListener('dragover', handleCanvasDragOver);
    canvas.addEventListener('drop', handleCanvasDrop);
    canvas.addEventListener('dragleave', handleCanvasDragLeave);
    
    // Click outside to close dropdowns
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.session-dropdown')) {
            closeSessionDropdown();
        }
    });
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

function setupDragAndDrop() {
    const toolItems = document.querySelectorAll('.tool-item');
    
    toolItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
    });
}

function handleDragStart(e) {
    draggedTool = {
        name: e.target.querySelector('.tool-name').textContent,
        description: e.target.querySelector('.tool-desc').textContent,
        time: e.target.querySelector('.tool-time').textContent,
        type: e.target.querySelector('.tool-type').textContent,
        tool: e.target.dataset.tool,
        category: e.target.dataset.category
    };
    
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'copy';
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedTool = null;
}

function handleCanvasDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    e.currentTarget.classList.add('drag-over');
}

function handleCanvasDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    if (draggedTool) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left - 100; // Center the node
        const y = e.clientY - rect.top - 60;
        
        addToolToCanvas(draggedTool, x, y);
    }
}

function handleCanvasDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function addToolToCanvas(tool, x, y) {
    toolCounter++;
    const toolId = `tool-${toolCounter}`;
    
    const toolNode = {
        id: toolId,
        ...tool,
        x: Math.max(0, x),
        y: Math.max(0, y),
        configured: false,
        config: { domain: '', silent: false }
    };
    
    canvasTools.push(toolNode);
    renderToolNode(toolNode);
    updateCanvasStats();
    hideEmptyState();
}

function renderToolNode(tool) {
    const canvas = document.getElementById('workflowCanvas');
    
    const nodeElement = document.createElement('div');
    nodeElement.className = 'canvas-tool-node';
    nodeElement.id = tool.id;
    nodeElement.style.left = `${tool.x}px`;
    nodeElement.style.top = `${tool.y}px`;
    
    nodeElement.innerHTML = `
        <div class="node-header">
            <div class="node-info">
                <div class="node-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"></polygon>
                    </svg>
                </div>
                <div>
                    <div class="node-title">${tool.name}</div>
                    <div class="node-time">${tool.time}</div>
                </div>
            </div>
            <div class="node-actions">
                <button class="node-action-btn" onclick="configureNode('${tool.id}')" title="Configure">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                </button>
                <button class="node-action-btn delete" onclick="removeNode('${tool.id}')" title="Remove">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3,6 5,6 21,6"></polyline>
                        <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"></path>
                    </svg>
                </button>
            </div>
        </div>
        <div class="node-description">${tool.description}</div>
        <div class="node-io">
            <div class="node-input">
                <div class="io-dot input-dot" onclick="startConnection('${tool.id}', 'input')"></div>
                <span>Requires: ${getInputType(tool.tool)}</span>
            </div>
            <div class="node-output">
                <span>Produces: ${tool.type}</span>
                <div class="io-dot output-dot" onclick="startConnection('${tool.id}', 'output')"></div>
            </div>
        </div>
    `;
    
    // Make node draggable
    makeNodeDraggable(nodeElement, tool);
    
    canvas.appendChild(nodeElement);
}

function makeNodeDraggable(element, tool) {
    let isDragging = false;
    let startX, startY, initialX, initialY;
    
    element.addEventListener('mousedown', function(e) {
        if (e.target.closest('.node-action-btn') || e.target.closest('.io-dot')) return;
        
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        initialX = tool.x;
        initialY = tool.y;
        
        element.style.cursor = 'grabbing';
        element.style.zIndex = '1000';
        
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    });
    
    function handleMouseMove(e) {
        if (!isDragging) return;
        
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        
        tool.x = initialX + deltaX;
        tool.y = initialY + deltaY;
        
        element.style.left = `${tool.x}px`;
        element.style.top = `${tool.y}px`;
        
        updateConnections();
    }
    
    function handleMouseUp() {
        isDragging = false;
        element.style.cursor = 'move';
        element.style.zIndex = 'auto';
        
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    }
}

function getInputType(toolName) {
    const inputTypes = {
        'subfinder': 'DOMAIN',
        'crtsh': 'DOMAIN',
        'github-subdomain': 'DOMAIN',
        'theharvester': 'DOMAIN',
        'dnsx': 'SUBDOMAIN',
        'naabu': 'IP',
        'httpx': 'SUBDOMAIN',
        'gau': 'URL',
        'katana': 'URL',
        'whatweb': 'URL',
        'arjun': 'URL',
        'wafwoof': 'URL',
        'gowitness': 'URL',
        'paramspider': 'URL',
        'nuclei': 'URL',
        'nikto': 'URL',
        'dalfox': 'URL',
        'owasp-zap': 'URL',
        's3scanner': 'BUCKET',
        'retirejs': 'URL',
        'wpscan': 'URL',
        'graphql': 'URL',
        'sqlmap': 'URL',
        'commix': 'URL',
        'fuxploider': 'URL',
        'dotdotpwn': 'URL',
        'ssrfmap': 'URL',
        'xsstrike': 'URL',
        'inql': 'URL',
        'ffuf': 'URL',
        'hydra': 'SERVICE',
        'gobuster': 'URL',
        'john': 'HASH',
        'jwt-crack': 'TOKEN'
    };
    
    return inputTypes[toolName] || 'URL';
}

function toggleCategory(categoryName) {
    const categorySection = document.querySelector(`#${categoryName}-tools`).parentElement;
    const categoryTools = document.getElementById(`${categoryName}-tools`);
    const arrow = categorySection.querySelector('.category-arrow');
    
    if (categoryTools.classList.contains('active')) {
        categoryTools.classList.remove('active');
        categorySection.classList.add('collapsed');
    } else {
        categoryTools.classList.add('active');
        categorySection.classList.remove('collapsed');
    }
}

function filterTools() {
    const searchTerm = document.getElementById('toolSearch').value.toLowerCase();
    const toolItems = document.querySelectorAll('.tool-item');
    
    toolItems.forEach(item => {
        const toolName = item.querySelector('.tool-name').textContent.toLowerCase();
        const toolDesc = item.querySelector('.tool-desc').textContent.toLowerCase();
        
        if (toolName.includes(searchTerm) || toolDesc.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

function toggleSessionDropdown() {
    const dropdown = document.getElementById('sessionDropdown');
    dropdown.classList.toggle('active');
}

function closeSessionDropdown() {
    const dropdown = document.getElementById('sessionDropdown');
    dropdown.classList.remove('active');
}

function createNewSession() {
    const sessionCount = Object.keys(sessions).length + 1;
    const newSessionId = sessionCount;
    
    sessions[newSessionId] = {
        name: `Session ${newSessionId}`,
        tools: [],
        connections: [],
        tabs: 1
    };
    
    // Add to sessions list
    const sessionsList = document.getElementById('sessionsList');
    const sessionItem = document.createElement('div');
    sessionItem.className = 'session-item';
    sessionItem.dataset.session = newSessionId;
    sessionItem.innerHTML = `
        <div class="session-info">
            <span class="session-name">Session ${newSessionId}</span>
            <span class="session-status">Active</span>
        </div>
        <div class="session-meta">
            <span>1 tabs • 0 tools</span>
        </div>
        <div class="session-actions">
            <button class="session-action-btn" onclick="editSession(${newSessionId})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
            </button>
            <button class="session-action-btn" onclick="deleteSession(${newSessionId})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3,6 5,6 21,6"></polyline>
                    <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"></path>
                </svg>
            </button>
        </div>
    `;
    
    sessionsList.appendChild(sessionItem);
    closeSessionDropdown();
}

function editSession(sessionId) {
    const newName = prompt('Enter new session name:', sessions[sessionId].name);
    if (newName && newName.trim()) {
        sessions[sessionId].name = newName.trim();
        
        // Update UI
        const sessionItem = document.querySelector(`[data-session="${sessionId}"]`);
        if (sessionItem) {
            sessionItem.querySelector('.session-name').textContent = newName.trim();
        }
        
        if (sessionId == currentSession) {
            document.getElementById('currentSessionName').textContent = newName.trim();
        }
    }
    closeSessionDropdown();
}

function deleteSession(sessionId) {
    if (Object.keys(sessions).length <= 1) {
        alert('Cannot delete the last session');
        return;
    }
    
    if (confirm('Are you sure you want to delete this session?')) {
        delete sessions[sessionId];
        
        // Remove from UI
        const sessionItem = document.querySelector(`[data-session="${sessionId}"]`);
        if (sessionItem) {
            sessionItem.remove();
        }
        
        // Switch to another session if current was deleted
        if (sessionId == currentSession) {
            const remainingSessions = Object.keys(sessions);
            currentSession = remainingSessions[0];
            document.getElementById('currentSessionName').textContent = sessions[currentSession].name;
            loadSession(currentSession);
        }
    }
    closeSessionDropdown();
}

function addNewTab() {
    // Simulate adding a new tab
    const tabsContainer = document.querySelector('.tabs-container');
    const tabCount = tabsContainer.querySelectorAll('.tab').length + 1;
    
    const newTab = document.createElement('div');
    newTab.className = 'tab';
    newTab.dataset.tab = tabCount;
    newTab.innerHTML = `
        <span>Tab ${tabCount}</span>
        <button class="tab-close" onclick="closeTab(${tabCount})">×</button>
    `;
    
    // Remove active from other tabs
    tabsContainer.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    newTab.classList.add('active');
    
    tabsContainer.insertBefore(newTab, document.querySelector('.add-tab-btn'));
}

function closeTab(tabId) {
    const tab = document.querySelector(`[data-tab="${tabId}"]`);
    if (tab && document.querySelectorAll('.tab').length > 1) {
        tab.remove();
        
        // Activate first remaining tab if this was active
        if (tab.classList.contains('active')) {
            const firstTab = document.querySelector('.tab');
            if (firstTab) {
                firstTab.classList.add('active');
            }
        }
    }
}

function configureNode(nodeId) {
    const tool = canvasTools.find(t => t.id === nodeId);
    if (!tool) return;
    
    selectedNode = tool;
    
    // Open configuration modal
    document.getElementById('configToolName').textContent = `${tool.name} Configuration`;
    document.getElementById('configDomain').value = tool.config.domain || '';
    document.getElementById('configSilent').checked = tool.config.silent || false;
    
    document.getElementById('toolConfigModal').classList.add('active');
}

function closeToolConfig() {
    document.getElementById('toolConfigModal').classList.remove('active');
    selectedNode = null;
}

function saveToolConfig() {
    if (!selectedNode) return;
    
    selectedNode.config.domain = document.getElementById('configDomain').value;
    selectedNode.config.silent = document.getElementById('configSilent').checked;
    selectedNode.configured = true;
    
    // Update node appearance
    const nodeElement = document.getElementById(selectedNode.id);
    if (selectedNode.config.domain) {
        nodeElement.style.borderColor = 'var(--signal-green)';
        nodeElement.style.boxShadow = '0 0 12px rgba(108, 255, 87, 0.3)';
    }
    
    closeToolConfig();
}

function removeNode(nodeId) {
    // Remove from canvas tools array
    canvasTools = canvasTools.filter(tool => tool.id !== nodeId);
    
    // Remove connections involving this node
    connections = connections.filter(conn => 
        conn.source !== nodeId && conn.target !== nodeId
    );
    
    // Remove from DOM
    const nodeElement = document.getElementById(nodeId);
    if (nodeElement) {
        nodeElement.remove();
    }
    
    updateConnections();
    updateCanvasStats();
    
    if (canvasTools.length === 0) {
        showEmptyState();
    }
}

function startConnection(nodeId, type) {
    if (connectionStart) {
        // Complete connection
        if (connectionStart.nodeId !== nodeId) {
            if (connectionStart.type === 'output' && type === 'input') {
                createConnection(connectionStart.nodeId, nodeId);
            } else if (connectionStart.type === 'input' && type === 'output') {
                createConnection(nodeId, connectionStart.nodeId);
            }
        }
        connectionStart = null;
        
        // Remove highlight from all dots
        document.querySelectorAll('.io-dot').forEach(dot => {
            dot.style.background = 'var(--bg-primary)';
            dot.style.boxShadow = 'none';
        });
    } else {
        // Start connection
        connectionStart = { nodeId, type };
        
        // Highlight the starting dot
        const node = document.getElementById(nodeId);
        const dot = node.querySelector(`.${type}-dot`);
        dot.style.background = 'var(--cyber-cyan)';
        dot.style.boxShadow = '0 0 8px rgba(0, 255, 224, 0.5)';
    }
}

function createConnection(sourceId, targetId) {
    const sourceTool = canvasTools.find(t => t.id === sourceId);
    const targetTool = canvasTools.find(t => t.id === targetId);
    
    if (!sourceTool || !targetTool) return;
    
    // Check compatibility
    const sourceOutput = sourceTool.type;
    const targetInput = getInputType(targetTool.tool);
    
    if (isCompatible(sourceOutput, targetInput)) {
        connections.push({ source: sourceId, target: targetId });
        updateConnections();
        updateCanvasStats();
        
        // Add to terminal
        addToTerminal(`Connected ${sourceTool.name} → ${targetTool.name}`, 'success');
    } else {
        // Show incompatibility modal
        showConnectionModal(sourceTool, targetTool, sourceOutput, targetInput);
    }
}

function isCompatible(output, input) {
    const compatibility = {
        'SUBDOMAIN': ['SUBDOMAIN', 'IP', 'URL'],
        'IP': ['IP', 'PORTS', 'SERVICE'],
        'URL': ['URL', 'PARAM', 'RAW'],
        'PORTS': ['SERVICE'],
        'PARAM': ['RAW'],
        'RAW': ['RAW'],
        'ENDPOINT': ['URL'],
        'CREDS': ['RAW'],
        'HASH': ['CREDS'],
        'TOKEN': ['CREDS']
    };
    
    return compatibility[output]?.includes(input) || output === input;
}

function showConnectionModal(sourceTool, targetTool, sourceOutput, targetInput) {
    document.getElementById('sourceToolName').textContent = sourceTool.name;
    document.getElementById('sourceOutput').textContent = sourceOutput;
    document.getElementById('targetToolName').textContent = targetTool.name;
    document.getElementById('targetInput').textContent = targetInput;
    
    document.getElementById('connectionModal').classList.add('active');
}

function closeConnectionModal() {
    document.getElementById('connectionModal').classList.remove('active');
}

function confirmConnection() {
    // Force connection even if incompatible
    if (connectionStart) {
        connections.push({ source: connectionStart.sourceId, target: connectionStart.targetId });
        updateConnections();
        updateCanvasStats();
    }
    closeConnectionModal();
}

function updateConnections() {
    const svg = document.getElementById('connectionsLayer');
    svg.innerHTML = '';
    
    connections.forEach(conn => {
        const sourceNode = document.getElementById(conn.source);
        const targetNode = document.getElementById(conn.target);
        
        if (sourceNode && targetNode) {
            const sourceRect = sourceNode.getBoundingClientRect();
            const targetRect = targetNode.getBoundingClientRect();
            const canvasRect = svg.getBoundingClientRect();
            
            const startX = sourceRect.right - canvasRect.left - 8;
            const startY = sourceRect.top + sourceRect.height / 2 - canvasRect.top;
            const endX = targetRect.left - canvasRect.left + 8;
            const endY = targetRect.top + targetRect.height / 2 - canvasRect.top;
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const midX = (startX + endX) / 2;
            
            path.setAttribute('d', `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`);
            path.setAttribute('class', 'connection-line');
            
            svg.appendChild(path);
        }
    });
}

function updateCanvasStats() {
    document.getElementById('toolCount').textContent = `${canvasTools.length} tools`;
    document.getElementById('connectionCount').textContent = `${connections.length}m`;
}

function hideEmptyState() {
    document.getElementById('emptyState').style.display = 'none';
}

function showEmptyState() {
    document.getElementById('emptyState').style.display = 'block';
}

function startWorkflow() {
    if (canvasTools.length === 0) {
        addToTerminal('No tools in workflow. Add tools to canvas first.', 'error');
        return;
    }
    
    // Check if tools are configured
    const unconfiguredTools = canvasTools.filter(tool => !tool.configured);
    if (unconfiguredTools.length > 0) {
        addToTerminal(`Configure ${unconfiguredTools.length} tools before starting scan.`, 'warning');
        return;
    }
    
    addToTerminal('Starting workflow execution...', 'info');
    
    // Simulate workflow execution
    canvasTools.forEach((tool, index) => {
        setTimeout(() => {
            addToTerminal(`Executing ${tool.name} on ${tool.config.domain}...`, 'command');
            
            setTimeout(() => {
                const results = Math.floor(Math.random() * 50) + 10;
                addToTerminal(`${tool.name} completed: ${results} results found`, 'success');
            }, 1000 + Math.random() * 2000);
        }, index * 500);
    });
    
    // Update button state
    const startBtn = document.querySelector('.start-scan');
    const originalText = startBtn.innerHTML;
    
    startBtn.innerHTML = `
        <div class="loading-spinner"></div>
        <span>Running...</span>
    `;
    startBtn.disabled = true;
    
    setTimeout(() => {
        startBtn.innerHTML = originalText;
        startBtn.disabled = false;
        addToTerminal('Workflow execution completed successfully!', 'success');
    }, (canvasTools.length * 500) + 3000);
}

function resetCanvas() {
    if (canvasTools.length === 0) return;
    
    if (confirm('Are you sure you want to reset the canvas? This will remove all tools and connections.')) {
        // Clear canvas
        canvasTools = [];
        connections = [];
        
        // Remove all tool nodes
        document.querySelectorAll('.canvas-tool-node').forEach(node => node.remove());
        
        // Clear connections
        document.getElementById('connectionsLayer').innerHTML = '';
        
        // Update stats
        updateCanvasStats();
        showEmptyState();
        
        addToTerminal('Canvas reset successfully', 'info');
    }
}

function saveCombo() {
    if (canvasTools.length === 0) {
        addToTerminal('No tools to save. Add tools to canvas first.', 'error');
        return;
    }
    
    const comboName = prompt('Enter combo name:', `Combo ${Date.now()}`);
    if (comboName) {
        // Simulate saving
        addToTerminal(`Combo "${comboName}" saved successfully`, 'success');
        
        // Update button state
        const saveBtn = document.querySelector('.save-combo');
        const originalText = saveBtn.innerHTML;
        
        saveBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20,6 9,17 4,12"></polyline>
            </svg>
            Saved!
        `;
        
        setTimeout(() => {
            saveBtn.innerHTML = originalText;
        }, 2000);
    }
}

function showScanHistory() {
    addToTerminal('Opening scan history...', 'info');
    // Simulate navigation
    setTimeout(() => {
        window.location.href = 'user-dashboard.html';
    }, 1000);
}

function showPresets() {
    addToTerminal('Loading saved presets...', 'info');
    // Simulate preset loading
    setTimeout(() => {
        addToTerminal('No saved presets found. Create your first combo!', 'warning');
    }, 1000);
}

function addToTerminal(message, type = 'info') {
    const terminalOutput = document.getElementById('terminalOutput');
    const timestamp = new Date().toISOString().slice(11, 19);
    
    const line = document.createElement('div');
    line.className = 'terminal-line';
    
    let promptClass = 'terminal-prompt';
    let textClass = 'terminal-text';
    
    switch (type) {
        case 'command':
            textClass = 'terminal-command';
            break;
        case 'success':
            textClass = 'terminal-output-text';
            break;
        case 'error':
            textClass = 'terminal-error';
            break;
        case 'warning':
            textClass = 'terminal-text';
            break;
    }
    
    line.innerHTML = `
        <span class="${promptClass}">[${timestamp}] root@pentest-suite:~$ </span>
        <span class="${textClass}">${message}</span>
    `;
    
    terminalOutput.appendChild(line);
    
    // Keep only last 20 lines
    while (terminalOutput.children.length > 20) {
        terminalOutput.removeChild(terminalOutput.firstChild);
    }
    
    // Scroll to bottom
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function loadSession(sessionId) {
    // Clear current canvas
    document.querySelectorAll('.canvas-tool-node').forEach(node => node.remove());
    document.getElementById('connectionsLayer').innerHTML = '';
    
    // Load session data
    const session = sessions[sessionId];
    canvasTools = session.tools || [];
    connections = session.connections || [];
    
    // Render tools
    canvasTools.forEach(tool => renderToolNode(tool));
    
    // Update connections
    updateConnections();
    updateCanvasStats();
    
    if (canvasTools.length === 0) {
        showEmptyState();
    } else {
        hideEmptyState();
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

// Initialize with default open categories
document.addEventListener('DOMContentLoaded', function() {
    // Open reconnaissance category by default
    const reconTools = document.getElementById('reconnaissance-tools');
    if (reconTools) {
        reconTools.classList.add('active');
    }
});