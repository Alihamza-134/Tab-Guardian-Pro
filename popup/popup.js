document.addEventListener('DOMContentLoaded', async () => {
    const { vault } = await chrome.storage.local.get("vault");
    const setupScreen = document.getElementById('setup-screen');
    const mainScreen = document.getElementById('main-screen');

    if (!vault || !vault.passwordHash) {
        setupScreen.style.display = 'block';
    } else {
        mainScreen.style.display = 'block';
        updateUI();
    }

    // Save New Password
    document.getElementById('save-pass').onclick = async () => {
        const pass = document.getElementById('new-pass').value;
        if (pass.length < 4) return alert("Password too short");
        
        const hashed = await hashPassword(pass);
        await chrome.storage.local.set({ 
            vault: { passwordHash: hashed, protectedUrls: {} } 
        });
        location.reload();
    };

    // Toggle Lock
    document.getElementById('toggle-btn').onclick = async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const { vault } = await chrome.storage.local.get("vault");
        
        const isLocked = !!vault.protectedUrls[tab.url];
        if (isLocked) {
            // If already locked, the user must unlock via the page overlay
            alert("This tab is already locked. Please unlock it directly on the page.");
        } else {
            vault.protectedUrls[tab.url] = { timestamp: Date.now() };
            await chrome.storage.local.set({ vault });
            chrome.tabs.sendMessage(tab.id, { action: "lock_state_changed", locked: true });
            updateUI();
        }
    };
});

async function updateUI() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const { vault } = await chrome.storage.local.get("vault");
    const status = document.getElementById('tab-status');
    const btn = document.getElementById('toggle-btn');

    if (vault.protectedUrls[tab.url]) {
        status.innerText = "Protected";
        status.style.color = "#059669";
        btn.innerText = "Unlock via Page";
        btn.disabled = true;
    } else {
        status.innerText = "Unprotected";
        btn.innerText = "Lock Current Tab";
        btn.disabled = false;
    }
}