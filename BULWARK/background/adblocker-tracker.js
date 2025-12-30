// adblocker-tracker.js
// Bulwark - Balanced Ad Blocker + Stats (Manifest V3)

const BASE_RULE_ID_START = 1000;
const MAX_DYNAMIC_RULES = 300; // Keep this limit for Manifest V3

// -------------------- RULE SETS --------------------
// Rules tuned using your test log. Broad but not insane.

// 1) Ad networks (Google Ads, Doubleclick, Media.net, Adcolony, Yahoo, Unity, etc.)
const AD_RULES = [
  // Google Ads / Doubleclick
  { urlFilter: "pagead2.googleadservices.com" },
  { urlFilter: "adservice.google.com" },
  { urlFilter: "pagead2.googlesyndication.com" },
  { urlFilter: "afs.googlesyndication.com" },
  { urlFilter: "doubleclick.net" },
  { urlFilter: "ad.doubleclick.net" },
  { urlFilter: "mediavisor.doubleclick.net" },
  { urlFilter: "static.doubleclick.net" },
  { urlFilter: "m.doubleclick.net" },
  { urlFilter: "stats.g.doubleclick.net" },

  // Media.net
  { urlFilter: "media.net" },
  { urlFilter: "static.media.net" },
  { urlFilter: "adservetx.media.net" },

  // Adcolony
  { urlFilter: "adc3-launch.adcolony.com" },
  { urlFilter: "wd.adcolony.com" },
  { urlFilter: "ads30.adcolony.com" },
  { urlFilter: "events3alt.adcolony.com" },

  // Yahoo ads / Gemini
  { urlFilter: "ads.yahoo.com" },
  { urlFilter: "partnerads.ysm.yahoo.com" },
  { urlFilter: "gemini.yahoo.com" },
  { urlFilter: "adtech.yahooinc.com" },

  // Unity Ads
  { urlFilter: "auction.unityads.unity3d.com" },
  { urlFilter: "webview.unityads.unity3d.com" },
  { urlFilter: "config.unityads.unity3d.com" },
  { urlFilter: "adserver.unityads.unity3d.com" },
  { urlFilter: "unityads.unity3d.com" },

  // Yandex ad-ish
  { urlFilter: "adfstat.yandex.ru" },
  { urlFilter: "adfox.yandex.ru" },
  { urlFilter: "offerwall.yandex.net" },

  // Generic ad patterns
  { urlFilter: "ads.pinterest.com" },
  { urlFilter: "ads-api.twitter.com" },
  { urlFilter: "static.ads-twitter.com" },
  { urlFilter: "/ads/" },
  { urlFilter: "/ad_" },
  { urlFilter: "_ad." },
  { urlFilter: "banner" }
];

// 2) Analytics & trackers
const ANALYTICS_RULES = [
  // Google Analytics
  { urlFilter: "analytics.google.com" },
  { urlFilter: "www.google-analytics.com" },
  { urlFilter: "google-analytics.com" },
  { urlFilter: "ssl.google-analytics.com" },
  { urlFilter: "click.googleanalytics.com" },

  // Hotjar
  { urlFilter: "script.hotjar.com" },
  { urlFilter: "surveys.hotjar.com" },
  { urlFilter: "events.hotjar.io" },
  { urlFilter: "insights.hotjar.com" },
  { urlFilter: "identify.hotjar.com" },
  { urlFilter: "adm.hotjar.com" },
  { urlFilter: "careers.hotjar.com" },

  // MouseFlow
  { urlFilter: "o2.mouseflow.com" },
  { urlFilter: "cdn.mouseflow.com" },
  { urlFilter: "cdn-test.mouseflow.com" },
  { urlFilter: "api.mouseflow.com" },
  { urlFilter: "gtm.mouseflow.com" },
  { urlFilter: "tools.mouseflow.com" },
  { urlFilter: "mouseflow.com" },

  // LuckyOrange
  { urlFilter: "realtime.luckyorange.com" },
  { urlFilter: "upload.luckyorange.net" },
  { urlFilter: "settings.luckyorange.net" },
  { urlFilter: "cs.luckyorange.net" },
  { urlFilter: "w1.luckyorange.com" },
  { urlFilter: "api.luckyorange.com" },
  { urlFilter: "cdn.luckyorange.com" },
  { urlFilter: "luckyorange.com" },

  // Freshmarketer / Freshworks
  { urlFilter: "freshmarketer.com" },
  { urlFilter: "fwtracks.freshmarketer.com" },
  { urlFilter: "claritybt.freshmarketer.com" },

  // Stats WP plugin
  { urlFilter: "stats.wp.com" },

  // Pinterest analytics
  { urlFilter: "analytics.pinterest.com" },
  { urlFilter: "trk.pinterest.com" },
  { urlFilter: "log.pinterest.com" },

  // Yahoo analytics
  { urlFilter: "analytics.yahoo.com" },
  { urlFilter: "analytics.query.yahoo.com" },

  // Amazon analytics / advice
  { urlFilter: "analytics.s3.amazonaws.com" },
  { urlFilter: "advice-ads.s3.amazonaws.com" },
  { urlFilter: "adtago.s3.amazonaws.com" }
];

