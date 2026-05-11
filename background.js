// Initialize Context Menus
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "lock-tab",
        title: "Lock this tab",
        contexts: ["page"]
    });

    // Initialize storage if empty
    chrome.storage.local.get(["vault", "settings"], (result) => {
        if (!result.vault) {
            chrome.storage.local.set({ 
                vault: { passwordHash: null, protectedUrls: {} },
                settings: { autoLockMinutes: 0, theme: "system" }
            });
        }
    });
});

// Handle Context Menu Clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "lock-tab") {
        toggleTabLock(tab.id, tab.url);
    }
});

async function toggleTabLock(tabId, url) {
    const { vault } = await chrome.storage.local.get("vault");
    const isLocked = !!vault.protectedUrls[url];
    
    if (isLocked) {
        // Unlocking is handled by the content script overlay
        chrome.tabs.sendMessage(tabId, { action: "trigger_unlock" });
    } else {
        vault.protectedUrls[url] = { timestamp: Date.now(), permanent: true };
        await chrome.storage.local.set({ vault });
        chrome.tabs.sendMessage(tabId, { action: "lock_state_changed", locked: true });
    }
}

// Listen for messages from Content Scripts or Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "check_lock_status") {
        chrome.storage.local.get("vault", (data) => {
            const isLocked = !!data.vault.protectedUrls[sender.url];
            sendResponse({ isLocked });
        });
        return true;
    }
});