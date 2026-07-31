document.addEventListener('DOMContentLoaded', () => {
    // Parse URL parameters to show more details
    const urlParams = new URLSearchParams(window.location.search);
    const blockedUrl = urlParams.get('url');
    const score = urlParams.get('score');

    if (blockedUrl) {
        try {
            const domain = new URL(blockedUrl).hostname;
            const h1 = document.querySelector('h1');
            if (h1) h1.innerText = `Phishing Detected: ${domain}`;
        } catch (e) {
            console.error('Invalid URL:', blockedUrl);
        }
    }

    if (score) {
        const msg = document.getElementById('message');
        if (msg) {
            msg.innerHTML = `Bulwark has blocked this site because it has been identified as a <strong>Severe Phishing Threat</strong>.<br>Risk Score: <span style="color:#ef4444; font-weight:bold">${score}%</span>`;
        }
    }

    const closeBtn = document.querySelector('a.btn');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.close();
        });
    }
});
