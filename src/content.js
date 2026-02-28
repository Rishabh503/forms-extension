import "./content.css";

// Storage for active objects
let activeTrigger = null;
let activeMenu = null;
let activeInput = null;
let shadowRoot = null;

// Helper to check if extension context is still valid
const isContextValid = () => {
    return !!chrome.runtime?.id;
};

// Initialize Shadow DOM on body
const initShadow = () => {
    if (!isContextValid()) return null;
    if (shadowRoot) return shadowRoot;
    
    const host = document.createElement("div");
    host.id = "linkvault-shadow-host";
    host.style.position = "absolute";
    host.style.top = "0";
    host.style.left = "0";
    host.style.width = "100%";
    host.style.pointerEvents = "none";
    host.style.zIndex = "2147483647";
    document.body.appendChild(host);
    
    shadowRoot = host.attachShadow({ mode: "open" });
    
    // Inject styles into shadow DOM
    const style = document.createElement("style");
    style.textContent = `
        .linkvault-portal {
          position: absolute;
          z-index: 999999;
          font-family: 'Inter', -apple-system, sans-serif;
          pointer-events: auto;
        }
        .linkvault-trigger {
          width: 24px;
          height: 24px;
          background: #6366f1;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
          transition: transform 0.2s, background 0.2s;
          border: 2px solid rgba(255, 255, 255, 0.2);
        }
        .linkvault-trigger:hover {
          transform: scale(1.1);
          background: #4f46e5;
        }
        .linkvault-floating-menu {
          position: absolute;
          top: 30px;
          right: 0;
          width: 250px;
          background: rgba(15, 23, 42, 0.9);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 8px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
          overflow-y: auto;
          max-height: 300px;
          color: white;
          animation: lv-fade-in 0.2s ease-out;
        }
        @keyframes lv-fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .lv-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 12px;
          margin-bottom: 4px;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
          font-size: 13px;
        }
        .lv-item:hover {
          background: rgba(255, 255, 255, 0.1);
        }
        .lv-label {
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 150px;
        }
        .lv-copy-btn {
          color: #94a3b8;
          opacity: 0.6;
          transition: color 0.2s, opacity 0.2s;
        }
        .lv-item:hover .lv-copy-btn {
          opacity: 1;
        }
        .lv-copy-btn:hover {
          color: #6366f1;
        }
    `;
    shadowRoot.appendChild(style);
    
    return shadowRoot;
};

const removeMenu = () => {
    if (activeMenu) {
        activeMenu.remove();
        activeMenu = null;
    }
};

const handleSelect = (url, target, itemElement) => {
    if (!target) return;
    
    // Visual feedback on the item
    const originalContent = itemElement.innerHTML;
    itemElement.innerHTML = `
        <div class="lv-label" style="color: #10b981">Copied!</div>
        <div class="lv-copy-btn" style="color: #10b981"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg></div>
    `;
    
    // Copy to clipboard as a reliable backup
    navigator.clipboard.writeText(url).then(() => {
        console.log('LinkVault: Copied to clipboard');
    }).catch(err => {
        console.error('LinkVault: Clipboard error', err);
    });

    // Try multiple ways to fill the input
    const fillInput = () => {
        target.focus();
        
        // Method 1: Standard value setting
        const start = target.selectionStart || 0;
        const end = target.selectionEnd || 0;
        const val = target.value || "";
        target.value = val.substring(0, start) + url + val.substring(end);
        
        // Method 2: For modern frameworks (React/Vue)
        const inputEvent = new Event('input', { bubbles: true });
        const changeEvent = new Event('change', { bubbles: true });
        target.dispatchEvent(inputEvent);
        target.dispatchEvent(changeEvent);

        // Method 3: For more complex validation
        target.setAttribute('value', target.value);
    };

    fillInput();
    
    // Close menu after a short delay to show the "Copied!" state
    setTimeout(() => {
        removeMenu();
    }, 800);
};

const showMenu = (target) => {
    removeMenu();
    activeInput = target;
    const root = initShadow();
    if (!root) return;

    const rect = target.getBoundingClientRect();
    const menu = document.createElement("div");
    menu.className = "linkvault-floating-menu";
    menu.style.pointerEvents = "auto";
    
    // Position menu below the input
    const menuWidth = 280;
    let leftPos = rect.left + window.scrollX;
    // Keep it on screen
    if (leftPos + menuWidth > window.innerWidth) {
        leftPos = window.innerWidth - menuWidth - 20;
    }
    if (leftPos < 10) leftPos = 10;
    
    menu.style.width = `${menuWidth}px`;
    menu.style.left = `${leftPos}px`;
    menu.style.top = `${rect.bottom + window.scrollY + 8}px`;

    if (!isContextValid()) return;

    chrome.storage.local.get(["userLinks"], (result) => {
        const links = result.userLinks || [];
        if (links.length === 0) {
            menu.innerHTML = `<div style="padding: 16px; font-size: 13px; color: #94a3b8; text-align: center;">No links saved. Open extension to add some!</div>`;
        } else {
            const header = document.createElement("div");
            header.style.cssText = "padding: 8px 12px; font-size: 11px; font-weight: 700; color: #6366f1; text-transform: uppercase; border-bottom: 1px solid rgba(255,255,255,0.05); margin-bottom: 4px; display: flex; justify-content: space-between;";
            header.innerHTML = "<span>Your Links</span><span style='opacity: 0.5'>Click to fill</span>";
            menu.appendChild(header);

            links.forEach(link => {
                const item = document.createElement("div");
                item.className = "lv-item";
                item.style.flexDirection = "column";
                item.style.alignItems = "flex-start";
                item.style.gap = "2px";
                
                item.innerHTML = `
                    <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
                        <div class="lv-label" style="font-size: 13px;">${link.label}</div>
                        <div class="lv-copy-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></div>
                    </div>
                    <div style="font-size: 10px; color: #64748b; width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${link.url}</div>
                `;
                
                item.addEventListener("click", (e) => {
                   e.preventDefault();
                   e.stopPropagation();
                   handleSelect(link.url, target, item);
                });
                menu.appendChild(item);
            });
        }
    });

    root.appendChild(menu);
    activeMenu = menu;

    const closeHandler = (e) => {
        if (!activeMenu) return;
        
        // Use composedPath to check if the click was inside our shadow UI
        const path = e.composedPath();
        const clickedInside = path.some(el => 
            el === activeMenu || 
            el === target || 
            (el.id === "linkvault-shadow-host")
        );

        if (!clickedInside) {
            removeMenu();
            document.removeEventListener("mousedown", closeHandler);
        }
    };
    document.addEventListener("mousedown", closeHandler);

    // Close when the user starts typing (indicating they want to enter text manually)
    const inputHandler = () => {
        removeMenu();
        target.removeEventListener("input", inputHandler);
    };
    target.addEventListener("input", inputHandler);
};

document.addEventListener("focusin", (e) => {
    if (!isContextValid()) return;
    const target = e.target;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        if (target.type !== "checkbox" && target.type !== "radio" && target.type !== "button" && target.type !== "submit") {
            showMenu(target);
        }
    }
});

// Periodic cleanup if target is gone
setInterval(() => {
    if (!isContextValid()) return;
    if (activeMenu && !document.body.contains(activeInput)) {
        removeMenu();
    }
}, 3000);
