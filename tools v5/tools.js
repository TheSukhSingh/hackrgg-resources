// Global state
let currentSession = 1;
let sessions = {
    1: { name: 'Session 1', tools: [], connections: [], tabs: 1 }
};
let nodes = new Map();
let connections = [];
let draggedTool = null;
let selectedTool = null;
let nodeCounter = 0;

// Canvas state
let canvasContainer = null;
let canvasContent = null;
let transform = { x: 0, y: 0, scale: 1 };
let dragState = {
    isDragging: false,
    element: null,
    offset: { x: 0, y: 0 },
    startPos: { x: 0, y: 0 }
};
let panState = {
    isPanning: false,
    startPos: { x: 0, y: 0 },
    startTransform: { x: 0, y: 0 }
};

// Connection state
let connectionState = {
    isDrawing: false,
    startNode: null,
    tempLine: null
};

// Performance optimization
let animationId = null;
let connectionUpdateId = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    initializeCanvas();
    setupCanvasEvents();
}

function setupEventListeners() {
    // Tool search
    document.getElementById('toolSearch').addEventListener('input', filterTools);
    
    // Drag and drop
    setupDragAndDrop();
    
    // Click outside to close dropdowns
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.session-dropdown')) {
            closeSessionDropdown();
        }
    });
}

function initializeCanvas() {
    canvasContainer = document.getElementById('workflowCanvas');
    canvasContent = document.getElementById('canvasContent');
    
    if (!canvasContainer || !canvasContent) return;
    
    // Clear any existing content
    const workflowBoxes = document.getElementById('workflowBoxes');
    if (workflowBoxes) {
        workflowBoxes.innerHTML = '';
    }
    
    // Setup drop zone
    canvasContainer.addEventListener('dragover', handleCanvasDragOver);
    canvasContainer.addEventListener('drop', handleCanvasDrop);
    canvasContainer.addEventListener('dragleave', handleCanvasDragLeave);
    
    // Apply initial transform
    updateTransform();
    updateCanvasStats();
}

function setupCanvasEvents() {
    if (!canvasContainer) return;
    
    // Mouse events
    canvasContainer.addEventListener('mousedown', handleMouseDown, { passive: false });
    document.addEventListener('mousemove', handleMouseMove, { passive: false });
    document.addEventListener('mouseup', handleMouseUp, { passive: false });
    
    // Wheel zoom
    canvasContainer.addEventListener('wheel', handleWheel, { passive: false });
    
    // Double click to reset zoom
    canvasContainer.addEventListener('dblclick', handleDoubleClick);
    
    // Context menu
    canvasContainer.addEventListener('contextmenu', handleContextMenu);
    
    // Prevent text selection during drag
    canvasContainer.addEventListener('selectstart', e => e.preventDefault());
}

function handleMouseDown(e) {
    if (e.button !== 0) return; // Only left mouse button
    
    const node = e.target.closest('.workflow-node');
    const connectionHandle = e.target.closest('.connection-handle');
    
    if (connectionHandle && node) {
        startConnectionDraw(node, e);
    } else if (node && !e.target.closest('.node-action-btn')) {
        startNodeDrag(node, e);
    } else if (!node) {
        startCanvasPan(e);
    }
}

function handleMouseMove(e) {
    if (dragState.isDragging) {
        updateNodeDrag(e);
    } else if (panState.isPanning) {
        updateCanvasPan(e);
    } else if (connectionState.isDrawing) {
        updateConnectionDraw(e);
    }
}

function handleMouseUp(e) {
    if (dragState.isDragging) {
        endNodeDrag();
    } else if (panState.isPanning) {
        endCanvasPan();
    } else if (connectionState.isDrawing) {
        endConnectionDraw(e);
    }
}

