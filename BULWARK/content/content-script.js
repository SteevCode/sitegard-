// Content script to find privacy policy links
// Enhanced content script with better policy detection
class EnhancedPrivacyPolicyFinder {
    constructor() {
        this.policyPatterns = [
            'privacy', 'privacy policy', 'privacy notice', 'data policy',
            'data protection', 'terms and conditions', 'terms of service',
            'terms of use', 'legal', 'cookie policy', 'data privacy',
            'gdpr', 'ccpa', 'privacy statement', 'data collection'
        ];

        this.excludedPatterns = [
            'login', 'signin', 'register', 'signup', 'contact',
            'about', 'help', 'support', 'account', 'settings'
        ];

        this.commonSelectors = [
            'footer a', '.footer a', '#footer a',
            '.legal-links a', '.privacy-links a',
            '[class*="privacy"] a', '[class*="policy"] a',
            '[href*="privacy"]', '[href*="policy"]'
        ];

        this.hasAutoScanned = false;

        // Start auto-scan if not on a policy page itself
        if (document.readyState === 'complete') {
            this.handleIdleScan();
        } else {
            window.addEventListener('load', () => {
                setTimeout(() => this.handleIdleScan(), 2000);
            });
        }
    }

    handleIdleScan() {
        if (this.hasAutoScanned) return;
        this.hasAutoScanned = true;

        // Don't auto-scan if we are likely ON a privacy policy page already
        if (this.isLikelyPolicyPage()) {
            console.log("Bulwark: Current page seems to be a policy page. Scanning content directly.");
            // Optional: You could trigger analysis of CURRENT page here
            return;
        }

        // Otherwise, look for a link to one
        const policyUrl = this.findPrivacyPolicyLink();
        if (policyUrl) {
            console.log("Bulwark: Auto-detected policy link:", policyUrl);
            chrome.runtime.sendMessage({
                action: "auto_analyze_privacy",
                url: policyUrl,
                domain: window.location.hostname
            });
        }
    }

    isLikelyPolicyPage() {
        const url = window.location.href.toLowerCase();
        const title = document.title.toLowerCase();
        return this.policyPatterns.some(p => url.includes(p.replace(' ', '-')) || title.includes(p));
    }

    findPrivacyPolicyLink() {
        try {
            const strategies = [
                () => this.findByLinkText(),
                () => this.findByHref(),
                () => this.findByCommonSelectors(),
                () => this.findInFooter(),
                () => this.findByMetaTags()
            ];

            for (const strategy of strategies) {
                const result = strategy();
                if (result) {
                    // console.log(`Found policy using ${strategy.name}:`, result);
                    return result;
                }
            }

            return this.tryCommonUrls();

        } catch (error) {
            console.error('Error finding privacy policy:', error);
            return null;
        }
    }

    findByLinkText() {
        const links = Array.from(document.getElementsByTagName('a'));

        for (const link of links) {
            const text = (link.textContent || '').toLowerCase().trim();
            const href = link.href;

            if (this.isHighConfidencePolicyLink(text, href)) {
                return this.normalizeUrl(href);
            }
        }
        return null;
    }

    isHighConfidencePolicyLink(text, href) {
        if (!text || !href) return false;

        // Skip excluded patterns
        if (this.excludedPatterns.some(pattern =>
            text.includes(pattern) || href.includes(pattern))) {
            return false;
        }

        const highConfidenceTerms = [
            'privacy policy', 'privacy notice', 'data policy'
        ];

        return highConfidenceTerms.some(term =>
            text.includes(term) || href.includes(term)
        );
    }

    findByHref() {
        const links = Array.from(document.links);

        for (const link of links) {
            const href = link.href.toLowerCase();

            if (this.policyPatterns.some(pattern =>
                href.includes(pattern) && !this.excludedPatterns.some(excluded => href.includes(excluded)))) {
                return this.normalizeUrl(link.href);
            }
        }
        return null;
    }

