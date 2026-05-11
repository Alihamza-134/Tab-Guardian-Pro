window.addEventListener('beforeunload', (event) => {
    // We only trigger this if the URL is in the protected list
    // Chrome requires a return value to trigger the prompt
    chrome.storage.local.get("vault", (data) => {
        const url = window.location.href;
        if (data.vault.protectedUrls && data.vault.protectedUrls[url]) {
            // Note: Modern Chrome ignores the custom string and shows a generic one
            event.preventDefault();
            event.returnValue = ''; 
        }
    });
});