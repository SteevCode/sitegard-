// background.js - Main Bulwark Extension Background Script
import { DiamondWallAdBlocker } from './adblocker-tracker.js';
import { PrivacyAnalyzer } from './privacy-analyzer.js';
import { PHISHING_BLACKLIST } from './phishing-blacklist.js';

// -------------------- PHISHING DETECTOR (RISK BANDS) --------------------
class PhishingDetector {
  constructor(engine) {
    this.engine = engine;
    this.analyzedTabs = new Set(); // Track analyzed tabs to prevent loops
    this.temporaryWhitelist = new Set(); // Allow "Proceed Unsafe" to bypass checks
    this.safeDomains = [
      'google.com', 'www.google.com', 'github.com', 'stackoverflow.com',
      'wikipedia.org', 'microsoft.com', 'apple.com', 'amazon.com',
      'bing.com', 'duckduckgo.com', 'yahoo.com', 'cloudflare.com'
    ];
  }

  addToWhitelist(url) {
    this.temporaryWhitelist.add(url);
    console.log(`[Phishing] Whitelisted temporarily: ${url}`);
    // Remove from whitelist after 5 minutes to auto-protect again later
    setTimeout(() => this.temporaryWhitelist.delete(url), 5 * 60 * 1000);
  }

  async analyzeTab(tabId, url, signals = {}) {
    const analysisKey = `${tabId}|${url}`;
    if (this.analyzedTabs.has(analysisKey)) return; // Already analyzed this URL in this tab
    this.analyzedTabs.add(analysisKey);

    try {
      // 1. Safety Overrides (Always Allow)
      if (this.isSafeOverride(url)) {
        console.log(`[Phishing] Safe Override: ${url}`);
        return;
      }

      // 2. DOM Signals (Login forms, educational content)
      // These come from content-script.js via 'signals' arg

      // 3. Blacklist Check (Immediate Block)
      if (this.isBlacklisted(url)) {
        await this.takeAction(tabId, url, 100, ["User Blacklisted Site"]);
        return;
      }

      // 4. AI Analysis
      const aiResult = await this.getAIScore(url);
      let riskScore = aiResult.score;

      // 5. Risk Adjustments
      let adjustments = [];

      // Trust/Context Adjustments (Reductions)
      if (this.isTrustedDomain(url)) {
        riskScore -= 30;
        adjustments.push("Trusted Domain (-30)");
      }
      if (signals.isEducational) {
        riskScore -= 25;
        adjustments.push("Educational Content (-25)");
      }
      if (signals.pageTitle && signals.pageTitle.toLowerCase().includes('condensed')) {
        // Example context check
      }

      // Behavioral/Structural Increases
      if (signals.hasLoginForm) {
        riskScore += 20;
        adjustments.push("Login Form (+20)");
      }
      // TODO: Add Domain Age check if API available

      // Clamp Score
      riskScore = Math.max(0, Math.min(100, riskScore));

      console.log(`[Phishing] URL: ${url} | Base: ${aiResult.score} | Final: ${riskScore} | Mods: ${adjustments.join(', ')}`);

      // 6. Decision & Action
      await this.takeAction(tabId, url, riskScore, adjustments);

    } catch (error) {
      console.error("Phishing Analysis Failed:", error);
    } finally {
      // Allow re-analysis after some time if needed (e.g. navigation)
      const analysisKey = `${tabId}|${url}`;
      setTimeout(() => this.analyzedTabs.delete(analysisKey), 10000);
    }
  }

  isBlacklisted(url) {
    try {
      const normalize = (u) => {
        try {
          return u.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
        } catch (e) { return u; }
      };

      const normUrl = normalize(url);

      return PHISHING_BLACKLIST.some(blocked => {
        const normBlocked = normalize(blocked);
        // Match if the visited URL starts with the blocked pattern (handling paths)
        // OR if the blocked pattern is just a domain and it matches the start of the visited URL
        return normUrl.startsWith(normBlocked);
      });
    } catch (e) {
      console.error("Blacklist check error:", e);
      return false;
    }
  }