function startNodeDrag(node, e) {
    e.preventDefault();
    e.stopPropagation();
    
    dragState.isDragging = true;
    dragState.element = node;
    
    node.classList.add('dragging');
    
    const rect = canvasContainer.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    
    // Calculate offset from mouse to node top-left
    dragState.offset.x = (nodeRect.left - rect.left) / transform.scale - transform.x - (e.clientX - rect.left) / transform.scale;
    dragState.offset.y = (nodeRect.top - rect.top) / transform.scale - transform.y - (e.clientY - rect.top) / transform.scale;
    
    dragState.startPos.x = e.clientX;
    dragState.startPos.y = e.clientY;
    
    canvasContainer.style.cursor = 'grabbing';
}

function updateNodeDrag(e) {
    if (!dragState.element) return;
    
    const rect = canvasContainer.getBoundingClientRect();
    
    // Calculate new position in canvas space
    const x = (e.clientX - rect.left) / transform.scale - transform.x + dragState.offset.x;
    const y = (e.clientY - rect.top) / transform.scale - transform.y + dragState.offset.y;
    
    // Update node position smoothly
    dragState.element.style.left = `${x}px`;
    dragState.element.style.top = `${y}px`;
    
    // Update connections smoothly
    scheduleConnectionUpdate();
}

function endNodeDrag() {
    if (!dragState.element) return;
    
    dragState.element.classList.remove('dragging');
    
    // Update node data
    const nodeId = dragState.element.dataset.nodeId;
    const nodeData = nodes.get(nodeId);
    if (nodeData) {
        const rect = dragState.element.getBoundingClientRect();
        const canvasRect = canvasContainer.getBoundingClientRect();
        nodeData.x = (rect.left - canvasRect.left) / transform.scale - transform.x;
        nodeData.y = (rect.top - canvasRect.top) / transform.scale - transform.y;
    }
    
    // Reset state
    dragState.isDragging = false;
    dragState.element = null;
    canvasContainer.style.cursor = '';
    
    // Final connection update
    updateConnections();
}

function startCanvasPan(e) {
    e.preventDefault();
    
    panState.isPanning = true;
    panState.startPos.x = e.clientX;
    panState.startPos.y = e.clientY;
    panState.startTransform.x = transform.x;
    panState.startTransform.y = transform.y;
    
    canvasContainer.classList.add('panning');
}

function updateCanvasPan(e) {
    const dx = (e.clientX - panState.startPos.x) / transform.scale;
    const dy = (e.clientY - panState.startPos.y) / transform.scale;
    
    transform.x = panState.startTransform.x + dx;
    transform.y = panState.startTransform.y + dy;
    
    updateTransform();
    scheduleConnectionUpdate();
}

function endCanvasPan() {
    panState.isPanning = false;
    canvasContainer.classList.remove('panning');
}

function handleWheel(e) {
    e.preventDefault();
    
    const rect = canvasContainer.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Calculate zoom
    const zoomFactor = Math.exp(-e.deltaY * 0.001);
    const newScale = Math.max(0.1, Math.min(3, transform.scale * zoomFactor));
    
    // Calculate new transform to zoom around mouse position
    const scaleChange = newScale / transform.scale;
    transform.x = mouseX / newScale - (mouseX / transform.scale - transform.x) * scaleChange;
    transform.y = mouseY / newScale - (mouseY / transform.scale - transform.y) * scaleChange;
    transform.scale = newScale;
    
    updateTransform();
    scheduleConnectionUpdate();
}

function handleDoubleClick(e) {
    if (!e.target.closest('.workflow-node')) {
        // Reset zoom and position
        transform = { x: 0, y: 0, scale: 1 };
        updateTransform();
        scheduleConnectionUpdate();
    }
}

function updateTransform() {
    if (!canvasContent) return;
    canvasContent.style.transform = `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`;
}

function startConnectionDraw(node, e) {
    e.preventDefault();
    e.stopPropagation();
    
    connectionState.isDrawing = true;
    connectionState.startNode = node;
    
    createTempConnection(e);
    canvasContainer.style.cursor = 'crosshair';
}

