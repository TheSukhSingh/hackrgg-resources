// Global state
let currentSession = 1;
let sessions = {
    1: { name: 'Session 1', tools: [], connections: [], tabs: 1 }
};
let nodes = new Map(); // Changed from workflowBoxes to nodes Map
let connections = [];
let draggedTool = null;
let selectedTool = null;
let nodeCounter = 0;
let isSpacePressed = false;
let isPanning = false;
let panStart = { x: 0, y: 0, scrollLeft: 0, scrollTop: 0 };

// Node dragging state
let isDraggingNode = false;
let draggedNode = null;
let dragOffset = { x: 0, y: 0 };

// Connection dragging state
let isDrawingConnection = false;
let connectionStart = null;
let tempConnection = null;

// Zoom / pan state
let zoom = 1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    initializeParticles();
    initializeCanvas();
    initializePanZoomHandlers();
    bindConnectorUpdates();
}

function setupEventListeners() {
    // Tool search
    document.getElementById('toolSearch').addEventListener('input', filterTools);
    
    // Canvas events
    setupDragAndDrop();
    setupCanvasEvents();
    
    // Click outside to close dropdowns
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.session-dropdown')) {
            closeSessionDropdown();
        }
    });
}

function initializeCanvas() {
    const canvas = document.getElementById('workflowCanvas');
    const workflowBoxes = document.getElementById('workflowBoxes');
    
    // Clear any existing content
    workflowBoxes.innerHTML = '';
    
    // Make canvas a drop zone
    canvas.addEventListener('dragover', handleCanvasDragOver);
    canvas.addEventListener('drop', handleCanvasDrop);
    canvas.addEventListener('dragleave', handleCanvasDragLeave);
    
    updateCanvasStats();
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

function setupCanvasEvents() {
    const canvas = document.getElementById('workflowCanvas');
    
    // Mouse events for node dragging and connections
    canvas.addEventListener('mousedown', handleCanvasMouseDown);
    document.addEventListener('mousemove', handleDocumentMouseMove);
    document.addEventListener('mouseup', handleDocumentMouseUp);
    
    // Context menu for nodes
    canvas.addEventListener('contextmenu', handleCanvasContextMenu);
}

function handleCanvasMouseDown(e) {
    if (e.button !== 0) return; // Only left click
    
    const nodeElement = e.target.closest('.workflow-node');
    const connectionHandle = e.target.closest('.connection-handle');
    
    if (connectionHandle && nodeElement) {
        // Start drawing connection
        startDrawingConnection(nodeElement, e);
    } else if (nodeElement) {
        // Start dragging node
        startDraggingNode(nodeElement, e);
    }
    // If neither, pan handling is done in initializePanZoomHandlers
}

function startDrawingConnection(nodeElement, e) {
    e.preventDefault();
    e.stopPropagation();
    
    isDrawingConnection = true;
    connectionStart = nodeElement;
    
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    const canvasX = (e.clientX - rect.left + canvas.scrollLeft) / zoom;
    const canvasY = (e.clientY - rect.top + canvas.scrollTop) / zoom;
    
    // Create temporary connection line
    createTempConnection(nodeElement, canvasX, canvasY);
    
    canvas.style.cursor = 'crosshair';
}

function startDraggingNode(nodeElement, e) {
    if (e.target.closest('.connection-handle')) return; // Don't drag if clicking connection handle
    
    e.preventDefault();
    e.stopPropagation();
    
    isDraggingNode = true;
    draggedNode = nodeElement;
    
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    const nodeRect = nodeElement.getBoundingClientRect();
    
    dragOffset.x = (nodeRect.left - rect.left + canvas.scrollLeft) / zoom - (e.clientX - rect.left + canvas.scrollLeft) / zoom;
    dragOffset.y = (nodeRect.top - rect.top + canvas.scrollTop) / zoom - (e.clientY - rect.top + canvas.scrollTop) / zoom;
    
    nodeElement.style.zIndex = '1000';
    canvas.style.cursor = 'grabbing';
}

function handleDocumentMouseMove(e) {
    if (isDrawingConnection && connectionStart) {
        updateTempConnection(e);
    } else if (isDraggingNode && draggedNode) {
        updateNodePosition(e);
    }
}

function updateTempConnection(e) {
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    const canvasX = (e.clientX - rect.left + canvas.scrollLeft) / zoom;
    const canvasY = (e.clientY - rect.top + canvas.scrollTop) / zoom;
    
    if (tempConnection) {
        const startRect = getNodeRect(connectionStart);
        const startX = startRect.left + startRect.width / 2;
        const startY = startRect.top + startRect.height / 2;
        
        tempConnection.setAttribute('d', `M ${startX} ${startY} L ${canvasX} ${canvasY}`);
    }
}

function updateNodePosition(e) {
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    const canvasX = (e.clientX - rect.left + canvas.scrollLeft) / zoom + dragOffset.x;
    const canvasY = (e.clientY - rect.top + canvas.scrollTop) / zoom + dragOffset.y;
    
    draggedNode.style.left = `${canvasX}px`;
    draggedNode.style.top = `${canvasY}px`;
    
    // Update connections in real-time
    updateConnectionsRAF();
}

function handleDocumentMouseUp(e) {
    const canvas = document.getElementById('workflowCanvas');
    
    if (isDrawingConnection) {
        finishDrawingConnection(e);
    } else if (isDraggingNode) {
        finishDraggingNode();
    }
    
    canvas.style.cursor = '';
}

function finishDrawingConnection(e) {
    const targetNode = e.target.closest('.workflow-node');
    
    if (targetNode && targetNode !== connectionStart) {
        // Create connection between nodes
        const sourceId = connectionStart.dataset.nodeId;
        const targetId = targetNode.dataset.nodeId;
        
        // Check if connection already exists
        const exists = connections.find(conn => 
            conn.from === sourceId && conn.to === targetId
        );
        
        if (!exists) {
            connections.push({
                from: sourceId,
                to: targetId
            });
            
            addToTerminal(`Connected ${nodes.get(sourceId).name} to ${nodes.get(targetId).name}`, 'success');
        }
    }
    
    // Clean up
    isDrawingConnection = false;
    connectionStart = null;
    removeTempConnection();
    updateConnectionsRAF();
}

function finishDraggingNode() {
    if (draggedNode) {
        draggedNode.style.zIndex = '';
        draggedNode = null;
    }
    isDraggingNode = false;
    updateConnectionsRAF();
}

function createTempConnection(startNode, endX, endY) {
    const svg = document.getElementById('connectionLayer');
    tempConnection = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    
    const startRect = getNodeRect(startNode);
    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;
    
    tempConnection.setAttribute('d', `M ${startX} ${startY} L ${endX} ${endY}`);
    tempConnection.setAttribute('stroke', 'var(--cyber-cyan)');
    tempConnection.setAttribute('stroke-width', '2');
    tempConnection.setAttribute('stroke-dasharray', '5,5');
    tempConnection.setAttribute('fill', 'none');
    tempConnection.setAttribute('opacity', '0.6');
    
    svg.appendChild(tempConnection);
}

function removeTempConnection() {
    if (tempConnection) {
        tempConnection.remove();
        tempConnection = null;
    }
}

function handleCanvasContextMenu(e) {
    e.preventDefault();
    const nodeElement = e.target.closest('.workflow-node');
    
    if (nodeElement) {
        const nodeId = nodeElement.dataset.nodeId;
        const node = nodes.get(nodeId);
        
        if (node) {
            // Show context menu for node
            showNodeContextMenu(e, nodeId);
        }
    }
}

function showNodeContextMenu(e, nodeId) {
    // Simple context menu - in a full implementation you'd want a proper context menu
    const actions = [
        'Configure',
        'Delete',
        'Duplicate'
    ];
    
    const action = prompt(`Choose action for node:\n${actions.join('\n')}\n\nEnter number (1-${actions.length}):`);
    const actionIndex = parseInt(action) - 1;
    
    if (actionIndex >= 0 && actionIndex < actions.length) {
        switch (actionIndex) {
            case 0: // Configure
                configureNode(nodeId);
                break;
            case 1: // Delete
                deleteNode(nodeId);
                break;
            case 2: // Duplicate
                duplicateNode(nodeId);
                break;
        }
    }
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
    // Only remove drag-over if we're leaving the canvas entirely
    if (!e.currentTarget.contains(e.relatedTarget)) {
        e.currentTarget.classList.remove('drag-over');
    }
}

function handleCanvasDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    if (!draggedTool) return;
    
    // Calculate drop position relative to canvas
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left + canvas.scrollLeft) / zoom;
    const y = (e.clientY - rect.top + canvas.scrollTop) / zoom;
    
    // Create new node at drop position
    createNode(draggedTool, x, y);
}

