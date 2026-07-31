// privacy-analyzer.js - Privacy Analysis Module
export class PrivacyAnalyzer {
  constructor() {
    this.dailyAnalyzed = 0;
    this.totalScans = 0;
    this.enabled = true;
    this.lastResetDate = new Date().toDateString();
    this.storedSites = [];
    this.init();
  }

  async init() {
    await this.loadStoredData();
    this.checkDailyReset();
  }

  async loadStoredData() {
    try {
      const data = await this.getStorageData();
      this.dailyAnalyzed = data.dailyAnalyzed || 0;
      this.totalScans = data.totalScans || 0;
      this.storedSites = data.storedSites || [];
      this.lastResetDate = data.lastResetDate || new Date().toDateString();
      this.enabled = data.enabled !== false;
    } catch (error) {
      console.error('Error loading stored data:', error);
      this.dailyAnalyzed = 0;
      this.totalScans = 0;
      this.storedSites = [];
      this.enabled = true;
    }
  }

  async saveStoredData() {
    try {
      await this.setStorageData({
        dailyAnalyzed: this.dailyAnalyzed,
        totalScans: this.totalScans,
        storedSites: this.storedSites,
        lastResetDate: this.lastResetDate,
        enabled: this.enabled
      });
    } catch (error) {
      console.error('Error saving data:', error);
    }
  }

  async reset() {
    this.dailyAnalyzed = 0;
    this.totalScans = 0;
    this.storedSites = [];
    await this.saveStoredData();
    console.log('Privacy Analyzer data reset');
  }

  checkDailyReset() {
    const today = new Date().toDateString();
    if (today !== this.lastResetDate) {
      this.dailyAnalyzed = 0;
      this.lastResetDate = today;
      this.saveStoredData();
    }
  }

