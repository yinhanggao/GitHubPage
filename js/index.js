const searchTool = { displayName: "Search", fileName: "Search", icon: "🔍" };
const tagTool = { displayName: "Tag", fileName: "tag_naming_tool", icon: "⭐" };
const imageCenterTool = { displayName: "500 × 500", fileName: "image_center_500x500", icon: "🖼️" };
const openToolsStorageKey = "githubPage.openTools";
const workspace = document.getElementById("workspace");
const toolNav = document.getElementById("toolNav");
const defaultTools = [searchTool, tagTool];
const availableTools = [searchTool, tagTool, imageCenterTool];
let toolPanes = [];
let nextPaneId = 1;

function normalizedFileName(fileName) {
    return fileName.replace(/\.html$/i, "").trim().toLowerCase();
}

function filePath(fileName) {
    return /\.html$/i.test(fileName) ? fileName : `${fileName}.html`;
}

function loadSavedTools() {
    try {
        const saved = localStorage.getItem(openToolsStorageKey);
        if (saved === null) return defaultTools.slice(0, maxToolPanes());

        const savedFileNames = JSON.parse(saved);
        if (!Array.isArray(savedFileNames) || !savedFileNames.every(fileName => typeof fileName === "string")) {
            throw new TypeError("已儲存的工具清單格式無效。");
        }

        const toolsByFileName = new Map(
            availableTools.map(tool => [normalizedFileName(tool.fileName), tool])
        );
        const restoredTools = [];
        const seen = new Set();

        savedFileNames.forEach(fileName => {
            const key = normalizedFileName(fileName);
            const tool = toolsByFileName.get(key);
            if (tool && !seen.has(key)) {
                restoredTools.push(tool);
                seen.add(key);
            }
        });

        return restoredTools.slice(0, maxToolPanes());
    } catch (error) {
        console.error("無法讀取上次開啟的工具狀態，使用預設工具。", error);
        return defaultTools.slice(0, maxToolPanes());
    }
}

function saveOpenTools() {
    try {
        const openFileNames = toolPanes.map(pane => pane.dataset.fileName);
        localStorage.setItem(openToolsStorageKey, JSON.stringify(openFileNames));
    } catch (error) {
        console.error("無法儲存已開啟的工具狀態。", error);
    }
}

function createToolPane(tool) {
    const pane = document.createElement("section");
    pane.className = "panel";
    pane.dataset.paneId = `tool-${nextPaneId++}`;
    pane.dataset.fileName = tool.fileName;
    pane.setAttribute("aria-label", tool.displayName);

    const header = document.createElement("header");
    header.className = "panel-header";

    const title = document.createElement("span");
    title.className = "panel-title";
    title.textContent = `${tool.icon ? `${tool.icon} ` : ""}${tool.displayName}`;

    const frame = document.createElement("iframe");
    frame.src = filePath(tool.fileName);
    frame.title = tool.displayName;
    frame.allow = "clipboard-read; clipboard-write";

    header.append(title);
    pane.append(header, frame);
    return pane;
}

function maxToolPanes() {
    return window.matchMedia("(min-width: 1200px)").matches ? 3 : 2;
}

function closeToolPane(pane) {
    toolPanes = toolPanes.filter(item => item !== pane);
    pane.remove();
    renderWorkspace();
    saveOpenTools();
}

function toggleTool(tool) {
    const fileName = normalizedFileName(tool.fileName);
    const openPane = toolPanes.find(pane => normalizedFileName(pane.dataset.fileName) === fileName);

    if (openPane) {
        closeToolPane(openPane);
        return;
    }

    if (toolPanes.length >= maxToolPanes()) return;
    toolPanes.push(createToolPane(tool));
    renderWorkspace();
    saveOpenTools();
}

function renderToolNav() {
    const openFiles = toolPanes.map(pane => normalizedFileName(pane.dataset.fileName));
    const atCapacity = toolPanes.length >= maxToolPanes();
    toolNav.replaceChildren();

    availableTools.forEach(tool => {
        const active = openFiles.includes(normalizedFileName(tool.fileName));
        const button = document.createElement("button");
        button.className = `tool-tab${active ? " active" : ""}`;
        button.type = "button";
        button.disabled = !active && atCapacity;
        button.setAttribute("aria-pressed", String(active));
        button.setAttribute("aria-label", `${active ? "關閉" : "開啟"} ${tool.displayName}`);
        button.title = button.disabled
            ? `最多並排 ${maxToolPanes()} 個工具，請先關閉目前面板`
            : `${active ? "關閉" : "開啟"} ${tool.displayName}`;

        if (tool.icon) {
            const icon = document.createElement("span");
            icon.className = "tool-tab-icon";
            icon.textContent = tool.icon;
            icon.setAttribute("aria-hidden", "true");
            button.append(icon);
        }

        const name = document.createElement("span");
        name.textContent = tool.displayName;
        button.append(name);

        button.addEventListener("click", () => toggleTool(tool));
        toolNav.append(button);
    });
}

function renderWorkspace() {
    const count = toolPanes.length;
    workspace.dataset.count = String(count);
    let sideIndex = 0;
    const searchIsOpen = count === 3 && toolPanes.some(pane => normalizedFileName(pane.dataset.fileName) === "search");

    toolPanes.forEach((pane, index) => {
        if (searchIsOpen) {
            pane.style.order = normalizedFileName(pane.dataset.fileName) === "search"
                ? "1"
                : (sideIndex++ === 0 ? "0" : "2");
        } else {
            pane.style.order = String(index);
        }
        // Reattaching a live iframe resets its document.
        if (pane.parentNode !== workspace) workspace.appendChild(pane);
    });

    renderToolNav();
}

window.addEventListener("resize", renderToolNav);
toolPanes = loadSavedTools().map(createToolPane);
renderWorkspace();