function createNode(toolData, x, y) {
    const nodeId = `node-${++nodeCounter}`;
    const workflowBoxes = document.getElementById('workflowBoxes');
    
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
        // Remove connections involving this node
        connections = connections.filter(conn => 
            conn.from !== nodeId && conn.to !== nodeId
        );
        
        // Remove from DOM
        nodeElement.remove();
        
        // Remove from state
        nodes.delete(nodeId);
        
        updateCanvasStats();
        updateConnectionsRAF();
        addToTerminal(`Removed ${nodeData.name} from canvas`, 'info');
    }
}

function duplicateNode(nodeId) {
    const nodeData = nodes.get(nodeId);
    if (nodeData) {
        // Create duplicate with slight offset
        createNode(nodeData, nodeData.x + 50, nodeData.y + 50);
    }
}

function configureNode(nodeId) {
    const nodeData = nodes.get(nodeId);
    if (!nodeData) return;
    
    selectedTool = nodeData;
    
    // Open configuration modal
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
    
    // Update node appearance to show it's configured
    const nodeElement = document.getElementById(selectedTool.id);
    if (selectedTool.config.domain && nodeElement) {
        nodeElement.classList.add('configured');
    }
    
    closeToolConfig();
    addToTerminal(`Configured ${selectedTool.name} with domain: ${selectedTool.config.domain}`, 'success');
}

