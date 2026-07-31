
// blocked.js
// Optional: Customize message based on URL params
const params = new URLSearchParams(window.location.search);
const reason = params.get('reason');
const messageEl = document.getElementById('message');

if (messageEl) {
    if (reason === 'time_limit') {
        messageEl.textContent = 'You have reached your daily time limit for this site.';
    } else if (reason === 'privacy') {
        messageEl.textContent = 'This site was blocked due to high privacy risks.';
    }
}

const closeBtn = document.getElementById('closeBtn');
if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        window.close();
    });
}