    findByCommonSelectors() {
        for (const selector of this.commonSelectors) {
            try {
                const elements = document.querySelectorAll(selector);
                for (const element of elements) {
                    const text = (element.textContent || '').toLowerCase();
                    const href = element.href;

                    if (this.policyPatterns.some(pattern => text.includes(pattern)) &&
                        !this.excludedPatterns.some(excluded => text.includes(excluded))) {
                        return this.normalizeUrl(href);
                    }
                }
            } catch (error) {
                // console.warn(`Selector ${selector} failed:`, error);
            }
        }
        return null;
    }

    findInFooter() {
        const footer = document.querySelector('footer, .footer, #footer');
        if (footer) {
            const links = footer.getElementsByTagName('a');
            for (const link of links) {
                const text = (link.textContent || '').toLowerCase();
                if (this.policyPatterns.some(pattern => text.includes(pattern))) {
                    return this.normalizeUrl(link.href);
                }
            }
        }
        return null;
    }

    findByMetaTags() {
        const metaTags = document.querySelectorAll('meta[name*="privacy"], meta[name*="policy"]');
        for (const meta of metaTags) {
            const content = meta.getAttribute('content');
            if (content && this.isValidUrl(content)) {
                return this.normalizeUrl(content);
            }
        }
        return null;
    }

    tryCommonUrls() {
        const commonPaths = [
            '/privacy', '/privacy-policy', '/privacy.html',
            '/privacy.php', '/legal/privacy', '/privacy-notice'
        ];

        for (const path of commonPaths) {
            const testUrl = window.location.origin + path;
            if (this.urlLikelyExists(testUrl)) {
                return testUrl;
            }
        }
        return null;
    }

    urlLikelyExists(url) {
        // Check if there's a link to this URL anywhere in DOM
        return !!document.querySelector(`a[href="${url}"], a[href="${url}/"]`);
    }

    normalizeUrl(url) {
        try {
            if (!url) return null;

            // Handle relative URLs
            if (url.startsWith('/')) {
                return window.location.origin + url;
            }

            // Handle protocol-relative URLs
            if (url.startsWith('//')) {
                return window.location.protocol + url;
            }

            // Ensure it's a valid absolute URL
            const urlObj = new URL(url);
            return urlObj.href;

        } catch (error) {
            console.error('Error normalizing URL:', error, url);
            return null;
        }
    }

    isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }
}

const enhancedFinder = new EnhancedPrivacyPolicyFinder();

// Update the message listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "find_link" || request.action === "auto_find_privacy_policy") {
        try {
            const policyUrl = enhancedFinder.findPrivacyPolicyLink();

            sendResponse({
                found: !!policyUrl,
                url: policyUrl,
                domain: window.location.hostname,
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('Error in enhanced content script:', error);
            sendResponse({
                found: false,
                error: error.message,
                domain: window.location.hostname
            });
        }
    }

    return true;
});

// === COSMETIC FILTERING (ADS) ===
// Injected via JS to allow for Whitelisting (Manifest CSS cannot be easily whitelisted)
(function applyCosmeticFiltering() {
    const hostname = window.location.hostname.toLowerCase();

    // EXCLUSION LIST - These sites will NEVER receive cosmetic CSS
    // This fixes issues like missing search bars or UI elements
    const EXCLUDED_DOMAINS = [
        'google.com',
        'www.google.com',
        'chatgpt.com',
        'chat.openai.com',
        'youtube.com',
        'www.youtube.com'
    ];

    // Check if current domain is excluded
    const isExcluded = EXCLUDED_DOMAINS.some(d => hostname === d || hostname.endsWith('.' + d));

    if (isExcluded) {
        console.log(`[Bulwark] Skipping cosmetic filtering for whitelisted domain: ${hostname}`);
        return;
    }

    // THE CSS RULES (Minified from cosmetic.css)
    const COSMETIC_CSS = `
/* Terminate Ads */
[class*="ad-box"], [class*="ad-wrapper"], [class*="ad-container"],
[class*="ads-box"], [class*="ads-wrapper"], [class*="ads-container"],
[id^="ad-"], [id^="ads-"],
[class="ad"], [class="ads"], [id="ad"], [id="ads"],
[data-ad], [data-ads], 
.advertisement, .adsbox, .ad-block,
.google_ad, .doubleclick, .ad-slot,
#google_ads_iframe, [id^="div-gpt-ad"], [id*="google_ads"],
iframe[src*="doubleclick.net"], iframe[src*="googlesyndication.com"],
ins.adsbygoogle, [data-ad-slot], .ad-banner,
.reklama, .pub_300x250, .adsbygoogle-noablate,
.ad-placement, .ad-unit {
  display: none !important;
  visibility: hidden !important;
  height: 0 !important;
  width: 0 !important;
  min-height: 0 !important;
  overflow: hidden !important;
}
`;

    // Inject Style Tag
    const style = document.createElement('style');
    style.id = 'bulwark-cosmetic-filters';
    style.textContent = COSMETIC_CSS;
    (document.head || document.documentElement).appendChild(style);
    console.log("[Bulwark] Applied cosmetic filters");
})();

