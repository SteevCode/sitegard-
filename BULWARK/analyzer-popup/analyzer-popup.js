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

    // ENHANCED: Policy link finding with multiple strategies
    async findPrivacyPolicyLink() {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => {
                resolve({ 
                    found: false, 
                    error: "Content script timeout - trying alternative methods..." 
                });
            }, 8000); // Increased timeout

            chrome.tabs.sendMessage(this.currentTab.id, { action: "find_link" }, (response) => {
                clearTimeout(timeout);
                
                if (chrome.runtime.lastError) {
                    console.error('Content script error:', chrome.runtime.lastError);
                    // Fallback: Try common policy URLs
                    this.tryCommonPolicyUrls().then(fallbackUrl => {
                        if (fallbackUrl) {
                            resolve({ 
                                found: true, 
                                url: fallbackUrl,
                                domain: this.getDomainFromUrl(this.currentTab.url),
                                method: 'fallback'
                            });
                        } else {
                            resolve({ 
                                found: false, 
                                error: "Cannot access page content and no fallback found." 
                            });
                        }
                    });
                } else if (response && response.found) {
                    resolve(response);
                } else {
                    // Try alternative methods
                    this.tryCommonPolicyUrls().then(fallbackUrl => {
                        if (fallbackUrl) {
                            resolve({ 
                                found: true, 
                                url: fallbackUrl,
                                domain: this.getDomainFromUrl(this.currentTab.url),
                                method: 'common_urls'
                            });
                        } else {
                            resolve({ 
                                found: false, 
                                error: response?.error || "No privacy policy link found using any method" 
                            });
                        }
                    });
                }
            });
        });
    }

    // NEW: Try common privacy policy URL patterns
    async tryCommonPolicyUrls() {
        const domain = this.getDomainFromUrl(this.currentTab.url);
        const commonPaths = [
            '/privacy',
            '/privacy-policy', 
            '/privacy.html',
            '/privacy.php',
            '/legal/privacy',
            '/privacy-notice',
            '/privacy-statement',
            '/data-policy',
            '/privacy-policy.html'
        ];

        for (const path of commonPaths) {
            const testUrl = `https://${domain}${path}`;
            if (await this.urlExists(testUrl)) {
                return testUrl;
            }
        }
        return null;
    }

    // NEW: Check if URL likely exists
    async urlExists(url) {
        return new Promise((resolve) => {
            // Simple HEAD request simulation
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = url;
        });
    }

    // ENHANCED: Analysis with retry logic
    async startAnalysis() {
        if (!this.currentTab) {
            this.showError('No active tab found', false);
            return;
        }

        if (this.isRestrictedPage(this.currentTab.url)) {
            this.showError('Cannot analyze browser system pages', false);
            return;
        }

        this.showLoading();
        document.getElementById('currentSiteStatus').innerHTML = 
            '<span class="status-scanning">Analyzing privacy policy...</span>';

        try {
            // First, find privacy policy link with multiple strategies
            const policyResponse = await this.findPrivacyPolicyLinkWithRetry();
            
            if (!policyResponse.found) {
                this.showError(policyResponse.error || 'No privacy policy found on this page', true);
                return;
            }

            // Validate the policy URL
            if (!this.isValidPolicyUrl(policyResponse.url)) {
                this.showError('Invalid privacy policy URL format', true);
                return;
            }

            // Analyze with retry logic
            const analysisResult = await this.analyzeWithRetry(
                policyResponse.url, 
                policyResponse.domain
            );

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

    // NEW: Enhanced policy finding with retry
    async findPrivacyPolicyLinkWithRetry(maxRetries = 2) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const result = await this.findPrivacyPolicyLink();
                if (result.found) return result;
                
                if (attempt < maxRetries) {
                    console.log(`Policy link finding attempt ${attempt} failed, retrying...`);
                    await this.delay(1000 * attempt); // Exponential backoff
                }
            } catch (error) {
                console.error(`Attempt ${attempt} failed:`, error);
                if (attempt === maxRetries) throw error;
            }
        }
        return { found: false, error: "All attempts to find policy failed" };
    }

    // NEW: Enhanced analysis with retry
    async analyzeWithRetry(url, domain, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const result = await this.analyzePrivacyPolicy(url, domain);
                if (result.success) return result;
                
                if (attempt < maxRetries) {
                    console.log(`Analysis attempt ${attempt} failed, retrying...`);
                    await this.delay(2000 * attempt); // Exponential backoff
                }
            } catch (error) {
                console.error(`Analysis attempt ${attempt} failed:`, error);
                if (attempt === maxRetries) throw error;
            }
        }
        return { success: false, error: "All analysis attempts failed" };
    }

    // NEW: Utility function for delays
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async analyzePrivacyPolicy(url, domain) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage(
                { 
                    action: "analyze_privacy_policy", 
                    url: url, 
                    domain: domain 
                },
                (response) => {
                    resolve(response || { success: false, error: "No response from analyzer" });
                }
            );
        });
    }

    // FIXED: Display results with proper error handling
    displayResults() {
        this.hideLoading();
        this.hideError();
        
        document.getElementById('analysisResults').style.display = 'block';
        document.getElementById('currentSiteStatus').innerHTML = 
            '<span class="status-active">✅ Analysis complete</span>';

        const analysis = this.currentAnalysis.analysis;
        const overallScore = this.currentAnalysis.overallScore;

        try {
            // Update overall score
            this.updateOverallScore(overallScore);

            // Update critical alerts
            this.updateCriticalAlerts(analysis.redFlags || []);

            // Update risk scores
            this.updateRiskScores(analysis);

            // Render charts
            this.renderCharts(analysis, overallScore);

            // Update evidence
            this.updateEvidence(analysis);
        } catch (error) {
            console.error('Error displaying results:', error);
            this.showError('Error displaying analysis results');
        }
    }

    updateOverallScore(score) {
        const scoreElement = document.getElementById('overallScore');
        scoreElement.textContent = `${score}%`;
        
        // Update color based on score
        scoreElement.className = 'score-value ';
        if (score >= 80) scoreElement.classList.add('score-excellent');
        else if (score >= 60) scoreElement.classList.add('score-good');
        else scoreElement.classList.add('score-poor');
    }

    updateCriticalAlerts(redFlags) {
        const alertElement = document.getElementById('criticalAlert');
        const alertText = document.getElementById('criticalAlertText');
        
        if (redFlags && redFlags.length > 0) {
            alertElement.style.display = 'block';
            alertText.textContent = `High-risk data collection detected: ${redFlags.join(', ')}`;
        } else {
            alertElement.style.display = 'none';
        }
    }

    // FIXED: Risk scores with validation
    updateRiskScores(analysis) {
        const updateScore = (elementId, score, isPositive = false) => {
            const element = document.getElementById(elementId);
            if (!element) return; // Prevent crashes if element missing
            
            const displayScore = isPositive ? score : (100 - (score || 0));
            element.textContent = `${displayScore}%`;
            
            element.className = 'risk-value ';
            if (displayScore >= 80) element.classList.add('risk-low');
            else if (displayScore >= 60) element.classList.add('risk-medium');
            else element.classList.add('risk-high');
        };

        updateScore('collectionScore', analysis.dataCollection?.score || 0);
        updateScore('usageScore', analysis.dataUsage?.score || 0);
        updateScore('sharingScore', analysis.dataSharing?.score || 0);
        updateScore('rightsScore', analysis.userRights?.score || 0, true);
        updateScore('securityScore', analysis.security?.score || 0, true);
    }

    renderCharts(analysis, overallScore) {
        this.renderRiskChart(overallScore);
        this.renderPracticesChart(analysis);
    }

    renderRiskChart(overallScore) {
        const ctx = document.getElementById('riskChart').getContext('2d');
        
        if (window.riskChart) {
            window.riskChart.destroy();
        }

        const riskLevel = 100 - overallScore;

        window.riskChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [riskLevel, 100 - riskLevel],
                    backgroundColor: [
                        riskLevel >= 70 ? '#ef4444' : 
                        riskLevel >= 40 ? '#f59e0b' : '#10b981',
                        'rgba(255,255,255,0.1)'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                }
            }
        });
    }

    renderPracticesChart(analysis) {
        const ctx = document.getElementById('practicesChart').getContext('2d');
        
        if (window.practicesChart) {
            window.practicesChart.destroy();
        }

        const practices = [
            analysis.dataCollection?.score || 0,
            analysis.dataUsage?.score || 0,
            analysis.dataSharing?.score || 0,
            100 - (analysis.userRights?.score || 0),
            100 - (analysis.security?.score || 0)
        ];

        window.practicesChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Collect', 'Use', 'Share', 'Rights', 'Security'],
                datasets: [{
                    data: practices,
                    backgroundColor: practices.map(score => 
                        score >= 70 ? '#ef4444' : 
                        score >= 40 ? '#f59e0b' : '#10b981'
                    ),
                    borderWidth: 0,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        display: false,
                        max: 100
                    },
                    x: {
                        display: true,
                        grid: { display: false },
                        ticks: {
                            color: '#94a3b8',
                            font: { size: 9 }
                        }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => `${context.parsed.y}% risk`
                        }
                    }
                }
            }
        });
    }

    updateEvidence(analysis) {
        const container = document.getElementById('evidenceList');
        container.innerHTML = '';

        const allEvidence = [];
        
        // Collect evidence from all categories
        Object.keys(analysis).forEach(category => {
            if (category !== 'redFlags' && analysis[category]?.evidence) {
                analysis[category].evidence.forEach(evidence => {
                    if (evidence && evidence.trim().length > 0) {
                        allEvidence.push(evidence);
                    }
                });
            }
        });

        // Display top 3 unique evidence items
        const uniqueEvidence = [...new Set(allEvidence)].slice(0, 3);
        
        if (uniqueEvidence.length === 0) {
            container.innerHTML = '<div class="evidence-item">No specific findings in the policy text.</div>';
            return;
        }

        uniqueEvidence.forEach(evidence => {
            const div = document.createElement('div');
            div.className = 'evidence-item';
            div.textContent = evidence;
            container.appendChild(div);
        });
    }

    showLoading() {
        document.getElementById('loadingState').style.display = 'block';
        document.getElementById('errorState').style.display = 'none';
        document.getElementById('analysisResults').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loadingState').style.display = 'none';
    }

    // ENHANCED: Error handling with auto-recovery
    showError(message, retryable = true) {
        this.hideLoading();
        
        // Clear any previous error states completely
        document.getElementById('errorState').style.display = 'block';
        document.getElementById('analysisResults').style.display = 'none';
        document.getElementById('loadingState').style.display = 'none';
        
        document.getElementById('errorMessage').textContent = message;
        
        const retryButton = document.querySelector('#errorState .btn');
        if (retryButton) {
            retryButton.style.display = retryable ? 'flex' : 'none';
            if (retryable) {
                retryButton.onclick = () => {
                    this.hideError();
                    this.startAnalysis();
                };
            }
        }
        
        document.getElementById('currentSiteStatus').innerHTML = 
            '<span style="color: var(--red)">Analysis failed</span>';
            
        // Auto-recover after 10 seconds if retryable
        if (retryable) {
            setTimeout(() => {
                if (document.getElementById('errorState').style.display === 'block') {
                    this.hideError();
                    this.startAnalysis();
                }
            }, 10000);
        }
    }

    hideError() {
        document.getElementById('errorState').style.display = 'none';
        document.getElementById('errorMessage').textContent = '';
    }

    isRestrictedPage(url) {
        return url.startsWith('chrome://') || 
               url.startsWith('about:') || 
               url.startsWith('edge://') ||
               url.startsWith('moz-extension://') ||
               url.startsWith('chrome-extension://');
    }

    isValidPolicyUrl(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
        } catch {
            return false;
        }
    }

    setupEventListeners() {
        // Additional event listeners can be added here
    }
}

// Global functions for button actions
function retryAnalysis() {
    analyzerPopup.startAnalysis();
}

function openDashboard() {
    chrome.tabs.create({ url: 'dashbord1.html' });
    window.close();
}

function openSettings() {
    chrome.tabs.create({ url: 'settings1.html#privacy' });
    window.close();
}

// Initialize the analyzer when the page loads
let analyzerPopup;
document.addEventListener('DOMContentLoaded', () => {
    analyzerPopup = new PrivacyAnalyzerPopup();
});