function updateConnectionDraw(e) {
    if (!connectionState.tempLine) return;
    
    const rect = canvasContainer.getBoundingClientRect();
    const x = (e.clientX - rect.left) / transform.scale - transform.x;
    const y = (e.clientY - rect.top) / transform.scale - transform.y;
    
    const startRect = getNodeRect(connectionState.startNode);
    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;
    
    connectionState.tempLine.setAttribute('d', `M ${startX} ${startY} L ${x} ${y}`);
}

function endConnectionDraw(e) {
    const targetNode = e.target.closest('.workflow-node');
    
    if (targetNode && targetNode !== connectionState.startNode) {
        createConnection(connectionState.startNode, targetNode);
    }
    
    removeTempConnection();
    connectionState.isDrawing = false;
    connectionState.startNode = null;
    canvasContainer.style.cursor = '';
}

function createTempConnection(e) {
    const svg = document.getElementById('connectionLayer');
    if (!svg) return;
    
    connectionState.tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    connectionState.tempLine.setAttribute('stroke', 'var(--cyber-cyan)');
    connectionState.tempLine.setAttribute('stroke-width', '2');
    connectionState.tempLine.setAttribute('stroke-dasharray', '5,5');
    connectionState.tempLine.setAttribute('fill', 'none');
    connectionState.tempLine.setAttribute('opacity', '0.7');
    
    svg.appendChild(connectionState.tempLine);
}

function removeTempConnection() {
    if (connectionState.tempLine) {
        connectionState.tempLine.remove();
        connectionState.tempLine = null;
    }
}

function createConnection(fromNode, toNode) {
    const fromId = fromNode.dataset.nodeId;
    const toId = toNode.dataset.nodeId;
    
    // Check if connection already exists
    const exists = connections.find(conn => conn.from === fromId && conn.to === toId);
    if (exists) return;
    
    connections.push({ from: fromId, to: toId });
    
    const fromData = nodes.get(fromId);
    const toData = nodes.get(toId);
    
    addToTerminal(`Connected ${fromData.name} to ${toData.name}`, 'success');
    scheduleConnectionUpdate();
}

function scheduleConnectionUpdate() {
    if (connectionUpdateId) return;
    connectionUpdateId = requestAnimationFrame(() => {
        connectionUpdateId = null;
        updateConnections();
    });
}

function updateConnections() {
    const svg = document.getElementById('connectionLayer');
    if (!svg) return;
    
    // Clear existing permanent connections (keep temp connection)
    const existingPaths = svg.querySelectorAll('path:not([stroke-dasharray])');
    existingPaths.forEach(path => path.remove());
    
    // Ensure arrowhead marker exists
    setupConnectionMarkers(svg);
    
    // Draw all connections
    connections.forEach(connection => {
        const fromNode = document.getElementById(connection.from);
        const toNode = document.getElementById(connection.to);
        
        if (fromNode && toNode) {
            drawConnection(fromNode, toNode, svg);
        }
    });
}

function setupConnectionMarkers(svg) {
    let defs = svg.querySelector('defs');
    if (defs) return; // Already exists
    
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrow');
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto-start-reverse');
    
    const arrowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrowPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
    arrowPath.setAttribute('fill', 'var(--cyber-cyan)');
    
    marker.appendChild(arrowPath);
    defs.appendChild(marker);
    svg.appendChild(defs);
}

function drawConnection(fromNode, toNode, svg) {
    const fromRect = getNodeRect(fromNode);
    const toRect = getNodeRect(toNode);
    
    const fromX = fromRect.left + fromRect.width;
    const fromY = fromRect.top + fromRect.height / 2;
    const toX = toRect.left;
    const toY = toRect.top + toRect.height / 2;
    
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    
    // Create smooth curve
    const controlOffset = Math.abs(toX - fromX) * 0.5;
    const pathData = `M ${fromX} ${fromY} C ${fromX + controlOffset} ${fromY}, ${toX - controlOffset} ${toY}, ${toX} ${toY}`;
    
    path.setAttribute('d', pathData);
    path.setAttribute('marker-end', 'url(#arrow)');
    
    svg.appendChild(path);
}