  async analyzePrivacyPolicy(url, domain, sendResponse) {
    try {
      console.log(`🔍 Analyzing privacy policy for: ${domain} at ${url}`);

      if (!url || !this.isValidUrl(url)) {
        throw new Error("Invalid privacy policy URL");
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      if (!this.enabled) {
        throw new Error("Privacy analysis is disabled");
      }

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const html = await response.text();
      const text = this.cleanHtml(html);

      if (text.length < 200) {
        throw new Error("Not enough text content found for analysis");
      }

      const analysisResult = await this.enhancedAnalyzeText(text, domain);

      if (analysisResult.success) {
        sendResponse({
          success: true,
          data: analysisResult
        });
      } else {
        throw new Error(analysisResult.error || "Analysis failed");
      }

    } catch (error) {
      console.error('Privacy analysis error:', error);
      let errorMessage = error.message;
      if (error.name === 'AbortError') errorMessage = "Request timed out.";
      else if (error.message.includes('Failed to fetch')) errorMessage = "Network error.";

      sendResponse({
        success: false,
        error: errorMessage
      });
    }
  }

  async enhancedAnalyzeText(text, domain) {
    try {
      this.dailyAnalyzed++;
      this.totalScans++;
      await this.saveStoredData();

      const analysis = this.performAnalysis(text);
      const overallScore = this.calculateOverallScore(analysis);

      await this.storeSiteAnalysisSafely(domain, analysis, overallScore);

      return {
        success: true,
        domain: domain,
        overallScore: overallScore,
        analysis: analysis,
        dailyAnalyzed: this.dailyAnalyzed
      };

    } catch (error) {
      console.error('Analysis error:', error);
      return {
        success: false,
        error: error.message,
        domain: domain
      };
    }
  }

  performAnalysis(text) {
    const lowerText = text.toLowerCase();

    // 1. READ SENSITIVE DATA (Collection)
    const readAnalysis = this.analyzeCollection(lowerText);

    // 2. SHARE SENSITIVE DATA
    const shareAnalysis = this.analyzeSharing(lowerText, readAnalysis.allFoundItems);

    // 3. STORE SENSITIVE DATA
    const storeAnalysis = this.analyzeStorage(lowerText, readAnalysis.allFoundItems);

    // 4. PROTECTION
    const protectionAnalysis = this.analyzeProtection(lowerText);

    return {
      read: readAnalysis,
      share: shareAnalysis,
      store: storeAnalysis,
      protection: protectionAnalysis,
      // Helper for UI to show all found data types nicely
      dataSummary: {
        highlySensitive: readAnalysis.highlySensitiveFound,
        lessSensitive: readAnalysis.lessSensitiveFound
      }
    };
  }

  analyzeCollection(text) {
    const highlySensitive = [
      { id: 'passwords', label: 'Passwords', terms: ['password', 'login details', 'account credentials'] },
      { id: 'location', label: 'Location', terms: ['gps', 'precise location', 'geolocation', 'coordinates', 'location data'] },
      { id: 'storage', label: 'Storage/Files', terms: ['storage access', 'photos', 'media', 'files', 'sd card'] },
      { id: 'images', label: 'Images/Videos', terms: ['camera', 'photos', 'videos', 'facial recognition'] },
      { id: 'financial', label: 'Financial Info', terms: ['credit card', 'bank account', 'payment'] },
      { id: 'biometric', label: 'Biometrics', terms: ['fingerprint', 'face id', 'biometric'] },
      { id: 'government', label: 'Gov ID', terms: ['social security', 'ssn', 'passport', 'driver\'s license'] }
    ];

    const lessSensitive = [
      { id: 'name', label: 'Name', terms: ['full name', 'first name', 'your name'] },
      { id: 'email', label: 'Email/Gmail', terms: ['email address', 'gmail', 'contact info'] },
      { id: 'cookies', label: 'Cookies', terms: ['cookies', 'web beacons', 'pixels'] },
      { id: 'device', label: 'Device Info', terms: ['ip address', 'device id', 'browser'] },
      { id: 'usage', label: 'Usage Data', terms: ['app usage', 'interaction', 'clicks'] }
    ];

    const highlyFound = this.findMatches(text, highlySensitive);
    const lessFound = this.findMatches(text, lessSensitive);

    // Calculate score based on SENSITIVITY
    // More highly sensitive data = Higher Score (Worse Privacy)
    // 1 Highly Sensitive item = +15%, 1 Less Sensitive = +5%
    let score = (highlyFound.length * 15) + (lessFound.length * 5);
    score = Math.min(100, score); // Cap at 100%

    return {
      score: score,
      highlySensitiveFound: highlyFound,
      lessSensitiveFound: lessFound,
      allFoundItems: [...highlyFound, ...lessFound],
      evidence: this.findEvidenceContext(text, ['collect', 'gather', 'information we collect'])
    };
  }

  analyzeSharing(text, collectedItems) {
    const sharingTerms = ['share', 'third party', 'parties', 'partners', 'advertisers', 'marketing', 'sell'];
    const sharingMatches = this.findContextMatches(text, sharingTerms);

    // Base sharing score from keyword frequency
    let score = Math.min(100, sharingMatches.length * 10);

    // Adjust based on collected data sensitivity
    // If they collect sensitive data AND have many sharing keywords, risk is higher
    if (collectedItems.length > 0 && score > 0) {
      score += (collectedItems.length * 5);
    }

    return {
      score: Math.min(100, score),
      evidence: sharingMatches.slice(0, 3)
    };
  }

  analyzeStorage(text, collectedItems) {
    const storageTerms = ['store', 'retain', 'keep', 'database', 'servers', 'retention'];
    const storageMatches = this.findContextMatches(text, storageTerms);

    let score = Math.min(100, storageMatches.length * 8);

    if (collectedItems.length > 0) {
      score += (collectedItems.length * 2);
    }

    return {
      score: Math.min(100, score),
      evidence: storageMatches.slice(0, 3)
    };
  }

  analyzeProtection(text) {
    const protectionTerms = ['encrypt', 'security', 'ssl', 'protect', 'secure', 'guard', 'safety'];
    const matches = this.findContextMatches(text, protectionTerms);

    let score = Math.min(100, matches.length * 15);

    return {
      score: score,
      evidence: matches.slice(0, 3)
    };
  }

  findMatches(text, categories) {
    const found = [];
    categories.forEach(cat => {
      // Check if any terms for this category are in the text
      if (cat.terms.some(term => text.includes(term))) {
        found.push(cat.label);
      }
    });
    return found;
  }

  findContextMatches(text, terms) {
    const matches = [];
    // Simple sentence extraction
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];

    sentences.forEach(sentence => {
      const lowerSentence = sentence.toLowerCase().trim();
      if (terms.some(term => lowerSentence.includes(term)) && lowerSentence.length > 20 && lowerSentence.length < 300) {
        matches.push(sentence.trim());
      }
    });

    // Return unique matches
    return [...new Set(matches)].slice(0, 10);
  }

