let isLocked = false;

async function checkInitialLock() {
    const url = window.location.href;
    const { vault } = await chrome.storage.local.get("vault");
    
    if (vault.protectedUrls && vault.protectedUrls[url]) {
        injectOverlay();
    }
}

function injectOverlay() {
    if (document.getElementById('tab-guardian-overlay')) return;

    isLocked = true;
    document.body.classList.add('tab-guardian-locked');

    const overlay = document.createElement('div');
    overlay.id = 'tab-guardian-overlay';
    overlay.className = 'tab-guardian-overlay';
    
    overlay.innerHTML = `
        <div class="tab-guardian-card">
            <h2>Tab Protected</h2>
            <p style="font-size: 0.9rem; color: #666; margin-bottom: 1.5rem;">Enter master password to unlock</p>
            <input type="password" id="tg-pass" class="tab-guardian-input" placeholder="Password" autofocus>
            <button id="tg-unlock-btn" class="tab-guardian-btn">Unlock Tab</button>
            <div id="tg-error" style="color: red; font-size: 0.8rem; margin-top: 0.5rem; display: none;">Incorrect password</div>
        </div>
    `;

    document.documentElement.appendChild(overlay);

    document.getElementById('tg-unlock-btn').onclick = handleUnlock;
    document.getElementById('tg-pass').onkeydown = (e) => { if (e.key === 'Enter') handleUnlock(); };
    
    // Block shortcuts
    window.addEventListener('keydown', blockShortcuts, true);
    window.addEventListener('contextmenu', preventContext, true);
}

async function handleUnlock() {
    const input = document.getElementById('tg-pass').value;
    const { vault } = await chrome.storage.local.get("vault");
    
    const hashed = await hashPassword(input);
    if (hashed === vault.passwordHash) {
        removeOverlay();
        // Remove from persistent lock if unlocked manually
        delete vault.protectedUrls[window.location.href];
        chrome.storage.local.set({ vault });
    } else {
        document.getElementById('tg-error').style.display = 'block';
    }
}

function removeOverlay() {
    const overlay = document.getElementById('tab-guardian-overlay');
    if (overlay) overlay.remove();
    isLocked = false;
    document.body.classList.remove('tab-guardian-locked');
    window.removeEventListener('keydown', blockShortcuts, true);
    window.removeEventListener('contextmenu', preventContext, true);
}

function blockShortcuts(e) {
    if (!isLocked) return;
    // Block F12, Ctrl+S, Ctrl+U, Ctrl+Shift+I, etc.
    if (e.keyCode === 123 || (e.ctrlKey && (e.shiftKey && e.keyCode === 73) || e.keyCode === 83 || e.keyCode === 85)) {
        e.preventDefault();
        return false;
    }
}

function preventContext(e) {
    if (isLocked) e.preventDefault();
}

chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "lock_state_changed") {
        msg.locked ? injectOverlay() : removeOverlay();
    }
});

// Run on start
checkInitialLock();