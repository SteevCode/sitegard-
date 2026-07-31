class PrivacyAnalyzerPopup {
    constructor() {
        this.currentAnalysis = null;
        this.currentTab = null;
        this.init();
    }

    async init() {
        await this.loadCurrentTab();
        this.updateCurrentSiteDisplay();
        this.startAnalysis();
        this.setupEventListeners();
    }

    async loadCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            this.currentTab = tab;
        } catch (error) {
            console.error('Error loading current tab:', error);
            this.showError('Cannot access current tab');
        }
    }

    updateCurrentSiteDisplay() {
        if (this.currentTab) {
            document.getElementById('currentSiteUrl').textContent = this.getDomainFromUrl(this.currentTab.url);
        }
    }

    getDomainFromUrl(url) {
        try {
            const domain = new URL(url).hostname;
            return domain.replace('www.', '');
        } catch {
            return url;
        }
    }

    async findPrivacyPolicyLink() {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => {
                resolve({
                    found: false,
                    error: "Content script timeout - trying alternative methods..."
                });
            }, 8000);

            chrome.tabs.sendMessage(this.currentTab.id, { action: "find_link" }, (response) => {
                clearTimeout(timeout);

                if (chrome.runtime.lastError) {
                    this.tryCommonPolicyUrls().then(fallbackUrl => {
                        if (fallbackUrl) {
                            resolve({ found: true, url: fallbackUrl, domain: this.getDomainFromUrl(this.currentTab.url) });
                        } else {
                            resolve({ found: false, error: "Cannot access page content and no fallback found." });
                        }
                    });
                } else if (response && response.found) {
                    resolve(response);
                } else {
                    this.tryCommonPolicyUrls().then(fallbackUrl => {
                        if (fallbackUrl) {
                            resolve({ found: true, url: fallbackUrl, domain: this.getDomainFromUrl(this.currentTab.url) });
                        } else {
                            resolve({ found: false, error: "No privacy policy link found" });
                        }
                    });
                }
            });
        });
    }

    async tryCommonPolicyUrls() {
        const domain = this.getDomainFromUrl(this.currentTab.url);
        const commonPaths = ['/privacy', '/privacy-policy', '/privacy.html', '/legal/privacy', '/data-policy'];

        for (const path of commonPaths) {
            const testUrl = `https://${domain}${path}`;
            if (await this.urlExists(testUrl)) return testUrl;
        }
        return null;
    }

    async urlExists(url) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
        });
    }

    async startAnalysis() {
        if (!this.currentTab) return;

        if (this.isRestrictedPage(this.currentTab.url)) {
            this.showError('Cannot analyze browser system pages', false);
            return;
        }

        this.showLoading();
        document.getElementById('currentSiteStatus').innerHTML = '<span class="status-scanning">Analyzing privacy policy...</span>';

        try {
            const policyResponse = await this.findPrivacyPolicyLinkWithRetry();

            if (!policyResponse.found) {
                this.showError(policyResponse.error || 'No privacy policy found on this page', true);
                return;
            }

            const analysisResult = await this.analyzeWithRetry(policyResponse.url, policyResponse.domain);

            if (analysisResult.success) {
                this.currentAnalysis = analysisResult.data;
                this.displayResults();
            } else {
                this.showError(analysisResult.error || 'Analysis failed', true);
            }

        } catch (error) {
            console.error('Analysis error:', error);
            this.showError(error.message || 'Unexpected error during analysis', true);
        }
    }

    async findPrivacyPolicyLinkWithRetry(maxRetries = 2) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            const result = await this.findPrivacyPolicyLink();
            if (result.found) return result;
            if (attempt < maxRetries) await this.delay(1000 * attempt);
        }
        return { found: false, error: "All attempts to find policy failed" };
    }

    async analyzeWithRetry(url, domain, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            const result = await this.analyzePrivacyPolicy(url, domain);
            if (result.success) return result;
            if (attempt < maxRetries) await this.delay(2000 * attempt);
        }
        return { success: false, error: "All analysis attempts failed" };
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async analyzePrivacyPolicy(url, domain) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage(
                { action: "analyze_privacy_policy", url: url, domain: domain },
                (response) => resolve(response || { success: false, error: "No response from analyzer" })
            );
        });
    }

    displayResults() {
        this.hideLoading();
        this.hideError();

        document.getElementById('analysisResults').style.display = 'block';
        document.getElementById('currentSiteStatus').innerHTML = '<span class="status-active">✅ Analysis complete</span>';

        const analysis = this.currentAnalysis.analysis;
        const overallScore = this.currentAnalysis.overallScore;

        try {
            this.updateOverallScore(overallScore);

            // 1. Read Sensitive Data Visualization
            this.updateMetricSection(
                'readScore', 'readBar', 'readNotes',
                analysis.read.score,
                analysis.read.allFoundItems,
                true // isCollection
            );

            // 2. Share Sensitive Data
            this.updateMetricSection(
                'shareScore', 'shareBar', 'shareNotes',
                analysis.share.score,
                analysis.share.evidence,
                false
            );

            // 3. Store Sensitive Data
            this.updateMetricSection(
                'storeScore', 'storeBar', 'storeNotes',
                analysis.store.score,
                analysis.store.evidence,
                false
            );

            // 4. Protection
            const protectionEl = document.getElementById('protectionScore');
            if (protectionEl) {
                const score = analysis.protection.score || 0;
                protectionEl.textContent = `${score}%`;
                protectionEl.style.color = score > 50 ? '#10b981' : '#ef4444';
            }

        } catch (error) {
            console.error('Error displaying results:', error);
            this.showError('Error displaying analysis results');
        }
    }

    updateOverallScore(score) {
        const scoreElement = document.getElementById('overallScore');
        scoreElement.textContent = `${score}%`;
        scoreElement.className = 'score-value ' +
            (score >= 80 ? 'score-poor' : (score >= 40 ? 'score-good' : 'score-excellent'));
        // Note: Higher score = Higher Risk = Poor Score
    }

    updateMetricSection(scoreId, barId, notesId, score, itemsOrEvidence, isCollection) {
        const scoreEl = document.getElementById(scoreId);
        const barEl = document.getElementById(barId);
        const notesEl = document.getElementById(notesId);

        if (scoreEl) scoreEl.textContent = `${score}%`;
        if (barEl) barEl.style.width = `${score}%`;

        if (notesEl) {
            notesEl.innerHTML = ''; // Clear previous

            if (isCollection) {
                // Render tags for collected data
                const items = itemsOrEvidence || [];
                if (items.length === 0) {
                    notesEl.textContent = "No specific sensitive data collection detected.";
                } else {
                    // Split into high and low sensitivity based on known keywords for styling
                    const highSensitiveKeywords = ['Passwords', 'Location', 'Storage', 'Images', 'Financial', 'Biometrics', 'Gov ID'];

                    items.forEach(item => {
                        const isHigh = highSensitiveKeywords.some(k => item.includes(k));
                        const span = document.createElement('span');
                        span.className = `data-tag ${isHigh ? 'tag-sensitive' : 'tag-normal'}`;
                        span.textContent = item;
                        notesEl.appendChild(span);
                    });
                }
            } else {
                // Render evidence text (sentences)
                const evidence = itemsOrEvidence || [];
                if (evidence.length === 0) {
                    notesEl.textContent = "No significant clauses found.";
                } else {
                    evidence.forEach(text => {
                        const div = document.createElement('div');
                        div.style.marginBottom = '4px';
                        // Clean up text
                        let clean = text.length > 90 ? text.substring(0, 90) + '...' : text;
                        div.textContent = `• ${clean}`;
                        notesEl.appendChild(div);
                    });
                }
            }
        }
    }

    showLoading() {
        document.getElementById('loadingState').style.display = 'block';
        document.getElementById('errorState').style.display = 'none';
        document.getElementById('analysisResults').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loadingState').style.display = 'none';
    }

    showError(message, retryable = true) {
        this.hideLoading();
        document.getElementById('errorState').style.display = 'block';
        document.getElementById('analysisResults').style.display = 'none';
        document.getElementById('errorMessage').textContent = message;

        const retryButton = document.querySelector('#errorState .btn');
        if (retryButton) retryButton.style.display = retryable ? 'flex' : 'none';
    }

    hideError() {
        document.getElementById('errorState').style.display = 'none';
    }

    isRestrictedPage(url) {
        return url.startsWith('chrome://') || url.startsWith('edge://');
    }

    setupEventListeners() {
        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) retryBtn.addEventListener('click', () => this.startAnalysis());

        const dashboardBtn = document.getElementById('dashboardBtn');
        if (dashboardBtn) {
            dashboardBtn.addEventListener('click', () => {
                chrome.tabs.create({ url: '../dashboard/dashboard.html' });
                window.close();
            });
        }

        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                chrome.tabs.create({ url: '../settings/settings.html#privacy' });
                window.close();
            });
        }
    }
}


let analyzerPopup;
document.addEventListener('DOMContentLoaded', () => {
    analyzerPopup = new PrivacyAnalyzerPopup();
});