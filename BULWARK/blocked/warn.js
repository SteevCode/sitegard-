document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const url = params.get('url');
    const score = params.get('score');

    if (url) {
        const urlBox = document.getElementById('blocked-url');
        if (urlBox) urlBox.textContent = url;
    }

    if (score) {
        const scoreEl = document.getElementById('riskScore');
        if (scoreEl) scoreEl.textContent = score + '%';

        const debugInfo = document.getElementById('debugInfo');
        if (debugInfo) debugInfo.style.display = 'block';
    }

    const goBackBtn = document.getElementById('goBackBtn');
    if (goBackBtn) {
        goBackBtn.addEventListener('click', () => {
            // Try to go back, otherwise close tab
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.close();
            }
        });
    }

    const proceedBtn = document.getElementById('proceedBtn');
    if (proceedBtn) {
        proceedBtn.addEventListener('click', () => {
            if (url) {
                // To proceed, we need to tell the extension to whitelist this temporarily
                chrome.runtime.sendMessage({
                    action: "allow_temporary_bypass",
                    url: url
                }, () => {
                    // Force navigation to the original URL
                    window.location.href = url;
                });
            }
        });
    }
});