  isSafeOverride(url) {
    if (this.temporaryWhitelist.has(url)) return true;
    if (url.includes('localhost') || url.includes('127.0.0.1')) return true;
    if (url.startsWith('chrome://') || url.startsWith('edge://') || url.startsWith('chrome-extension://')) return true;
    if (url.includes('google.com/search')) return true; // Search results always safe
    return false;
  }

  isTrustedDomain(url) {
    try {
      const hostname = new URL(url).hostname;
      return this.safeDomains.some(d => hostname.endsWith(d));
    } catch (e) { return false; }
  }

  async getAIScore(url) {
    try {
      // Call local Python API
      const apiUrl = `http://127.0.0.1:8000/api/predict?url=${encodeURIComponent(url)}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return { score: data.risk_score || 0 };
      }
    } catch (e) {
      // console.warn("AI Backend unreachable:", e);
    }
    return { score: 0 }; // Fallback
  }

  async takeAction(tabId, url, score, adjustments) {
    // Save debug info for Popup
    chrome.storage.local.set({
      [`debug_risk_${tabId}`]: {
        url, score, adjustments, timestamp: Date.now()
      }
    });

    // Decision Bands
    if (score < 65) {
      // ALLOW - Do nothing (User requested > 65 only blocked)
      return;
    } else {
      // BLOCK (>= 65)
      this.engine.logActivity('phishing', `Blocked: ${new URL(url).hostname} (Risk: ${score}%)`);
      // Update Stats (Increment BEFORE navigation to ensure it counts)
      if (this.engine.adBlockerTracker) {
        this.engine.adBlockerTracker.incrementStat('malware');
      }

      try {
        chrome.tabs.update(tabId, {
          url: chrome.runtime.getURL(`blocked/phishing.html?url=${encodeURIComponent(url)}&score=${score}`)
        });
      } catch (err) {
        console.error("Failed to redirect to block page:", err);
      }
    }
  }
}

// -------------------- SiteBlocker CLASS (DNR VERSION) --------------------
class SiteBlocker {
  constructor() {
    this.blockedSites = new Map(); // Store for UI: 'domain.com' -> { url: 'domain.com', enabled: true, ruleId: 123 }
    this.enabled = true;
    this.baseRuleId = 20000;
    this.init();
  }

  async init() {
    await this.loadBlockedSites();
    // Ensure DNR rules match storage
    await this.syncDNRRules();
  }

  async loadBlockedSites() {
    try {
      const data = await chrome.storage.local.get(['blockedSites', 'siteBlockerEnabled']);
      this.enabled = data.siteBlockerEnabled !== false;

      const loadedSites = data.blockedSites || [];
      this.blockedSites.clear();

      loadedSites.forEach((site, index) => {
        let entry;
        if (typeof site === 'string') {
          entry = { url: site, enabled: true, ruleId: this.baseRuleId + index + 1 };
        } else {
          entry = site;
          // Assign ruleId if missing
          if (!entry.ruleId) {
            entry.ruleId = this.baseRuleId + index + 1;
          }
        }
        this.blockedSites.set(entry.url, entry);
      });

      // Save back normalized objects with IDs immediately to ensure consistency
      await this.saveBlockedSites();

    } catch (error) {
      console.error('Error loading blocked sites:', error);
    }
  }

  async syncDNRRules() {
    // Re-apply all rules based on current enabled state
    // First, clear existing rules in our range
    // We assume rules 20000+ are ours. But to be safe, maybe limit to 30000.
    const currentRules = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = currentRules
      .filter(r => r.id >= 20000 && r.id < 30000)
      .map(r => r.id);

    // Prepare new rules
    const addRules = [];
    if (this.enabled) {
      for (const entry of this.blockedSites.values()) {
        if (entry.enabled) {
          addRules.push(this.createDNRRule(entry.url, entry.ruleId));
        }
      }
    }

    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: removeRuleIds,
      addRules: addRules
    });
  }

  createDNRRule(domain, id) {
    return {
      "id": id,
      "priority": 10000,
      "action": {
        "type": "redirect",
        "redirect": { "url": chrome.runtime.getURL("blocked/blocked.html") }
      },
      "condition": {
        "urlFilter": `||${domain}`,
        "resourceTypes": ["main_frame"]
      }
    };
  }

  async addSite(site) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      if (!normalizedSite) throw new Error("Invalid domain");

      if (this.blockedSites.has(normalizedSite)) {
        throw new Error("Site already blocked");
      }

      // Generate new ID
      const existingIds = Array.from(this.blockedSites.values()).map(e => e.ruleId);
      const outputId = existingIds.length > 0 ? Math.max(...existingIds) + 1 : this.baseRuleId + 1;

      const newEntry = { url: normalizedSite, enabled: true, ruleId: outputId };
      this.blockedSites.set(normalizedSite, newEntry);

      await this.saveBlockedSites();

      // Update DNR
      if (this.enabled) {
        await chrome.declarativeNetRequest.updateDynamicRules({
          addRules: [this.createDNRRule(normalizedSite, outputId)]
        });
      }

      return { success: true, site: normalizedSite };
    } catch (error) {
      console.error('Error adding blocked site:', error);
      throw error;
    }
  }

  async removeSite(site) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      const entry = this.blockedSites.get(normalizedSite);

      if (entry) {
        this.blockedSites.delete(normalizedSite);
        await this.saveBlockedSites();

        // Update DNR
        await chrome.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: [entry.ruleId]
        });
      }
      return { success: true };
    } catch (error) {
      console.error('Error removing blocked site:', error);
      throw error;
    }
  }

  async toggleSite(site, enabled) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      const entry = this.blockedSites.get(normalizedSite);

      if (entry) {
        entry.enabled = enabled;
        this.blockedSites.set(normalizedSite, entry);
        await this.saveBlockedSites();

        // Update DNR specific rule
        if (enabled && this.enabled) {
          await chrome.declarativeNetRequest.updateDynamicRules({
            addRules: [this.createDNRRule(normalizedSite, entry.ruleId)]
          });
        } else {
          await chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: [entry.ruleId]
          });
        }
        return { success: true };
      } else {
        throw new Error("Site not found");
      }
    } catch (error) {
      console.error('Error toggling site:', error);
      throw error;
    }
  }

  async toggleEnabled(enabled) {
    this.enabled = enabled;
    await chrome.storage.local.set({ siteBlockerEnabled: enabled });
    await this.syncDNRRules(); // Re-sync all rules
    return { success: true };
  }

  async saveBlockedSites() {
    const sitesArray = Array.from(this.blockedSites.values());
    await chrome.storage.local.set({ blockedSites: sitesArray });
  }

  normalizeDomain(domain) {
    try {
      let normalized = domain.toLowerCase().trim();
      normalized = normalized.replace(/^https?:\/\//, '');
      normalized = normalized.replace(/^www\./, '');
      normalized = normalized.split('/')[0];
      normalized = normalized.split(':')[0];
      if (!normalized.includes('.') || normalized.length < 3) return null;
      return normalized;
    } catch (error) {
      return null;
    }
  }

  // Legacy check currently not used for blocking but keeping for utility
  isBlocked(url) {
    // The browser handles blocking now via DNR
    return false;
  }

  getStats() {
    return {
      blockedCount: this.blockedSites.size,
      enabled: this.enabled,
      blockedSites: Array.from(this.blockedSites.values())
    };
  }

  handleMessage(request, sendResponse) {
    switch (request.action) {
      case "blocker_addSite":
        this.addSite(request.site).then(sendResponse).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true;
      case "blocker_removeSite":
        this.removeSite(request.site).then(sendResponse).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true;
      case "blocker_toggleSite":
        this.toggleSite(request.site, request.enabled).then(sendResponse).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true;
      case "blocker_toggle":
        this.toggleEnabled(request.enabled).then(sendResponse).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true;
      case "blocker_getStats":
        sendResponse({ success: true, data: this.getStats() });
        return true;
      case "blocker_getBlockedSites":
        sendResponse({ success: true, data: Array.from(this.blockedSites.values()) });
        return true;
    }
    return false;
  }
}

// -------------------- LOG MUTEX --------------------
class Mutex {
  constructor() {
    this._locking = Promise.resolve();
    this._locked = false;
  }

  isLocked() {
    return this._locked;
  }

  lock() {
    let unlockNext;
    const willLock = new Promise(resolve => unlockNext = resolve);
    const prev = this._locking;
    this._locking = this._locking.then(() => willLock);
    return prev.then(() => {
      this._locked = true;
      return () => {
        this._locked = false;
        unlockNext();
      };
    });
  }
}

// -------------------- BulwarkEngine CLASS --------------------
class BulwarkEngine {
  constructor() {
    this.currentSettings = {};
    this.blockedUrls = new Set();
    this.logMutex = new Mutex(); // Mutex for activity log

    // Core modules
    this.adBlockerTracker = new DiamondWallAdBlocker();  // ← ONE instance only
    this.privacyAnalyzer = new PrivacyAnalyzer();
    this.siteBlocker = new SiteBlocker();
    this.phishingDetector = new PhishingDetector(this); // New Phishing Module

    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      this.setupEventListeners();
      console.log('Bulwark Engine ready');
    } catch (error) {
      console.error('Bulwark Engine init error:', error);
    }
  }

  async loadSettings() {
    const defaults = {
      killSwitch: true,
      blockedSites: [],
      blockedSitesEnabled: true,
      activityLog: [],
      stats: { adsBlocked: 0, privacyScans: 0, sitesBlocked: 0 }
    };

    try {
      const data = await chrome.storage.local.get(defaults);
      this.currentSettings = data;
    } catch (error) {
      console.error('Error loading settings:', error);
      this.currentSettings = defaults;
    }
  }

  updateBlockedUrls() { }

  setupEventListeners() {
    try {
      // React to storage changes
      chrome.storage.onChanged.addListener(changes =>
        this.handleSettingsChange(changes)
      );

      // Navigation blocking with SiteBlocker
      // NOTE: We REMOVED the old 'onBeforeNavigate' AI check. 
      // Now we wait for signals or DOM load.
      chrome.webNavigation.onBeforeNavigate.addListener(details => {
        if (details.frameId === 0) {
          if (this.phishingDetector && this.phishingDetector.isBlacklisted(details.url)) {
            this.phishingDetector.takeAction(details.tabId, details.url, 100, ["Immediate Blacklist"]);
          }
        }
      });

      // Listen for signals from content-script.js
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === "signals_collected") {
          if (sender.tab) {
            this.phishingDetector.analyzeTab(sender.tab.id, request.url, request.signals);
          }
        }
      });

      // Unified message listener
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (!request || !request.action) {
          sendResponse({ success: false, error: "no action" });
          return true;
        }

        // privacy_* → PrivacyAnalyzer
        if (request.action.startsWith("privacy_")) {
          this.privacyAnalyzer.handlePrivacyMessage(request, sendResponse);
          return true;
        }

        // blocker_* → SiteBlocker
        if (request.action.startsWith("blocker_")) {
          return this.siteBlocker.handleMessage(request, sendResponse);
        }

        if (request.action.startsWith("diamondwall_") || request.action.startsWith("adblocker_")) {
          if (typeof this.adBlockerTracker.handleMessage === "function") {
            return this.adBlockerTracker.handleMessage(request, sender, sendResponse);
          }
        }

        // General actions, including get_adblocker_stats
        this.handleGeneralMessage(request, sender, sendResponse);
        return true;
      });

      // DNR Debug Listener for Stats & Logging
      if (chrome.declarativeNetRequest.onRuleMatchedDebug) {
        chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
          // Log to console for debugging
          console.log("Rule Matched:", info);

          // 1. Update AdBlocker Stats (if method exists)
          if (this.adBlockerTracker && typeof this.adBlockerTracker.handleRuleMatched === 'function') {
            this.adBlockerTracker.handleRuleMatched(info);
          }

          // 2. Log MANUAL blocks from DNR (Rule IDs 20000-29999)
          const ruleId = info.rule.ruleId;
          if (ruleId >= 20000 && ruleId < 30000) {
            const url = info.request.url;
            this.logActivity('manual_block', `Blocked: ${new URL(url).hostname}`);
          }
        });
      }

    } catch (error) {
      console.error('Error setting up event listeners:', error);
    }
  }

  // Old checkAndBlockUrl & checkUrlWithAI methods REMOVED 
  // to prevent conflict with new PhishingDetector logic.

  async handleGeneralMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case "internal_log_activity":
          // Received from adblocker-tracker.js or other modules
          await this.logActivity(request.type, request.message);
          sendResponse({ success: true });
          break;

        case "killSwitchToggled":
          await chrome.storage.local.set({ killSwitch: request.enabled });
          this.logActivity('system', `Kill Switch ${request.enabled ? 'Enabled' : 'Disabled'}`);
          sendResponse({ success: true });
          break;

        case "getStats":
          sendResponse({ success: true, data: this.currentSettings.stats });
          break;

        case "addBlockedSite":
          this.siteBlocker.addSite(request.site).then(() => {
            // Log as manual action
            this.logActivity('manual_block', `Added to Blocklist: ${request.site}`);
            sendResponse({ success: true });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          break;

        case "removeBlockedSite":
          this.siteBlocker.removeSite(request.site).then(() => {
            this.logActivity('manual_block', `Removed from Blocklist: ${request.site}`);
            sendResponse({ success: true });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          break;

        // 🔹 Dashboard uses this to show Ads Blocked / Trackers Blocked
        case "get_adblocker_stats":
          sendResponse({
            success: true,
            data: this.adBlockerTracker.getStats()
          });
          break;

        case "analyze_privacy_policy":
          await this.privacyAnalyzer.analyzePrivacyPolicy(
            request.url,
            request.domain,
            (response) => {
              if (response && response.success) {
                this.logActivity('privacy', `Analyzed privacy policy for ${request.domain}`);
              }
              sendResponse(response);
            }
          );
          break;

        case "auto_analyze_privacy":
          // Auto-analysis doesn't need to block response, just run it
          this.privacyAnalyzer.analyzePrivacyPolicy(
            request.url,
            request.domain,
            (res) => {
              console.log('Auto-analysis result:', res);
              if (res && res.success) {
                // Only log if we want auto-analysis in the main log 
                this.logActivity('privacy', `Privacy Scan: ${request.domain}`);
              }
            }
          );
          sendResponse({ received: true });
          break;

        case "get_privacy_stats":
          this.privacyAnalyzer.getPrivacyStats(sendResponse);
          break;

        case "reset_all_data":
          // PARTIAL RESET ONLY -> NOW FULL RESET as requested
          // Only clear activity logs, stats, and privacy cache

          const resetStats = { adsBlocked: 0, privacyScans: 0, sitesBlocked: 0 };
          this.currentSettings.stats = resetStats;

          // Clear logs safely
          const unlock = await this.logMutex.lock();
          try {
            this.currentSettings.activityLog = [];
            await chrome.storage.local.set({ activityLog: [] });
          } finally {
            unlock();
          }

          await chrome.storage.local.remove(['privacy_analyzed_sites', 'diamondWallStats', 'phishingHistory']);

          // Reset Privacy Analyzer components (it saves its own empty state)
          await this.privacyAnalyzer.reset();

          // Reset AdBlocker Stats (AI Blocking Counts)
          if (this.adBlockerTracker && typeof this.adBlockerTracker.resetStats === 'function') {
            this.adBlockerTracker.resetStats();
          }

          sendResponse({ success: true });
          break;

        case "clear_activity_log":
          // Reset statistics only
          const newStats = { adsBlocked: 0, privacyScans: 0, sitesBlocked: 0 };
          this.currentSettings.stats = newStats;

          // Clear privacy analysis data AND phishing history (user reported stale data)
          const unlock2 = await this.logMutex.lock();
          try {
            this.currentSettings.activityLog = [];
            await chrome.storage.local.set({ activityLog: [] });
          } finally {
            unlock2();
          }

          await chrome.storage.local.remove(['privacy_analyzed_sites', 'stats', 'phishingHistory']);
          await chrome.storage.local.set({ stats: newStats });

          // Also invoke reset on adblocker if available
          if (this.adBlockerTracker && typeof this.adBlockerTracker.resetStats === 'function') {
            this.adBlockerTracker.resetStats();
          }

          sendResponse({ success: true });
          break;

        case "get_activity_log":
          sendResponse({ success: true, data: this.currentSettings.activityLog || [] });
          break;

        case "get_ai_status":
          // Check Kill Switch status first
          if (this.currentSettings.killSwitch === false) {
            sendResponse({ success: true, online: false });
            return;
          }

          // Check if AI server is reachable
          // Assuming Django runs on localhost:8000
          fetch('http://127.0.0.1:8000/', { method: 'HEAD', mode: 'no-cors', cache: 'no-cache' })
            .then(() => {
              sendResponse({ success: true, online: true });
            })
            .catch(() => {
              // Try one more time with GET just in case HEAD is blocked
              fetch('http://127.0.0.1:8000/', { method: 'GET', mode: 'no-cors', cache: 'no-cache' })
                .then(() => sendResponse({ success: true, online: true }))
                .catch(() => sendResponse({ success: true, online: false }));
            });
          // Return true to indicate async response
          return true;

        case "allow_temporary_bypass":
          // Whitelist for this session
          if (this.phishingDetector) {
            this.phishingDetector.addToWhitelist(request.url);
          }
          sendResponse({ success: true });
          break;

        case "get_current_tab_risk":
          // For Popup Debug Panel
          chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            if (tabs[0]) {
              const data = await chrome.storage.local.get(`debug_risk_${tabs[0].id}`);
              sendResponse({ success: true, data: data[`debug_risk_${tabs[0].id}`] });
            } else {
              sendResponse({ success: false });
            }
          });
          return true; // async

        default:
          sendResponse({ success: false, error: "unknown action" });
      }
    } catch (error) {
      console.error('Message handler error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async logActivity(type, message) {
    const unlock = await this.logMutex.lock();
    try {
      const result = await chrome.storage.local.get(['activityLog']);
      const logs = result.activityLog || [];

      const logEntry = {
        timestamp: Date.now(),
        type,
        message
      };

      logs.unshift(logEntry);

      // Keep last 50 entries to prevent storage bloat
      if (logs.length > 50) logs.pop();

      this.currentSettings.activityLog = logs;
      await chrome.storage.local.set({ activityLog: logs });
    } catch (error) {
      console.error('Error logging activity:', error);
    } finally {
      unlock();
    }
  }

  handleSettingsChange(changes) {
    try {
      for (const key in changes) {
        this.currentSettings[key] = changes[key].newValue;
        if (key === 'blockedSites' || key === 'blockedSitesEnabled') {
          // this.updateBlockedUrls(); // DNR handles this in SiteBlocker class now
        }
      }
    } catch (error) {
      console.error('Error handling settings change:', error);
    }
  }
}

// Initialize the extension
new BulwarkEngine();
