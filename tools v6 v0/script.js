class WorkflowEditor {
  constructor() {
    this.tools = [
      { id: "input", name: "Input Source", type: "start", icon: "I", config: { source: "file", path: "" } },
      { id: "filter", name: "Data Filter", type: "process", icon: "F", config: { condition: "", field: "" } },
      { id: "transform", name: "Transform", type: "process", icon: "T", config: { operation: "map", expression: "" } },
      { id: "validate", name: "Validator", type: "process", icon: "V", config: { rules: "", strict: true } },
      { id: "aggregate", name: "Aggregator", type: "process", icon: "A", config: { function: "sum", groupBy: "" } },
      { id: "sort", name: "Sorter", type: "process", icon: "S", config: { field: "", order: "asc" } },
      { id: "join", name: "Data Join", type: "process", icon: "J", config: { joinType: "inner", key: "" } },
      { id: "split", name: "Data Split", type: "process", icon: "P", config: { delimiter: ",", field: "" } },
      { id: "enrich", name: "Data Enricher", type: "process", icon: "E", config: { source: "api", endpoint: "" } },
      { id: "clean", name: "Data Cleaner", type: "process", icon: "C", config: { removeNull: true, trim: true } },
      { id: "format", name: "Formatter", type: "process", icon: "M", config: { format: "json", template: "" } },
      { id: "cache", name: "Cache Layer", type: "process", icon: "H", config: { ttl: 3600, key: "" } },
      { id: "queue", name: "Queue Manager", type: "process", icon: "Q", config: { queue: "default", priority: 1 } },
      { id: "notify", name: "Notifier", type: "process", icon: "N", config: { channel: "email", template: "" } },
      { id: "log", name: "Logger", type: "process", icon: "L", config: { level: "info", format: "json" } },
      { id: "api", name: "API Call", type: "process", icon: "R", config: { method: "GET", url: "", headers: {} } },
      { id: "db", name: "Database", type: "process", icon: "D", config: { query: "", connection: "default" } },
      { id: "ml", name: "ML Model", type: "process", icon: "B", config: { model: "", threshold: 0.5 } },
      { id: "export", name: "Data Export", type: "process", icon: "X", config: { format: "csv", destination: "" } },
      { id: "output", name: "Output Sink", type: "end", icon: "O", config: { destination: "file", path: "" } },
    ]

    this.nodes = []
    this.connections = []
    this.selectedNode = null
    this.draggedTool = null
    this.draggedNode = null
    this.connectionStart = null
    this.nodeCounter = 0

    this.init()
  }

  init() {
    this.renderTools()
    this.setupEventListeners()
    this.addLog("Workflow editor initialized")
  }

  renderTools() {
    const toolsList = document.getElementById("toolsList")
    toolsList.innerHTML = ""

    this.tools.forEach((tool) => {
      const toolElement = document.createElement("div")
      toolElement.className = "tool-item"
      toolElement.draggable = true
      toolElement.dataset.toolId = tool.id

      toolElement.innerHTML = `
                <div class="tool-icon">${tool.icon}</div>
                <div class="tool-name">${tool.name}</div>
            `

      toolElement.addEventListener("dragstart", (e) => {
        this.draggedTool = tool
        toolElement.classList.add("dragging")
        e.dataTransfer.effectAllowed = "copy"
      })

      toolElement.addEventListener("dragend", () => {
        toolElement.classList.remove("dragging")
        this.draggedTool = null
      })

      toolsList.appendChild(toolElement)
    })
  }

  setupEventListeners() {
    const canvasArea = document.getElementById("canvasArea")

    // Canvas drag and drop
    canvasArea.addEventListener("dragover", (e) => {
      e.preventDefault()
      canvasArea.classList.add("drag-over")
    })

    canvasArea.addEventListener("dragleave", () => {
      canvasArea.classList.remove("drag-over")
    })

    canvasArea.addEventListener("drop", (e) => {
      e.preventDefault()
      canvasArea.classList.remove("drag-over")

      if (this.draggedTool) {
        const rect = canvasArea.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        this.createNode(this.draggedTool, x, y)
      }
    })

    // Button event listeners
    document.getElementById("runBtn").addEventListener("click", () => this.runWorkflow())
    document.getElementById("saveBtn").addEventListener("click", () => this.savePreset())
    document.getElementById("loadBtn").addEventListener("click", () => this.loadPreset())
    document.getElementById("globalConfigBtn").addEventListener("click", () => this.showGlobalConfig())
    document.getElementById("modalClose").addEventListener("click", () => this.closeModal())

    // Click outside to deselect
    canvasArea.addEventListener("click", (e) => {
      if (e.target === canvasArea) {
        this.deselectNode()
      }
    })
  }

  createNode(tool, x, y) {
    const nodeId = `${tool.id}_${++this.nodeCounter}`
    const node = {
      id: nodeId,
      toolId: tool.id,
      name: tool.name,
      type: tool.type,
      icon: tool.icon,
      x: x - 100,
      y: y - 40,
      config: { ...tool.config },
      connections: [],
    }

    this.nodes.push(node)
    this.renderNode(node)
    this.validateWorkflow()
    this.addLog(`Added ${tool.name} to canvas`)
  }

  renderNode(node) {
    const canvasArea = document.getElementById("canvasArea")
    const nodeElement = document.createElement("div")
    nodeElement.className = "canvas-node"
    nodeElement.id = node.id
    nodeElement.style.left = `${node.x}px`
    nodeElement.style.top = `${node.y}px`

    nodeElement.innerHTML = `
            <div class="node-header">
                <div class="node-title">
                    <div class="tool-icon">${node.icon}</div>
                    ${node.name}
                </div>
                <div class="node-config" title="Configure">⚙️</div>
            </div>
            <div class="node-body">
                ${this.getNodeDescription(node)}
            </div>
            ${node.type !== "start" ? '<div class="connection-point input" data-type="input"></div>' : ""}
            ${node.type !== "end" ? '<div class="connection-point output" data-type="output"></div>' : ""}
        `

    // Make node draggable
    nodeElement.addEventListener("mousedown", (e) => {
      if (e.target.classList.contains("connection-point")) return
      if (e.target.classList.contains("node-config")) {
        this.showNodeConfig(node)
        return
      }

      this.selectNode(node)
      this.startNodeDrag(e, node)
    })

    // Connection point events
    const connectionPoints = nodeElement.querySelectorAll(".connection-point")
    connectionPoints.forEach((point) => {
      point.addEventListener("click", (e) => {
        e.stopPropagation()
        this.handleConnectionClick(node, point.dataset.type)
      })
    })

    canvasArea.appendChild(nodeElement)
  }

  getNodeDescription(node) {
    const config = node.config
    switch (node.toolId) {
      case "input":
        return `Source: ${config.source}`
      case "filter":
        return `Filter by: ${config.field || "field"}`
      case "transform":
        return `Operation: ${config.operation}`
      case "output":
        return `Destination: ${config.destination}`
      default:
        return "Click gear to configure"
    }
  }

  selectNode(node) {
    this.deselectNode()
    this.selectedNode = node
    document.getElementById(node.id).classList.add("selected")
  }

  deselectNode() {
    if (this.selectedNode) {
      const element = document.getElementById(this.selectedNode.id)
      if (element) element.classList.remove("selected")
      this.selectedNode = null
    }
  }

  startNodeDrag(e, node) {
    this.draggedNode = node
    const nodeElement = document.getElementById(node.id)
    nodeElement.classList.add("dragging")

    const startX = e.clientX - node.x
    const startY = e.clientY - node.y

    const handleMouseMove = (e) => {
      node.x = e.clientX - startX
      node.y = e.clientY - startY
      nodeElement.style.left = `${node.x}px`
      nodeElement.style.top = `${node.y}px`
      this.updateConnections()
    }

    const handleMouseUp = () => {
      nodeElement.classList.remove("dragging")
      this.draggedNode = null
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
  }

  handleConnectionClick(node, type) {
    if (type === "output") {
      if (this.connectionStart) {
        // Complete connection
        this.createConnection(this.connectionStart, node)
        this.connectionStart = null
      } else {
        // Start connection
        this.connectionStart = node
        this.addLog(`Starting connection from ${node.name}`)
      }
    } else if (type === "input" && this.connectionStart) {
      // Complete connection
      this.createConnection(this.connectionStart, node)
      this.connectionStart = null
    }
  }

  createConnection(fromNode, toNode) {
    // Check if connection already exists
    const existingConnection = this.connections.find((conn) => conn.from === fromNode.id && conn.to === toNode.id)

    if (existingConnection) {
      this.addLog("Connection already exists")
      return
    }

    // Check if target node already has an input connection
    const existingInput = this.connections.find((conn) => conn.to === toNode.id)
    if (existingInput) {
      this.addLog("Target node already has an input connection")
      return
    }

    // Check if source node already has an output connection
    const existingOutput = this.connections.find((conn) => conn.from === fromNode.id)
    if (existingOutput) {
      this.addLog("Source node already has an output connection")
      return
    }

    const connection = {
      id: `conn_${Date.now()}`,
      from: fromNode.id,
      to: toNode.id,
    }

    this.connections.push(connection)
    this.updateConnections()
    this.validateWorkflow()
    this.addLog(`Connected ${fromNode.name} to ${toNode.name}`)
  }

  updateConnections() {
    const svg = document.getElementById("connectionsSvg")
    svg.innerHTML = ""

    this.connections.forEach((connection) => {
      const fromNode = this.nodes.find((n) => n.id === connection.from)
      const toNode = this.nodes.find((n) => n.id === connection.to)

      if (fromNode && toNode) {
        const fromX = fromNode.x + 200
        const fromY = fromNode.y + 40
        const toX = toNode.x
        const toY = toNode.y + 40

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path")
        const d = `M ${fromX} ${fromY} C ${fromX + 50} ${fromY} ${toX - 50} ${toY} ${toX} ${toY}`
        path.setAttribute("d", d)
        svg.appendChild(path)
      }
    })
  }

  validateWorkflow() {
    const warnings = []

    // Check for multiple start nodes
    const startNodes = this.nodes.filter((node) => node.type === "start")
    if (startNodes.length > 1) {
      warnings.push("Multiple starting tools detected. Only one start tool is allowed.")
    }

    // Check for multiple end nodes
    const endNodes = this.nodes.filter((node) => node.type === "end")
    if (endNodes.length > 1) {
      warnings.push("Multiple output tools detected. Only one output tool is allowed.")
    }

    // Update node styles based on validation
    this.nodes.forEach((node) => {
      const element = document.getElementById(node.id)
      if (element) {
        element.classList.remove("error")
        if ((node.type === "start" && startNodes.length > 1) || (node.type === "end" && endNodes.length > 1)) {
          element.classList.add("error")
        }
      }
    })

    // Show/hide warning banner
    const warningBanner = document.getElementById("warningBanner")
    const warningText = document.getElementById("warningText")

    if (warnings.length > 0) {
      warningText.textContent = warnings.join(" ")
      warningBanner.classList.remove("hidden")
    } else {
      warningBanner.classList.add("hidden")
    }
  }

  showNodeConfig(node) {
    const modal = document.getElementById("configModal")
    const modalTitle = document.getElementById("modalTitle")
    const modalBody = document.getElementById("modalBody")

    modalTitle.textContent = `Configure ${node.name}`

    let formHTML = ""
    Object.keys(node.config).forEach((key) => {
      const value = node.config[key]
      const inputType = typeof value === "boolean" ? "checkbox" : "text"

      formHTML += `
                <div class="form-group">
                    <label class="form-label" for="${key}">${this.formatLabel(key)}</label>
                    ${
                      inputType === "checkbox"
                        ? `<input type="checkbox" id="${key}" ${value ? "checked" : ""}>`
                        : `<input type="text" class="form-input" id="${key}" value="${value}">`
                    }
                </div>
            `
    })

    formHTML += `
            <div class="form-group" style="margin-top: 24px;">
                <button class="btn primary" onclick="workflowEditor.saveNodeConfig('${node.id}')">Save Configuration</button>
                <button class="btn" onclick="workflowEditor.closeModal()" style="margin-left: 8px;">Cancel</button>
            </div>
        `

    modalBody.innerHTML = formHTML
    modal.classList.remove("hidden")
  }

  saveNodeConfig(nodeId) {
    const node = this.nodes.find((n) => n.id === nodeId)
    if (!node) return

    Object.keys(node.config).forEach((key) => {
      const input = document.getElementById(key)
      if (input) {
        if (input.type === "checkbox") {
          node.config[key] = input.checked
        } else {
          node.config[key] = input.value
        }
      }
    })

    // Update node description
    const nodeElement = document.getElementById(nodeId)
    const nodeBody = nodeElement.querySelector(".node-body")
    nodeBody.textContent = this.getNodeDescription(node)

    this.closeModal()
    this.addLog(`Updated configuration for ${node.name}`)
  }

  showGlobalConfig() {
    const modal = document.getElementById("configModal")
    const modalTitle = document.getElementById("modalTitle")
    const modalBody = document.getElementById("modalBody")

    modalTitle.textContent = "Global Configuration"

    let configHTML = '<h3 style="margin-bottom: 16px;">All Tool Parameters</h3>'

    this.nodes.forEach((node) => {
      configHTML += `
                <div style="margin-bottom: 24px; padding: 16px; background-color: var(--secondary); border-radius: var(--radius);">
                    <h4 style="margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                        <div class="tool-icon">${node.icon}</div>
                        ${node.name}
                    </h4>
            `

      Object.keys(node.config).forEach((key) => {
        const value = node.config[key]
        configHTML += `
                    <div class="form-group">
                        <label class="form-label">${this.formatLabel(key)}</label>
                        <div style="font-size: 14px; color: var(--muted-foreground);">${value}</div>
                    </div>
                `
      })

      configHTML += "</div>"
    })

    configHTML += `
            <div class="form-group" style="margin-top: 24px;">
                <button class="btn" onclick="workflowEditor.closeModal()">Close</button>
            </div>
        `

    modalBody.innerHTML = configHTML
    modal.classList.remove("hidden")
  }

  formatLabel(key) {
    return key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1")
  }

  closeModal() {
    document.getElementById("configModal").classList.add("hidden")
  }

  runWorkflow() {
    if (this.nodes.length === 0) {
      this.addLog("No tools in workflow")
      return
    }

    const warnings = []
    const startNodes = this.nodes.filter((node) => node.type === "start")
    const endNodes = this.nodes.filter((node) => node.type === "end")

    if (startNodes.length !== 1) {
      warnings.push("Workflow must have exactly one start tool")
    }

    if (endNodes.length !== 1) {
      warnings.push("Workflow must have exactly one output tool")
    }

    if (warnings.length > 0) {
      this.addLog(`Cannot run workflow: ${warnings.join(", ")}`)
      return
    }

    this.addLog("Starting workflow execution...")
    this.updateStatus("Running workflow...", "warning")

    // Simulate workflow execution
    setTimeout(() => {
      this.simulateWorkflowExecution()
    }, 1000)
  }

  simulateWorkflowExecution() {
    const results = []
    let currentNode = this.nodes.find((node) => node.type === "start")
    let step = 1

    while (currentNode) {
      this.addLog(`Step ${step}: Executing ${currentNode.name}`)
      results.push({
        step: step,
        tool: currentNode.name,
        status: "completed",
        output: `Processed data through ${currentNode.name}`,
      })

      // Find next node
      const connection = this.connections.find((conn) => conn.from === currentNode.id)
      if (connection) {
        currentNode = this.nodes.find((node) => node.id === connection.to)
        step++
      } else {
        break
      }
    }

    this.displayResults(results)
    this.updateStatus("Workflow completed successfully", "success")
    this.addLog("Workflow execution completed")
  }

  displayResults(results) {
    const outputResults = document.getElementById("outputResults")
    outputResults.innerHTML = ""

    results.forEach((result) => {
      const resultElement = document.createElement("div")
      resultElement.className = "output-item"
      resultElement.innerHTML = `
                <span class="status-indicator success"></span>
                Step ${result.step}: ${result.tool} - ${result.output}
            `
      outputResults.appendChild(resultElement)
    })
  }

  updateStatus(message, type = "idle") {
    const statusSection = document.querySelector(".output-section .output-item")
    statusSection.innerHTML = `
            <span class="status-indicator ${type}"></span>
            ${message}
        `
  }

  addLog(message) {
    const outputLogs = document.getElementById("outputLogs")
    const logElement = document.createElement("div")
    logElement.className = "output-item"
    logElement.innerHTML = `
            <span class="status-indicator idle"></span>
            ${new Date().toLocaleTimeString()}: ${message}
        `
    outputLogs.appendChild(logElement)
    outputLogs.scrollTop = outputLogs.scrollHeight
  }

  savePreset() {
    const preset = {
      nodes: this.nodes,
      connections: this.connections,
      timestamp: new Date().toISOString(),
    }

    localStorage.setItem("workflow_preset", JSON.stringify(preset))
    this.addLog("Preset saved successfully")
  }

  loadPreset() {
    const preset = localStorage.getItem("workflow_preset")
    if (!preset) {
      this.addLog("No preset found")
      return
    }

    try {
      const data = JSON.parse(preset)

      // Clear current workflow
      document
        .getElementById("canvasArea")
        .querySelectorAll(".canvas-node")
        .forEach((node) => {
          node.remove()
        })

      this.nodes = data.nodes || []
      this.connections = data.connections || []
      this.nodeCounter = Math.max(...this.nodes.map((n) => Number.parseInt(n.id.split("_")[1]) || 0), 0)

      // Render loaded nodes
      this.nodes.forEach((node) => {
        this.renderNode(node)
      })

      this.updateConnections()
      this.validateWorkflow()
      this.addLog("Preset loaded successfully")
    } catch (error) {
      this.addLog("Error loading preset")
    }
  }
}

// Initialize the workflow editor
const workflowEditor = new WorkflowEditor()
