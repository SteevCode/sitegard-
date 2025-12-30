// background.js - Main Bulwark Extension Background Script
import { AdBlockerTracker } from './adblocker-tracker.js';
import { TimeRestrictions } from './time-restrictions.js';
import { PrivacyAnalyzer } from './privacy-analyzer.js';

// -------------------- SiteBlocker CLASS --------------------
class SiteBlocker {
  constructor() {
    this.blockedSites = new Set();
    this.enabled = true;
    this.init();
  }

  async init() {
    await this.loadBlockedSites();
  }

  async loadBlockedSites() {
    try {
      const data = await chrome.storage.local.get(['blockedSites', 'siteBlockerEnabled']);
      this.blockedSites = new Set(data.blockedSites || []);
      this.enabled = data.siteBlockerEnabled !== false; // Default to true
    } catch (error) {
      console.error('Error loading blocked sites:', error);
    }
  }

  async addSite(site) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      if (!normalizedSite) throw new Error("Invalid domain");

      if (this.blockedSites.has(normalizedSite)) {
        throw new Error("Site already blocked");
      }

      this.blockedSites.add(normalizedSite);
      await this.saveBlockedSites();
      return { success: true, site: normalizedSite };
    } catch (error) {
      console.error('Error adding blocked site:', error);
      throw error;
    }
  }

  async removeSite(site) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      this.blockedSites.delete(normalizedSite);
      await this.saveBlockedSites();
      return { success: true };
    } catch (error) {
      console.error('Error removing blocked site:', error);
      throw error;
    }
  }

  async toggleEnabled(enabled) {
    this.enabled = enabled;
    await chrome.storage.local.set({ siteBlockerEnabled: enabled });
    return { success: true };
  }

  async saveBlockedSites() {
    const sitesArray = Array.from(this.blockedSites);
    await chrome.storage.local.set({ blockedSites: sitesArray });
  }

  normalizeDomain(domain) {
    try {
      // Remove protocol, www, paths, and ports
      let normalized = domain.toLowerCase().trim();
      normalized = normalized.replace(/^https?:\/\//, '');
      normalized = normalized.replace(/^www\./, '');
      normalized = normalized.split('/')[0]; // Remove paths
      normalized = normalized.split(':')[0]; // Remove ports

      // Validate it's a proper domain
      if (!normalized.includes('.') || normalized.length < 3) {
        return null;
      }

      return normalized;
    } catch (error) {
      return null;
    }
  }

  isBlocked(url) {
    if (!this.enabled) return false;

    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.toLowerCase().replace(/^www\./, '');

      // Check exact match
      if (this.blockedSites.has(hostname)) {
        return true;
      }

      // Check subdomains
      for (const blockedSite of this.blockedSites) {
        if (hostname === blockedSite || hostname.endsWith('.' + blockedSite)) {
          return true;
        }
      }

      return false;
    } catch (error) {
      return false;
    }
  }

  getStats() {
    return {
      blockedCount: this.blockedSites.size,
      enabled: this.enabled,
      blockedSites: Array.from(this.blockedSites)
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

      case "blocker_toggle":
        this.toggleEnabled(request.enabled).then(sendResponse).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true;

      case "blocker_getStats":
        sendResponse({ success: true, data: this.getStats() });
        return true;

      case "blocker_getBlockedSites":
        sendResponse({
          success: true,
          data: Array.from(this.blockedSites)
        });
        return true;
    }
    return false;
  }
}

// -------------------- BulwarkEngine CLASS --------------------
class BulwarkEngine {
  constructor() {
    this.currentSettings = {};
    this.blockedUrls = new Set();

    // Core modules
    this.adBlockerTracker = new AdBlockerTracker();  // ← ONE instance only
    this.timeRestrictions = new TimeRestrictions();
    this.privacyAnalyzer = new PrivacyAnalyzer();
    this.siteBlocker = new SiteBlocker();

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
      stats: { adsBlocked: 0, privacyScans: 0, sitesBlocked: 0 }
    };