function getNodeRect(nodeElement) {
    const rect = nodeElement.getBoundingClientRect();
    const canvasRect = canvasContainer.getBoundingClientRect();
    
    return {
        left: (rect.left - canvasRect.left) / transform.scale - transform.x,
        top: (rect.top - canvasRect.top) / transform.scale - transform.y,
        width: rect.width / transform.scale,
        height: rect.height / transform.scale
    };
}

function handleContextMenu(e) {
    e.preventDefault();
    const nodeElement = e.target.closest('.workflow-node');
    
    if (nodeElement) {
        const nodeId = nodeElement.dataset.nodeId;
        showNodeContextMenu(e, nodeId);
    }
}

function showNodeContextMenu(e, nodeId) {
    const actions = ['Configure', 'Delete', 'Duplicate'];
    const action = prompt(`Choose action for node:\n${actions.join('\n')}\n\nEnter number (1-${actions.length}):`);
    const actionIndex = parseInt(action) - 1;
    
    if (actionIndex >= 0 && actionIndex < actions.length) {
        switch (actionIndex) {
            case 0: configureNode(nodeId); break;
            case 1: deleteNode(nodeId); break;
            case 2: duplicateNode(nodeId); break;
        }
    }
}

function initializeParticles() {
    const particlesContainer = document.getElementById('particles');
    if (!particlesContainer) return;
    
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

function toggleCategory(categoryName) {
    const categorySection = document.querySelector(`#${categoryName}-tools`).parentElement;
    const categoryTools = document.getElementById(`${categoryName}-tools`);
    
    if (categoryTools.classList.contains('active')) {
        categoryTools.classList.remove('active');
        categorySection.classList.add('collapsed');
    } else {
        categoryTools.classList.add('active');
        categorySection.classList.remove('collapsed');
    }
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
    if (draggedTool) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        e.currentTarget.classList.add('drag-over');
    }
}

function handleCanvasDragLeave(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) {
        e.currentTarget.classList.remove('drag-over');
    }
}

function handleCanvasDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    if (!draggedTool) return;
    
    // Calculate drop position in canvas space
    const rect = canvasContainer.getBoundingClientRect();
    const x = (e.clientX - rect.left) / transform.scale - transform.x;
    const y = (e.clientY - rect.top) / transform.scale - transform.y;
    
    createNode(draggedTool, x, y);
}

function createNode(toolData, x, y) {
    const nodeId = `node-${++nodeCounter}`;
    const workflowBoxes = document.getElementById('workflowBoxes');
    if (!workflowBoxes) return;
    
    // Store node data
    const nodeData = {
        id: nodeId,
        ...toolData,
        x: x,
        y: y,
        configured: false,
        status: 'Ready',
        config: { domain: '', silent: false }
    };
    
    nodes.set(nodeId, nodeData);
    
    // Create DOM element
    const nodeElement = document.createElement('div');
    nodeElement.className = 'workflow-node';
    nodeElement.id = nodeId;
    nodeElement.dataset.nodeId = nodeId;
    nodeElement.style.left = `${x}px`;
    nodeElement.style.top = `${y}px`;
    
    nodeElement.innerHTML = `
        <div class="node-header">
            <div class="node-title">${toolData.name}</div>
            <div class="node-actions">
                <button class="node-action-btn" onclick="configureNode('${nodeId}')" title="Configure">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                </button>
                <button class="node-action-btn delete" onclick="deleteNode('${nodeId}')" title="Delete">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3,6 5,6 21,6"></polyline>
                        <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"></path>
                    </svg>
                </button>
            </div>
        </div>
        <div class="node-body">
            <div class="node-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"></polygon>
                </svg>
            </div>
            <div class="node-info">
                <div class="node-description">${toolData.description}</div>
                <div class="node-meta">
                    <span class="node-time">${toolData.time}</span>
                    <span class="node-type">${toolData.type}</span>
                </div>
            </div>
        </div>
        <div class="connection-handles">
            <div class="connection-handle input" title="Input"></div>
            <div class="connection-handle output" title="Output"></div>
        </div>
        <div class="node-status">${nodeData.status}</div>
    `;
    
    workflowBoxes.appendChild(nodeElement);
    
    updateCanvasStats();
    addToTerminal(`Added ${toolData.name} to canvas`, 'success');
}

