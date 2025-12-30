// privacy-analyzer.js - Privacy Analysis Module
export class PrivacyAnalyzer {
  constructor() {
    this.dailyAnalyzed = 0;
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
      this.storedSites = data.storedSites || [];
      this.lastResetDate = data.lastResetDate || new Date().toDateString();
    } catch (error) {
      console.error('Error loading stored data:', error);
      this.dailyAnalyzed = 0;
      this.storedSites = [];
    }
  }

  async saveStoredData() {
    try {
      await this.setStorageData({
        dailyAnalyzed: this.dailyAnalyzed,
        storedSites: this.storedSites,
        lastResetDate: this.lastResetDate
      });
    } catch (error) {
      console.error('Error saving data:', error);
    }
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

      // Fetch privacy policy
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

      // Perform analysis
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
      if (error.name === 'AbortError') {
        errorMessage = "Request timed out. The privacy policy page might be slow or unavailable.";
      } else if (error.message.includes('Failed to fetch')) {
        errorMessage = "Network error. Check your internet connection and try again.";
      }

      sendResponse({
        success: false,
        error: errorMessage
      });
    }
  }

  async enhancedAnalyzeText(text, domain) {
    try {
      // Increment daily counter
      this.dailyAnalyzed++;
      await this.saveStoredData();

      // Simplified analysis (you can enhance this with NLP)
      const analysis = this.performBasicAnalysis(text);
      const overallScore = this.calculateOverallScore(analysis);
      
      // Store results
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

  performBasicAnalysis(text) {
    const lowerText = text.toLowerCase();
    
    return {
      dataCollection: { 
        score: this.calculateDataCollectionScore(lowerText),
        evidence: this.extractDataCollectionEvidence(lowerText)
      },
      dataUsage: { 
        score: this.calculateDataUsageScore(lowerText),
        evidence: this.extractDataUsageEvidence(lowerText)
      },
      dataSharing: { 
        score: this.calculateDataSharingScore(lowerText),
        evidence: this.extractDataSharingEvidence(lowerText)
      },
      userRights: { 
        score: this.calculateUserRightsScore(lowerText),
        evidence: this.extractUserRightsEvidence(lowerText)
      },
      security: { 
        score: this.calculateSecurityScore(lowerText),
        evidence: this.extractSecurityEvidence(lowerText)
      },
      redFlags: this.extractRedFlags(lowerText)
    };
  }

  calculateDataCollectionScore(text) {
    const collectionTerms = ['collect', 'gather', 'store', 'personal information', 'user data'];
    return this.calculateTermScore(text, collectionTerms, 70);
  }

  calculateDataUsageScore(text) {
    const usageTerms = ['use your data', 'analyze', 'improve service', 'personalize'];
    return this.calculateTermScore(text, usageTerms, 60);
  }

  calculateDataSharingScore(text) {
    const sharingTerms = ['share with', 'third party', 'partners', 'sell your data'];
    return this.calculateTermScore(text, sharingTerms, 80);
  }

  calculateUserRightsScore(text) {
    const rightsTerms = ['delete your data', 'access your data', 'opt out', 'privacy rights'];
    return this.calculateTermScore(text, rightsTerms, 30); // Lower score is better for rights
  }

  calculateSecurityScore(text) {
    const securityTerms = ['encryption', 'secure storage', 'protect your data', 'security measures'];
    return this.calculateTermScore(text, securityTerms, 30); // Lower score is better for security
  }

  calculateTermScore(text, terms, baseScore) {
    let score = 0;
    terms.forEach(term => {
      if (text.includes(term)) {
        score += baseScore / terms.length;
      }
    });
    return Math.min(score, 100);
  }

  extractDataCollectionEvidence(text) {
    return this.extractEvidence(text, ['collect', 'gather', 'store']);
  }

  extractDataUsageEvidence(text) {
    return this.extractEvidence(text, ['use', 'analyze', 'personalize']);
  }

  extractDataSharingEvidence(text) {
    return this.extractEvidence(text, ['share', 'third party', 'partner']);
  }

  extractUserRightsEvidence(text) {
    return this.extractEvidence(text, ['delete', 'access', 'opt out']);
  }

  extractSecurityEvidence(text) {
    return this.extractEvidence(text, ['encryption', 'secure', 'protect']);
  }

  extractEvidence(text, terms) {
    const evidence = [];
    terms.forEach(term => {
      if (text.includes(term)) {
        evidence.push(`Found term: ${term}`);
      }
    });
    return evidence.slice(0, 3);
  }

  extractRedFlags(text) {
    const redFlags = [];
    const criticalTerms = ['biometric data', 'social security', 'ssn', 'passport number'];
    
    criticalTerms.forEach(term => {
      if (text.includes(term)) {
        redFlags.push(term);
      }
    });
    
    return redFlags;
  }

  calculateOverallScore(analysis) {
    // Weighted scoring (higher score = worse privacy)
    const weights = {
      dataCollection: 0.25,
      dataSharing: 0.30,
      dataUsage: 0.20,
      userRights: 0.15,
      security: 0.10
    };

    let weightedScore = 0;
    
    // Negative factors (higher score = worse privacy)
    weightedScore += analysis.dataCollection.score * weights.dataCollection;
    weightedScore += analysis.dataSharing.score * weights.dataSharing;
    weightedScore += analysis.dataUsage.score * weights.dataUsage;
    
    // Positive factors (higher score = better privacy)
    weightedScore -= analysis.userRights.score * weights.userRights;
    weightedScore -= analysis.security.score * weights.security;

    // Red flags significantly increase risk
    if (analysis.redFlags.length > 0) {
      weightedScore += analysis.redFlags.length * 10;
    }

    // Convert to privacy score (0-100, where 100 is best privacy)
    const normalizedScore = Math.max(0, Math.min(100, 100 - weightedScore));
    
    return Math.round(normalizedScore);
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
    
    // Remove existing entry if present
    this.storedSites = this.storedSites.filter(site => site.domain !== domain);
    
    // Add new entry at beginning
    this.storedSites.unshift(siteData);
    
    // Keep only latest sites
    if (this.storedSites.length > 5) {
      this.storedSites = this.storedSites.slice(0, 5);
    }

    await this.saveStoredData();
  }

  getStorageData() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['privacyAnalyzerData'], (result) => {
        const data = result.privacyAnalyzerData || {};
        resolve({
          dailyAnalyzed: data.dailyAnalyzed || 0,
          storedSites: data.storedSites || [],
          lastResetDate: data.lastResetDate || new Date().toDateString()
        });
      });
    });
  }

  setStorageData(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ 
        privacyAnalyzerData: {
          dailyAnalyzed: data.dailyAnalyzed,
          storedSites: data.storedSites,
          lastResetDate: data.lastResetDate
        }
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
        storedSites: this.storedSites || [],
        overallPrivacyScore: overallScore
      }
    });
  }

  async handlePrivacyMessage(request, sendResponse) {
    try {
      switch (request.action) {
        case "privacy_getStats":
          this.getPrivacyStats(sendResponse);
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