function getNodeRect(nodeElement) {
    const canvas = document.getElementById('workflowCanvas');
    const rect = nodeElement.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    return {
        left: ((rect.left - canvasRect.left) + canvas.scrollLeft) / zoom,
        top: ((rect.top - canvasRect.top) + canvas.scrollTop) / zoom,
        width: rect.width / zoom,
        height: rect.height / zoom
    };
}

function initializePanZoomHandlers() {
    const canvas = document.getElementById('workflowCanvas');
    const content = document.getElementById('canvasContent');
    if (!canvas || !content) return;

    content.style.transformOrigin = '0 0';

    // ---- PANNING (drag on empty canvas only) ----
    let panningState = false;
    let panStart = { x: 0, y: 0, scrollLeft: 0, scrollTop: 0 };

    canvas.addEventListener('mousedown', (e) => {
        // Only start pan if not interacting with nodes/connections
        if (e.button !== 0) return;
        if (isDraggingNode || isDrawingConnection) return;
        if (e.target.closest('.workflow-node')) return;

        panningState = true;
        panStart = {
            x: e.clientX,
            y: e.clientY,
            scrollLeft: canvas.scrollLeft,
            scrollTop: canvas.scrollTop
        };
        canvas.classList.add('panning');
    });

    document.addEventListener('mousemove', (e) => {
        if (!panningState || isDraggingNode || isDrawingConnection) return;
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        canvas.scrollLeft = panStart.scrollLeft - dx;
        canvas.scrollTop = panStart.scrollTop - dy;
        updateConnectionsRAF();
    }, { passive: true });

    document.addEventListener('mouseup', () => {
        if (panningState) {
            panningState = false;
            canvas.classList.remove('panning');
        }
    });

    // ---- ZOOMING (mouse wheel anywhere on canvas) ----
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = Math.exp(-e.deltaY * 0.0015);
        const target = clampZoom(zoom * factor);
        setZoomAtPoint(target, e.clientX, e.clientY);
    }, { passive: false });

    canvas.addEventListener('dblclick', (e) => {
        if (!e.target.closest('.workflow-node')) {
            setZoomAtPoint(1, e.clientX, e.clientY);
        }
    });
}