function deleteNode(nodeId) {
    const nodeElement = document.getElementById(nodeId);
    const nodeData = nodes.get(nodeId);
    
    if (nodeElement && nodeData) {
        // Remove connections
        connections = connections.filter(conn => 
            conn.from !== nodeId && conn.to !== nodeId
        );
        
        nodeElement.remove();
        nodes.delete(nodeId);
        
        updateCanvasStats();
        scheduleConnectionUpdate();
        addToTerminal(`Removed ${nodeData.name} from canvas`, 'info');
    }
}

function duplicateNode(nodeId) {
    const nodeData = nodes.get(nodeId);
    if (nodeData) {
        createNode(nodeData, nodeData.x + 50, nodeData.y + 50);
    }
}

function configureNode(nodeId) {
    const nodeData = nodes.get(nodeId);
    if (!nodeData) return;
    
    selectedTool = nodeData;
    
    document.getElementById('configToolName').textContent = `${nodeData.name} Configuration`;
    document.getElementById('configDomain').value = nodeData.config.domain || '';
    document.getElementById('configSilent').checked = nodeData.config.silent || false;
    
    document.getElementById('toolConfigModal').classList.add('active');
}

function closeToolConfig() {
    document.getElementById('toolConfigModal').classList.remove('active');
    selectedTool = null;
}

function saveToolConfig() {
    if (!selectedTool) return;
    
    selectedTool.config.domain = document.getElementById('configDomain').value;
    selectedTool.config.silent = document.getElementById('configSilent').checked;
    selectedTool.configured = true;
    
    const nodeElement = document.getElementById(selectedTool.id);
    if (selectedTool.config.domain && nodeElement) {
        nodeElement.classList.add('configured');
    }
    
    closeToolConfig();
    addToTerminal(`Configured ${selectedTool.name} with domain: ${selectedTool.config.domain}`, 'success');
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

function updateCanvasStats() {
    const nodeCount = nodes.size;
    const statsElement = document.getElementById('toolCount');
    if (statsElement) {
        statsElement.textContent = `${nodeCount} tools`;
    }
}

function addToTerminal(message, type = 'info') {
    const terminalOutput = document.getElementById('terminalOutput');
    if (!terminalOutput) return;
    
    const timestamp = new Date().toISOString().slice(11, 19);
    const line = document.createElement('div');
    line.className = 'terminal-line';
    
    let textClass = 'terminal-text';
    switch (type) {
        case 'command': textClass = 'terminal-command'; break;
        case 'success': textClass = 'terminal-output-text'; break;
        case 'error': textClass = 'terminal-error'; break;
        case 'warning': textClass = 'terminal-text'; break;
    }
    
    line.innerHTML = `
        <span class="terminal-prompt">[${timestamp}] root@pentest-suite:~$ </span>
        <span class="${textClass}">${message}</span>
    `;
    
    terminalOutput.appendChild(line);
    
    // Keep only last 20 lines
    while (terminalOutput.children.length > 20) {
        terminalOutput.removeChild(terminalOutput.firstChild);
    }
    
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (toast && toastMessage) {
        toastMessage.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
}

// Initialize with default open categories
document.addEventListener('DOMContentLoaded', function() {
    const reconTools = document.getElementById('reconnaissance-tools');
    if (reconTools) {
        reconTools.classList.add('active');
    }
});