  findEvidenceContext(text, terms) {
    return this.findContextMatches(text, terms).slice(0, 3);
  }

  calculateOverallScore(analysis) {
    // 0 = Best Privacy, 100 = Worst Privacy (Risk Score)

    let risk = 0;

    risk += analysis.read.score * 0.4;  // 40% weight
    risk += analysis.share.score * 0.4; // 40% weight
    risk += analysis.store.score * 0.2; // 20% weight

    // Mitigate risk with protection
    const protectionFactor = analysis.protection.score / 100; // 0 to 1
    risk = risk * (1 - (protectionFactor * 0.3));

    return Math.round(Math.max(0, Math.min(100, risk)));
  }

  isValidUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  cleanHtml(html) {
    let text = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
      .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Basic entity decoding
    text = text
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&[#\w]+;/g, " ");

    return text.replace(/\s+/g, " ").trim();
  }

  async storeSiteAnalysisSafely(domain, analysis, overallScore) {
    const siteData = {
      domain: domain,
      overallScore: overallScore,
      analysis: analysis,
      timestamp: Date.now(),
      date: new Date().toISOString().split('T')[0]
    };

    await this.loadStoredData();
    // Remove existing entry
    this.storedSites = this.storedSites.filter(site => site.domain !== domain);
    // Add new
    this.storedSites.unshift(siteData);
    if (this.storedSites.length > 5) this.storedSites = this.storedSites.slice(0, 5);
    await this.saveStoredData();
  }

  getStorageData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['privacyAnalyzerData'], (result) => {
        const data = result.privacyAnalyzerData || {};
        resolve({
          dailyAnalyzed: data.dailyAnalyzed || 0,
          totalScans: data.totalScans || 0,
          storedSites: data.storedSites || [],
          lastResetDate: data.lastResetDate || new Date().toDateString(),
          enabled: data.enabled !== false
        });
      });
    });
  }

  setStorageData(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set({
        privacyAnalyzerData: data
      }, resolve);
    });
  }

  getPrivacyStats(sendResponse) {
    const overallScore = this.storedSites.length > 0
      ? Math.round(this.storedSites.reduce((sum, site) => sum + site.overallScore, 0) / this.storedSites.length)
      : 0;

    sendResponse({
      success: true,
      data: {
        dailyAnalyzed: this.dailyAnalyzed || 0,
        totalScans: this.totalScans || 0,
        storedSites: this.storedSites || [],
        overallPrivacyScore: overallScore,
        enabled: this.enabled
      }
    });
  }

  async handlePrivacyMessage(request, sendResponse) {
    try {
      switch (request.action) {
        case "privacy_getStats":
          this.getPrivacyStats(sendResponse);
          break;
        case "privacy_toggle":
          this.enabled = request.enabled;
          this.saveStoredData();
          sendResponse({ success: true, enabled: this.enabled });
          break;
        default:
          sendResponse({ success: false, error: "Unknown privacy action" });
      }
    } catch (error) {
      console.error('Privacy message error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
}