function clampZoom(z) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

function setZoomAtPoint(newZoom, clientX, clientY) {
    const canvas = document.getElementById('workflowCanvas');
    const content = document.getElementById('canvasContent');
    if (!canvas || !content) return;

    const rect = canvas.getBoundingClientRect();
    const px = (canvas.scrollLeft + (clientX - rect.left)) / zoom;
    const py = (canvas.scrollTop + (clientY - rect.top)) / zoom;

    zoom = clampZoom(newZoom);
    content.style.transform = `scale(${zoom})`;

    canvas.scrollLeft = px * zoom - (clientX - rect.left);
    canvas.scrollTop = py * zoom - (clientY - rect.top);

    updateConnectionsRAF();
}

let _rafConn = null;

function bindConnectorUpdates() {
    const canvas = document.getElementById('workflowCanvas');
    if (!canvas) return;

    window.addEventListener('resize', updateConnectionsRAF);
    canvas.addEventListener('scroll', updateConnectionsRAF, { passive: true });

    updateConnectionsRAF();
}

function updateConnectionsRAF() {
    if (_rafConn) return;
    _rafConn = requestAnimationFrame(() => {
        _rafConn = null;
        updateConnections();
    });
}

function updateConnections() {
    const canvas = document.getElementById('workflowCanvas');
    const svg = document.getElementById('connectionLayer');
    if (!canvas || !svg) return;

    const w = Math.max(canvas.scrollWidth, canvas.clientWidth);
    const h = Math.max(canvas.scrollHeight, canvas.clientHeight);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    
    // Clear existing connections but keep temp connection
    const existingPaths = svg.querySelectorAll('path:not([stroke-dasharray])');
    existingPaths.forEach(path => path.remove());

    // Recreate arrowhead marker
    let defs = svg.querySelector('defs');
    if (defs) defs.remove();
    
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrow');
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto-start-reverse');
    const tip = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tip.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
    tip.setAttribute('fill', 'currentColor');
    marker.appendChild(tip);
    defs.appendChild(marker);
    svg.appendChild(defs);

    // Draw connections
    connections.forEach(connection => {
        const fromNode = document.getElementById(connection.from);
        const toNode = document.getElementById(connection.to);
        
        if (fromNode && toNode) {
            drawConnection(fromNode, toNode, svg);
        }
    });
}

function drawConnection(fromNode, toNode, svg) {
    const fromRect = getNodeRect(fromNode);
    const toRect = getNodeRect(toNode);
    
    // Calculate connection points (right side of source, left side of target)
    const fromX = fromRect.left + fromRect.width;
    const fromY = fromRect.top + fromRect.height / 2;
    const toX = toRect.left;
    const toY = toRect.top + toRect.height / 2;
    
    // Create curved path
    const midX = (fromX + toX) / 2;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    
    const pathData = `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
    path.setAttribute('d', pathData);
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    path.setAttribute('marker-end', 'url(#arrow)');
    
    svg.appendChild(path);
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
    document.getElementById('toolCount').textContent = `${nodeCount} tools`;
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
    
    while (terminalOutput.children.length > 20) {
        terminalOutput.removeChild(terminalOutput.firstChild);
    }
    
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

// Session management functions (keeping existing ones)
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => toast.classList.remove('show'), 3000);
}

// Initialize with default open categories
document.addEventListener('DOMContentLoaded', function() {
    const reconTools = document.getElementById('reconnaissance-tools');
    if (reconTools) {
        reconTools.classList.add('active');
    }
});