// === PHISHING SIGNAL COLLECTOR ===
class PhishingSignalCollector {
    constructor() {
        this.analyzed = false;

        // Wait for DOM or explicit trigger
        if (document.readyState === 'complete') {
            this.scheduleAnalysis();
        } else {
            window.addEventListener('load', () => this.scheduleAnalysis());
        }

        // Listen for request from background (in case of manual trigger or re-scan)
        chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
            if (msg.action === "collect_signals") {
                this.collectAndSend();
                sendResponse({ received: true });
            }
        });
    }

    scheduleAnalysis() {
        if (this.analyzed) return;

        // 3-second delay as requested to allow DOM to settle / behavioral signals
        setTimeout(() => {
            if (!this.analyzed) {
                this.collectAndSend();
            }
        }, 3000); // 3 seconds
    }

    collectAndSend() {
        this.analyzed = true;
        const signals = this.extractSignals();
        // console.log("[Bulwark Content] Collected Signals:", signals);

        chrome.runtime.sendMessage({
            action: "signals_collected",
            url: window.location.href,
            signals: signals
        });
    }

    extractSignals() {
        return {
            hasLoginForm: this.checkForLoginForm(),
            isEducational: this.checkForEducationalContent(),
            pageTitle: document.title,
            domainAge: null, // Will be checked by backend if possible, or assumed unknown
            textSample: document.body.innerText.substring(0, 500) // Sample for debugging
        };
    }

    checkForLoginForm() {
        // Look for password fields
        const passwordFields = document.querySelectorAll('input[type="password"]');
        if (passwordFields.length > 0) return true;

        // Look for typical login keywords on buttons/forms if no password field yet (multi-step login)
        // This is looser, but helpful. 
        const buttons = document.querySelectorAll('button, input[type="submit"]');
        const loginKeywords = ['sign in', 'log in', 'login', 'signin', 'continue']; // strict set

        for (let btn of buttons) {
            const txt = (btn.innerText || btn.value || '').toLowerCase();
            if (loginKeywords.some(kw => txt === kw)) return true;
        }

        return false;
    }

    checkForEducationalContent() {
        // Check Meta tags
        const metaDesc = document.querySelector('meta[name="description"]')?.content.toLowerCase() || '';
        const metaKeywords = document.querySelector('meta[name="keywords"]')?.content.toLowerCase() || '';
        const title = document.title.toLowerCase();

        // Check URL
        const url = window.location.href.toLowerCase();

        // Check Body Tokens (first 2000 chars)
        const bodyText = document.body.innerText.substring(0, 2000).toLowerCase();

        const eduKeywords = [
            'documentation', 'tutorial', 'guide', 'how to', 'learn', 'wiki',
            'reference', 'api', 'manual', 'research', 'article', 'news', 'blog'
        ];

        // Strong signals: URL or Title contains 'wiki', 'docs', 'learn'
        if (url.includes('wiki') || url.includes('docs') || url.includes('learn') || url.includes('tutorial')) return true;
        if (title.includes('documentation') || title.includes('tutorial') || title.includes(' - wikipedia')) return true;

        // Content density check
        let matchCount = 0;
        eduKeywords.forEach(kw => {
            if (bodyText.includes(kw)) matchCount++;
        });

        // If we find multiple educational keywords, flag it
        return matchCount >= 2;
    }
}

new PhishingSignalCollector();