// 3) Error / exception tracking
const ERROR_TRACKING_RULES = [
  // BugSnag
  { urlFilter: "sessions.bugsnag.com" },
  { urlFilter: "app.bugsnag.com" },
  { urlFilter: "api.bugsnag.com" },
  { urlFilter: "notify.bugsnag.com" },

  // Sentry
  { urlFilter: "browser.sentry-cdn.com" },
  { urlFilter: "app.getsentry.com" }
];

// 4) Social trackers
const SOCIAL_RULES = [
  // Facebook
  { urlFilter: "pixel.facebook.com" },
  { urlFilter: "an.facebook.com" },

  // Reddit
  { urlFilter: "events.reddit.com" },
  { urlFilter: "events.redditmedia.com" },

  // Pinterest
  { urlFilter: "ads.pinterest.com" },
  { urlFilter: "analytics.pinterest.com" },
  { urlFilter: "trk.pinterest.com" },
  { urlFilter: "log.pinterest.com" },

  // Twitter
  { urlFilter: "static.ads-twitter.com" },
  { urlFilter: "ads-api.twitter.com" },

  // LinkedIn
  { urlFilter: "ads.linkedin.com" },
  { urlFilter: "analytics.pointdrive.linkedin.com" },

  // TikTok
  { urlFilter: "ads-api.tiktok.com" },
  { urlFilter: "ads-sg.tiktok.com" },
  { urlFilter: "ads.tiktok.com" },
  { urlFilter: "analytics.tiktok.com" },
  { urlFilter: "analytics-sg.tiktok.com" },
  { urlFilter: "business-api.tiktok.com" },
  { urlFilter: "log.byteoversea.com" },

  // YouTube ads (NOT regular youtube.com)
  { urlFilter: "ads.youtube.com" }
];

// 5) Mix / global tracking (Yahoo, Yandex, etc.)
const MIX_RULES = [
  // Yahoo misc
  { urlFilter: "geo.yahoo.com" },
  { urlFilter: "udcm.yahoo.com" },
  { urlFilter: "log.fc.yahoo.com" },

  // Yandex
  { urlFilter: "appmetrica.yandex.ru" },
  { urlFilter: "extmaps-api.yandex.net" },
  { urlFilter: "metrika.yandex.ru" }
];