    try {
      const data = await chrome.storage.local.get(defaults);
      this.currentSettings = data;
      this.updateBlockedUrls();
    } catch (error) {
      console.error('Error loading settings:', error);
      this.currentSettings = defaults;
    }
  }

  updateBlockedUrls() {
    try {
      this.blockedUrls.clear();
      if (this.currentSettings.blockedSitesEnabled) {
        (this.currentSettings.blockedSites || []).forEach(s =>
          this.blockedUrls.add(s.toLowerCase())
        );
      }
    } catch (error) {
      console.error('Error updating blocked URLs:', error);
    }
  }

  setupEventListeners() {
    try {
      // React to storage changes
      chrome.storage.onChanged.addListener(changes =>
        this.handleSettingsChange(changes)
      );

      // Navigation blocking with SiteBlocker
      chrome.webNavigation.onBeforeNavigate.addListener(details => {
        if (details.frameId === 0) {
          this.checkAndBlockUrl(details.url, details.tabId);
        }
      });

      // Unified message listener
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (!request || !request.action) {
          sendResponse({ success: false, error: "no action" });
          return true;
        }

        // time_* → TimeRestrictions
        if (request.action.startsWith("time_")) {
          this.timeRestrictions.handleTimeMessage(request, sendResponse);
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

        // adblocker_* → AdBlockerTracker (for future UI controls)
        if (request.action.startsWith("adblocker_")) {
          if (typeof this.adBlockerTracker.handleMessage === "function") {
            return this.adBlockerTracker.handleMessage(request, sendResponse);
          }
        }

        // General actions, including get_adblocker_stats
        this.handleGeneralMessage(request, sender, sendResponse);
        return true;
      });

    } catch (error) {
      console.error('Error setting up event listeners:', error);
    }
  }

  checkAndBlockUrl(url, tabId) {
    try {
      if (!this.currentSettings.killSwitch) return;

      // Check SiteBlocker first
      if (this.siteBlocker.isBlocked(url)) {
        chrome.tabs.update(tabId, {
          url: chrome.runtime.getURL(
            'blocked/blocked.html?reason=site_blocker&url=' +
            encodeURIComponent(url)
          )
        });
        return;
      }

      // Existing blocked URLs check
      const hostname = new URL(url).hostname.toLowerCase();
      if (this.blockedUrls.has(hostname)) {
        chrome.tabs.update(tabId, {
          url: chrome.runtime.getURL(
            'blocked/blocked.html?reason=site_blocker&url=' +
            encodeURIComponent(url)
          )
        });
      }
    } catch (error) {
      console.error('Error checking and blocking URL:', error);
    }
  }

  async handleGeneralMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case "killSwitchToggled":
          await chrome.storage.local.set({ killSwitch: request.enabled });
          sendResponse({ success: true });
          break;

        case "getStats":
          sendResponse({ success: true, data: this.currentSettings.stats });
          break;

        case "addBlockedSite":
          await this.addBlockedSite(request.site);
          sendResponse({ success: true });
          break;

        case "removeBlockedSite":
          await this.removeBlockedSite(request.site);
          sendResponse({ success: true });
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
            sendResponse
          );
          break;

        case "get_privacy_stats":
          this.privacyAnalyzer.getPrivacyStats(sendResponse);
          break;

        default:
          sendResponse({ success: false, error: "unknown action" });
      }
    } catch (error) {
      console.error('Message handler error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async addBlockedSite(site) {
    try {
      const normalizedSite = site
        .toLowerCase()
        .trim()
        .replace(/^https?:\/\//, '')
        .split('/')[0];

      if (!normalizedSite.includes('.')) throw new Error("Invalid domain");

      const list = [...(this.currentSettings.blockedSites || [])];
      if (list.includes(normalizedSite)) throw new Error("Already blocked");

      list.push(normalizedSite);
      await chrome.storage.local.set({ blockedSites: list });
      this.currentSettings.blockedSites = list;
      this.updateBlockedUrls();
    } catch (error) {
      console.error('Error adding blocked site:', error);
      throw error;
    }
  }

  async removeBlockedSite(site) {
    try {
      const list = (this.currentSettings.blockedSites || []).filter(
        s => s !== site
      );
      await chrome.storage.local.set({ blockedSites: list });
      this.currentSettings.blockedSites = list;
      this.updateBlockedUrls();
    } catch (error) {
      console.error('Error removing blocked site:', error);
      throw error;
    }
  }

  async updateStats(key, inc = 1) {
    try {
      const stats = { ...this.currentSettings.stats };
      stats[key] = (stats[key] || 0) + inc;
      await chrome.storage.local.set({ stats });
      this.currentSettings.stats = stats;
    } catch (error) {
      console.error('Error updating stats:', error);
    }
  }

  handleSettingsChange(changes) {
    try {
      for (const key in changes) {
        this.currentSettings[key] = changes[key].newValue;
        if (key === 'blockedSites' || key === 'blockedSitesEnabled') {
          this.updateBlockedUrls();
        }
      }
    } catch (error) {
      console.error('Error handling settings change:', error);
    }
  }
}

// Initialize the extension
new BulwarkEngine();
