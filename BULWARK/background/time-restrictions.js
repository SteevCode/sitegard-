// time-restrictions.js - Dedicated Time Restrictions Module
export class TimeRestrictions {
  // Add this method to the TimeRestrictions class
async updateGlobalLimit(limit, message) {
  try {
    console.log('🔄 Updating global limit:', { limit, message });
    
    // Convert empty string to null
    const processedLimit = limit === '' || limit === null ? null : parseInt(limit);
    
    this.currentSettings.globalDailyLimit = processedLimit;
    
    if (message && message.trim()) {
      this.currentSettings.warningMessage = message.trim();
    }
    
    // Enable time restrictions only if a limit is set
    this.currentSettings.timeRestrictionsEnabled = processedLimit !== null && processedLimit > 0;
    
    console.log('✅ Global limit updated:', {
      limit: this.currentSettings.globalDailyLimit,
      enabled: this.currentSettings.timeRestrictionsEnabled,
      message: this.currentSettings.warningMessage
    });
    
    // Save to storage immediately
    await this.saveSettings();
    return { success: true };
    
  } catch (error) {
    console.error('❌ Error updating global limit:', error);
    return { success: false, error: error.message };
  }
}

// Also update the saveSettings method to ensure it saves everything:
async saveSettings() {
  try {
    const settingsToSave = {
      timeRestrictionsEnabled: this.currentSettings.timeRestrictionsEnabled,
      globalDailyLimit: this.currentSettings.globalDailyLimit,
      globalUsed: this.currentSettings.globalUsed,
      warningMessage: this.currentSettings.warningMessage,
      siteLimits: this.currentSettings.siteLimits,
      lastResetDate: this.currentSettings.lastResetDate,
      trackingSessions: this.currentSettings.trackingSessions || {}
    };
    
    await chrome.storage.local.set(settingsToSave);
    console.log('Time settings saved:', settingsToSave);
    return { success: true };
  } catch (error) {
    console.error('Error saving time settings:', error);
    throw error;
  }
}
  constructor() {
    this.currentSettings = {};
    this.timeTrackers = new Map();
    this.isUpdating = false;
    this.updateInterval = null;
    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      this.setupEventListeners();
      this.startTimeTracking();
      this.startUpdateInterval();
      console.log('Time Restrictions module ready');
    } catch (error) {
      console.error('Time Restrictions init error:', error);
    }
  }

  async loadSettings() {
  try {
    const defaults = {
      timeRestrictionsEnabled: false,
      globalDailyLimit: null,
      globalUsed: 0,
      warningMessage: "Your daily browsing time is over! Take a break.",
      siteLimits: [],
      lastResetDate: new Date().toDateString(),
      trackingSessions: {}
    };
    
    // Load with proper defaults
    const data = await chrome.storage.local.get(defaults);
    
    // Ensure all properties exist
    this.currentSettings = {
      ...defaults,
      ...data,
      // Ensure nested objects are properly merged
      siteLimits: data.siteLimits || defaults.siteLimits,
      trackingSessions: data.trackingSessions || defaults.trackingSessions
    };
    
    console.log('✅ Loaded time settings:', {
      globalLimit: this.currentSettings.globalDailyLimit,
      enabled: this.currentSettings.timeRestrictionsEnabled,
      siteLimitsCount: this.currentSettings.siteLimits.length
    });
    
    // Restore tracking sessions
    if (this.currentSettings.trackingSessions) {
      Object.entries(this.currentSettings.trackingSessions).forEach(([tabId, session]) => {
        this.timeTrackers.set(parseInt(tabId), session);
      });
    }
    
    await this.resetDailyCountersIfNeeded();
    
  } catch (error) {
    console.error('❌ Error loading time settings:', error);
    this.currentSettings = defaults;
  }
}
  async resetDailyCountersIfNeeded() {
    try {
      const today = new Date().toDateString();
      if (this.currentSettings.lastResetDate !== today) {
        console.log('Resetting daily counters for new day');
        
        this.currentSettings.globalUsed = 0;
        this.currentSettings.siteLimits = this.currentSettings.siteLimits.map(site => ({
          ...site,
          used: 0
        }));
        this.currentSettings.lastResetDate = today;
        
        await this.saveSettings();
      }
    } catch (error) {
      console.error('Error resetting daily counters:', error);
    }
  }

  setupEventListeners() {
    try {
      chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace === 'local') {
          this.handleSettingsChange(changes);
        }
      });
      
      chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
        if (info.status === 'complete' && tab.url && this.isTrackableUrl(tab.url)) {
          this.handleTabUpdate(tabId, tab);
        }
      });

      chrome.tabs.onActivated.addListener(activeInfo => {
        chrome.tabs.get(activeInfo.tabId, tab => {
          if (tab.url && this.isTrackableUrl(tab.url)) {
            this.handleTabUpdate(activeInfo.tabId, tab);
          }
        });
      });

      chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
        this.cleanupTab(tabId);
      });

    } catch (error) {
      console.error('Error setting up time restriction listeners:', error);
    }
  }

  isTrackableUrl(url) {
    try {
      return url && 
        !url.startsWith('chrome://') && 
        !url.startsWith('chrome-extension://') &&
        !url.startsWith('about:') &&
        (url.startsWith('http://') || url.startsWith('https://'));
    } catch {
      return false;
    }
  }

  handleTabUpdate(tabId, tab) {
    try {
      if (!tab.url || !this.isTrackableUrl(tab.url)) {
        this.cleanupTab(tabId);
        return;
      }

      const hostname = new URL(tab.url).hostname.replace(/^www\./, '');
      const now = Date.now();
      
      this.timeTrackers.set(tabId, {
        hostname,
        startTime: now,
        lastUpdate: now
      });

      this.persistSessions();

    } catch (error) {
      console.error('Error handling tab update:', error);
    }
  }

  cleanupTab(tabId) {
    try {
      if (this.timeTrackers.has(tabId)) {
        this.timeTrackers.delete(tabId);
        this.persistSessions();
      }
    } catch (error) {
      console.error('Error cleaning up tab:', error);
    }
  }

  async persistSessions() {
    try {
      const sessions = {};
      this.timeTrackers.forEach((session, tabId) => {
        sessions[tabId] = session;
      });
      
      await chrome.storage.local.set({ trackingSessions: sessions });
    } catch (error) {
      console.error('Error persisting sessions:', error);
    }
  }

  startTimeTracking() {
    try {
      chrome.tabs.query({}, tabs => {
        tabs.forEach(tab => {
          if (tab.url && this.isTrackableUrl(tab.url)) {
            this.handleTabUpdate(tab.id, tab);
          }
        });
      });
    } catch (error) {
      console.error('Error starting time tracking:', error);
    }
  }

  startUpdateInterval() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    
    this.updateInterval = setInterval(() => {
      this.updateTimeUsage();
    }, 60000);
  }

  async updateTimeUsage() {
    if (this.isUpdating || !this.currentSettings.timeRestrictionsEnabled) {
      return;
    }

    this.isUpdating = true;
    
    try {
      const now = Date.now();
      let globalTimeAdded = 0;
      const siteTimeUpdates = {};
      
      for (const [tabId, tracker] of this.timeTrackers.entries()) {
        try {
          const tab = await chrome.tabs.get(tabId).catch(() => null);
          if (!tab || !tab.url || !this.isTrackableUrl(tab.url)) {
            this.cleanupTab(tabId);
            continue;
          }

          const timeSpentSeconds = (now - tracker.startTime) / 1000;
          const timeSpentMinutes = Math.floor(timeSpentSeconds / 60);
          
          if (timeSpentMinutes > 0) {
            globalTimeAdded += timeSpentMinutes;
            
            const hostname = tracker.hostname;
            if (!siteTimeUpdates[hostname]) {
              siteTimeUpdates[hostname] = 0;
            }
            siteTimeUpdates[hostname] += timeSpentMinutes;
            
            tracker.startTime = now - ((timeSpentSeconds % 60) * 1000);
            tracker.lastUpdate = now;
          }
        } catch (trackerError) {
          console.error('Error processing tracker for tab', tabId, trackerError);
          this.cleanupTab(tabId);
        }
      }
      
      if (globalTimeAdded > 0) {
        await this.applyTimeUpdates(globalTimeAdded, siteTimeUpdates);
      }
      
      await this.persistSessions();
      
    } catch (error) {
      console.error('Error updating time usage:', error);
    } finally {
      this.isUpdating = false;
    }
  }

  async applyTimeUpdates(globalTime, siteTimes) {
    try {
      let needsSave = false;
      
      if (this.currentSettings.globalDailyLimit) {
        this.currentSettings.globalUsed += globalTime;
        needsSave = true;
      }
      
      this.currentSettings.siteLimits = this.currentSettings.siteLimits.map(site => {
        const siteTime = siteTimes[site.site];
        if (siteTime && site.enabled) {
          const newUsed = Math.min(site.used + siteTime, site.limit);
          if (newUsed !== site.used) {
            needsSave = true;
            return { ...site, used: newUsed };
          }
        }
        return site;
      });
      
      if (needsSave) {
        await this.saveSettings();
        await this.checkLimits();
      }
    } catch (error) {
      console.error('Error applying time updates:', error);
    }
  }

  async checkLimits() {
    try {
      if (this.currentSettings.globalDailyLimit && 
          this.currentSettings.globalUsed >= this.currentSettings.globalDailyLimit) {
        await this.showWarning("global");
        return;
      }
      
      for (const site of this.currentSettings.siteLimits) {
        if (site.enabled && site.used >= site.limit) {
          await this.showWarning("site", site.site);
          break;
        }
      }
    } catch (error) {
      console.error('Error checking limits:', error);
    }
  }

  async showWarning(type, site = null) {
    try {
      let message = this.currentSettings.warningMessage;
      
      if (type === "site") {
        message = `Time limit reached for ${site}. ${message}`;
      }
      
      await chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Bulwark Time Limit',
        message: message,
        priority: 2
      });
      
      if (type === "global") {
        chrome.tabs.query({}, tabs => {
          tabs.forEach(tab => {
            try {
              if (tab.url && this.isTrackableUrl(tab.url)) {
                chrome.tabs.update(tab.id, { 
                  url: chrome.runtime.getURL('blocked.html?reason=time_limit') 
                });
              }
            } catch (tabError) {
              console.error('Error blocking tab:', tabError);
            }
          });
        });
      }
    } catch (error) {
      console.error('Error showing warning:', error);
    }
  }

  async addSiteLimit(site, limit) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      
      if (!normalizedSite) {
        throw new Error("Invalid domain format. Please use format like 'example.com'");
      }
      
      if (!limit || isNaN(limit) || parseInt(limit) <= 0) {
        throw new Error("Please enter a valid time limit (positive number)");
      }
      
      const existingIndex = this.currentSettings.siteLimits.findIndex(
        s => this.normalizeDomain(s.site) === normalizedSite
      );
      
      if (existingIndex !== -1) {
        this.currentSettings.siteLimits[existingIndex] = {
          site: normalizedSite,
          limit: parseInt(limit),
          used: this.currentSettings.siteLimits[existingIndex].used,
          enabled: true
        };
      } else {
        this.currentSettings.siteLimits.push({
          site: normalizedSite,
          limit: parseInt(limit),
          used: 0,
          enabled: true
        });
      }
      
      await this.saveSettings();
      return { success: true };
    } catch (error) {
      console.error('Error adding site limit:', error);
      return { success: false, error: error.message };
    }
  }

  normalizeDomain(domain) {
    try {
      return domain.toLowerCase()
        .trim()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0]
        .split(':')[0];
    } catch {
      return null;
    }
  }

  async removeSiteLimit(site) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      const initialLength = this.currentSettings.siteLimits.length;
      
      this.currentSettings.siteLimits = this.currentSettings.siteLimits.filter(
        s => this.normalizeDomain(s.site) !== normalizedSite
      );
      
      if (this.currentSettings.siteLimits.length === initialLength) {
        throw new Error("Site limit not found");
      }
      
      await this.saveSettings();
      return { success: true };
    } catch (error) {
      console.error('Error removing site limit:', error);
      return { success: false, error: error.message };
    }
  }

  async toggleSiteLimit(site, enabled) {
    try {
      const normalizedSite = this.normalizeDomain(site);
      const siteLimit = this.currentSettings.siteLimits.find(
        s => this.normalizeDomain(s.site) === normalizedSite
      );
      
      if (siteLimit) {
        siteLimit.enabled = enabled;
        await this.saveSettings();
        return { success: true };
      } else {
        throw new Error("Site limit not found");
      }
    } catch (error) {
      console.error('Error toggling site limit:', error);
      return { success: false, error: error.message };
    }
  }

  async updateGlobalLimit(limit, message) {
    try {
      this.currentSettings.globalDailyLimit = limit ? parseInt(limit) : null;
      if (message && message.trim()) {
        this.currentSettings.warningMessage = message.trim();
      }
      this.currentSettings.timeRestrictionsEnabled = !!limit;
      await this.saveSettings();
      return { success: true };
    } catch (error) {
      console.error('Error updating global limit:', error);
      return { success: false, error: error.message };
    }
  }

  async saveSettings() {
    try {
      const settingsToSave = {
        timeRestrictionsEnabled: this.currentSettings.timeRestrictionsEnabled,
        globalDailyLimit: this.currentSettings.globalDailyLimit,
        globalUsed: this.currentSettings.globalUsed,
        warningMessage: this.currentSettings.warningMessage,
        siteLimits: this.currentSettings.siteLimits,
        lastResetDate: this.currentSettings.lastResetDate
      };
      
      await chrome.storage.local.set(settingsToSave);
      return { success: true };
    } catch (error) {
      console.error('Error saving time settings:', error);
      throw error;
    }
  }

  handleSettingsChange(changes) {
    try {
      for (const key in changes) {
        if (key in this.currentSettings) {
          this.currentSettings[key] = changes[key].newValue;
        }
      }
    } catch (error) {
      console.error('Error handling settings change:', error);
    }
  }

  // Public API for other components
  async handleTimeMessage(request, sendResponse) {
    try {
      let result;
      
      switch (request.action) {
        case "time_addSiteLimit":
          result = await this.addSiteLimit(request.site, request.limit);
          break;
        case "time_removeSiteLimit":
          result = await this.removeSiteLimit(request.site);
          break;
        case "time_toggleSiteLimit":
          result = await this.toggleSiteLimit(request.site, request.enabled);
          break;
        case "time_updateGlobalLimit":
          result = await this.updateGlobalLimit(request.limit, request.message);
          break;
        case "time_getStats":
          result = { 
            success: true, 
            data: {
              globalUsed: this.currentSettings.globalUsed,
              globalLimit: this.currentSettings.globalDailyLimit,
              siteLimits: this.currentSettings.siteLimits,
              enabled: this.currentSettings.timeRestrictionsEnabled,
              warningMessage: this.currentSettings.warningMessage
            }
          };
          break;
        default:
          result = { success: false, error: "Unknown time action: " + request.action };
      }
      
      sendResponse(result);
    } catch (error) {
      console.error('Time restriction message error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
}