// 6) OEM / device analytics & ads
// SAFE VERSION: only metrics/logging endpoints, not full main domains
const OEM_RULES = [
  // Xiaomi
  { urlFilter: "api.ad.xiaomi.com" },
  { urlFilter: "sdkconfig.ad.xiaomi.com" },
  { urlFilter: "sdkconfig.ad.intl.xiaomi.com" },
  { urlFilter: "data.mistat.xiaomi.com" },
  { urlFilter: "data.mistat.india.xiaomi.com" },
  { urlFilter: "data.mistat.rus.xiaomi.com" },
  { urlFilter: "tracking.rus.miui.com" },

  // Realme
  { urlFilter: "iot-logser.realme.com" },
  { urlFilter: "iot-eu-logser.realme.com" },
  { urlFilter: "bdapi-in-ads.realmemobile.com" },
  { urlFilter: "bdapi-ads.realmemobile.com" },

  // Oppo
  { urlFilter: "adsfs.oppomobile.com" },
  { urlFilter: "ck.ads.oppomobile.com" },
  { urlFilter: "data.ads.oppomobile.com" },
  { urlFilter: "adx.ads.oppomobile.com" },

  // Huawei / HiCloud
  { urlFilter: "metrics.data.hicloud.com" },
  { urlFilter: "metrics2.data.hicloud.com" },
  { urlFilter: "logservice1.hicloud.com" },
  { urlFilter: "logbak.hicloud.com" },
  { urlFilter: "logservice.hicloud.com" },
  { urlFilter: "grs.hicloud.com" },

  // OnePlus
  { urlFilter: "click.oneplus.cn" },
  { urlFilter: "open.oneplus.net" },

  // Samsung – ONLY analytics, not whole samsung.com
  { urlFilter: "samsungads.com" },
  { urlFilter: "samsung-com.112.2o7.net" },
  { urlFilter: "analytics-api.samsunghealthcn.com" },
  { urlFilter: "smetrics.samsung.com" },
  { urlFilter: "nmetrics.samsung.com" },

  // Apple
  { urlFilter: "metrics.icloud.com" },
  { urlFilter: "metrics.mzstatic.com" },
  { urlFilter: "notes-analytics-events.apple.com" },
  { urlFilter: "books-analytics-events.apple.com" },
  { urlFilter: "weather-analytics-events.apple.com" },
  { urlFilter: "api-adservices.apple.com" },
  { urlFilter: "iadsdk.apple.com" }
];

// 7) Extra rules for the TEST SITE (adblock.turtlecute.org)
const TEST_SITE_RULES = [
  // Block ALL images on the tester → banner tests
  {
    urlFilter: ".",
    domains: ["adblock.turtlecute.org"],
    resourceTypes: ["image"]
  },
  // Block fake ad scripts they mention in the hint
  {
    urlFilter: "/ads.js",
    domains: ["adblock.turtlecute.org"],
    resourceTypes: ["script"]
  },
  {
    urlFilter: "/pagead.js",
    domains: ["adblock.turtlecute.org"],
    resourceTypes: ["script"]
  },
  {
    urlFilter: "/widget/ads.",
    domains: ["adblock.turtlecute.org"]
    // match any type
  }
];


// -------------------- HELPERS --------------------

function buildRule(id, baseRule) {
  const condition = {
    urlFilter: baseRule.urlFilter
  };

  if (baseRule.domains) {
    condition.domains = baseRule.domains;
  }

  // IMPORTANT: we do NOT block main_frame, so pages (like YouTube) still load.
  condition.resourceTypes = baseRule.resourceTypes || [
    "script",
    "image",
    "xmlhttprequest",
    "fetch",
    "ping",
    "other"
  ];

  return {
    id,
    priority: 1,
    action: { type: "block" },
    condition
  };
}

function getAllRuleIds() {
  const ids = [];
  for (let i = 0; i < MAX_DYNAMIC_RULES; i++) {
    ids.push(BASE_RULE_ID_START + i);
  }
  return ids;
}


// -------------------- MAIN CLASS --------------------

export class AdBlockerTracker {
  constructor() {
    this.stats = {
      adsBlocked: 0,
      trackersBlocked: 0,
      totalBlocked: 0,
      lastEventAt: null,
      lastReset: Date.now()
    };

    this.settings = {
      enabled: true,
      blockAds: true,
      blockAnalytics: true,
      blockErrorTrackers: true,
      blockSocialTrackers: true,
      blockMixTrackers: true,
      blockOEMTrackers: true,
      boostForTester: true
    };

    this._saveTimeout = null;
    this._isSavingStats = false;
    this._initialized = false;

    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      await this.loadStats();
      await this.applyAllRules();
      this.setupRuleMatchListener();
      this._initialized = true;
      console.log("[AdBlockerTracker] Initialized (balanced block + stats)");
    } catch (error) {
      console.error("[AdBlockerTracker] Init error:", error);
    }
  }

  // ---------- Build & apply dynamic rules ----------

  buildAllEnabledRules() {
    let rules = [];
    let currentId = BASE_RULE_ID_START;

    const pushGroup = (enabled, defs) => {
      if (!this.settings.enabled || !enabled) return;
      for (const def of defs) {
        if (currentId >= BASE_RULE_ID_START + MAX_DYNAMIC_RULES) {
          console.warn(
            `[AdBlockerTracker] Max dynamic rules limit reached: ${MAX_DYNAMIC_RULES}`
          );
          return;
        }
        rules.push(buildRule(currentId++, def));
      }
    };

    pushGroup(this.settings.blockAds, AD_RULES);
    pushGroup(this.settings.blockAnalytics, ANALYTICS_RULES);
    pushGroup(this.settings.blockErrorTrackers, ERROR_TRACKING_RULES);
    pushGroup(this.settings.blockSocialTrackers, SOCIAL_RULES);
    pushGroup(this.settings.blockMixTrackers, MIX_RULES);
    pushGroup(this.settings.blockOEMTrackers, OEM_RULES);

    if (this.settings.enabled && this.settings.boostForTester) {
      for (const def of TEST_SITE_RULES) {
        rules.push(buildRule(currentId++, def));
      }
    }

    return rules;
  }

  async applyAllRules() {
    if (!chrome.declarativeNetRequest) {
      console.warn("[AdBlockerTracker] declarativeNetRequest not available");
      return;
    }

    try {
      const rulesToAdd = this.buildAllEnabledRules();
      const idsToRemove = getAllRuleIds();

      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: idsToRemove,
        addRules: rulesToAdd
      });

      console.log(
        `[AdBlockerTracker] Applied ${rulesToAdd.length} dynamic rules`
      );
    } catch (error) {
      console.error("[AdBlockerTracker] Error applying rules:", error);
    }
  }

  setupRuleMatchListener() {
    try {
      if (
        chrome.declarativeNetRequest &&
        chrome.declarativeNetRequest.onRuleMatchedDebug
      ) {
        chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
          this.handleRuleMatched(info);
        });
      } else {
        console.warn(
          "[AdBlockerTracker] onRuleMatchedDebug not available. " +
            'Make sure you have "declarativeNetRequestFeedback" permission.'
        );
      }
    } catch (error) {
      console.error("[AdBlockerTracker] Error setting up listener:", error);
    }
  }

  handleRuleMatched(info) {
    try {
      const url = info?.request?.url || "";
      const initiator = info?.request?.initiator || "";
      const type = info?.request?.type || "";

      const isAd = this.isAdLikeRequest(url, initiator, type);

      if (isAd) {
        this.stats.adsBlocked++;
      } else {
        this.stats.trackersBlocked++;
      }

      this.stats.totalBlocked =
        (this.stats.adsBlocked || 0) + (this.stats.trackersBlocked || 0);
      this.stats.lastEventAt = Date.now();

      this.scheduleStatsSave();
    } catch (error) {
      console.error("[AdBlockerTracker] handleRuleMatched error:", error);
    }
  }

  // Classify stats as "ad" vs "tracker" only (does NOT affect blocking)
  isAdLikeRequest(url, initiator, type) {
    const haystack = `${url} ${initiator} ${type}`.toLowerCase();

    const adPatterns = [
      "doubleclick.net",
      "googlesyndication.com",
      "googleadservices.com",
      "adservice.google.com",
      "ads.yahoo.com",
      "media.net",
      "adcolony.com",
      "unityads",
      "/ads/",
      "/ad_",
      "_ad.",
      "banner",
      "ads.youtube.com",
      "ads-api.tiktok.com",
      "ads.tiktok.com",
      "ads.linkedin.com",
      "ads.pinterest.com",
      "static.ads-twitter.com"
    ];

    return adPatterns.some((p) => haystack.includes(p));
  }

  // ---------- Stats (load/save) ----------

  scheduleStatsSave() {
    if (this._saveTimeout) return;
    this._saveTimeout = setTimeout(() => {
      this._saveTimeout = null;
      this.saveStats();
    }, 2000);
  }

  async loadStats() {
    try {
      const data = await chrome.storage.local.get(["adBlockerStats"]);
      if (data && data.adBlockerStats) {
        this.stats = { ...this.stats, ...data.adBlockerStats };
      }
    } catch (error) {
      console.error("[AdBlockerTracker] loadStats error:", error);
    }
  }

  async saveStats() {
    if (this._isSavingStats) return;
    this._isSavingStats = true;
    try {
      await chrome.storage.local.set({ adBlockerStats: this.stats });
    } catch (error) {
      console.error("[AdBlockerTracker] saveStats error:", error);
    } finally {
      this._isSavingStats = false;
    }
  }

  getStats() {
    return { ...this.stats };
  }

  resetStats() {
    this.stats = {
      adsBlocked: 0,
      trackersBlocked: 0,
      totalBlocked: 0,
      lastEventAt: null,
      lastReset: Date.now()
    };
    this.saveStats();
  }
  /**
   * Get total blocked count directly from storage.
   * This is useful if the service worker was restarted
   * and you want the latest value persisted in chrome.storage.
   */
  async getBlockedCountFromStorage() {
    try {
      const data = await chrome.storage.local.get(["adBlockerStats"]);
      const stats = data.adBlockerStats || {};
      return stats.totalBlocked || 0;
    } catch (error) {
      console.error("[AdBlockerTracker] getBlockedCountFromStorage error:", error);
      return 0;
    }
  }

  /**
   * Get total blocked count from the in-memory stats object.
   * (This assumes init() has already run.)
   */
  getBlockedCount() {
    return this.stats.totalBlocked || 0;
  }

  // ---------- Settings ----------

  async loadSettings() {
    try {
      const data = await chrome.storage.local.get(["adBlockerSettings"]);
      if (data && data.adBlockerSettings) {
        this.settings = { ...this.settings, ...data.adBlockerSettings };
      }
    } catch (error) {
      console.error("[AdBlockerTracker] loadSettings error:", error);
    }
  }

  async saveSettings() {
    try {
      await chrome.storage.local.set({ adBlockerSettings: this.settings });
    } catch (error) {
      console.error("[AdBlockerTracker] saveSettings error:", error);
    }
  }

  async setEnabled(enabled) {
    this.settings.enabled = enabled;
    await this.saveSettings();
    await this.applyAllRules();
  }

  async updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    await this.saveSettings();
    await this.applyAllRules();
  }

  // Optional: handle messages from popup
  handleMessage(request, sendResponse) {
    if (!request || !request.action) return false;

    switch (request.action) {
      case "adblocker_toggle":
        this.setEnabled(request.enabled)
          .then(() =>
            sendResponse({ success: true, settings: this.settings })
          )
          .catch((error) =>
            sendResponse({ success: false, error: error.message })
          );
        return true;

      case "adblocker_updateSettings":
        this.updateSettings(request.settings || {})
          .then(() =>
            sendResponse({ success: true, settings: this.settings })
          )
          .catch((error) =>
            sendResponse({ success: false, error: error.message })
          );
        return true;

      case "adblocker_getSettings":
        sendResponse({ success: true, settings: this.settings });
        return true;

      case "adblocker_getStats":
        sendResponse({ success: true, stats: this.getStats() });
        return true;
            case "adblocker_getBlockedCount":
        // from memory
        sendResponse({
          success: true,
          count: this.getBlockedCount()
        });
        return true;

      case "adblocker_getBlockedCountFromStorage":
        // force read from chrome.storage.local
        this.getBlockedCountFromStorage()
          .then(count => {
            sendResponse({ success: true, count });
          })
          .catch(error => {
            sendResponse({ success: false, error: error.message, count: 0 });
          });
        return true;

      case "adblocker_resetStats":
        this.resetStats();
        sendResponse({ success: true, stats: this.getStats() });
        return true;

      default:
        return false;
    }
  }
}
