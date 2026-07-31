// diamond-wall-adblocker.js - Ultimate Manifest V3 Ad Blocker
// STRICT MODE: Only Google and YouTube are safe. Everything else is blocked.

const BASE_RULE_ID_START = 1000;
const MAX_DYNAMIC_RULES = 5000;
const WHITELIST_RULE_BASE_ID = 1;

// -------------------- STRICT SITE EXCLUSIONS --------------------
// ONLY these two domains are safe from blocking.
// Everything else (Amazon, Yahoo, Facebook, GitHub, etc.) is fully blocked.
const SITE_EXCLUSIONS = [
  "google.com",
  "youtube.com"
];

// -------------------- BLOCKING RULES --------------------
const AD_RULES = [
  // Amazon (Now fully blocked on main sites too if unrelated to shopping functionality, but user wants strict blocking)
  { urlFilter: "||amazon-adsystem.com^" },
  { urlFilter: "||aax-us-east.amazon-adsystem.com^" },
  { urlFilter: "||aax-eu.amazon-adsystem.com^" },
  { urlFilter: "||adtago.s3.amazonaws.com^" },
  { urlFilter: "||analyticsengine.s3.amazonaws.com^" },
  { urlFilter: "||advice-ads.s3.amazonaws.com^" },
  { urlFilter: "||advertising.amazon.com^" },
  { urlFilter: "||aps.amazon.com^" },

  // Google Ads
  { urlFilter: "||doubleclick.net^" },
  { urlFilter: "||googleadservices.com^" },
  { urlFilter: "||googlesyndication.com^" },
  { urlFilter: "||2mdn.net^" },
  { urlFilter: "||adservice.google.com^" },
  { urlFilter: "||googleads.g.doubleclick.net^" },
  { urlFilter: "||pagead2.googlesyndication.com^" },
  { urlFilter: "||afs.googlesyndication.com^" },

  // Yahoo Ads
  { urlFilter: "||ads.yahoo.com^" },
  { urlFilter: "||gemini.yahoo.com^" },
  { urlFilter: "||analytics.yahoo.com^" },
  { urlFilter: "||beap.gemini.yahoo.com^" },

  // Video / Social Ads
  { urlFilter: "||youtube.com/pagead^" },
  { urlFilter: "||youtube.com/api/stats/ads^" },

  // General Ad Networks
  { urlFilter: "||criteo.com^" },
  { urlFilter: "||outbrain.com^" },
  { urlFilter: "||taboola.com^" },
  { urlFilter: "||rubiconproject.com^" },
  { urlFilter: "||pubmatic.com^" },
  { urlFilter: "||openx.net^" },
  { urlFilter: "||adnxs.com^" },
  { urlFilter: "||smartadserver.com^" },
  { urlFilter: "||moatads.com^" },

  // Mobile/App Ads
  { urlFilter: "||ads.tiktok.com^" },
  { urlFilter: "||ads-api.tiktok.com^" },
  { urlFilter: "||ads.pinterest.com^" },
  { urlFilter: "||ads.linkedin.com^" },
  { urlFilter: "||samsungads.com^" },
  { urlFilter: "||iadsdk.apple.com^" },
  { urlFilter: "||api-adservices.apple.com^" },
  { urlFilter: "||config.unityads.unity3d.com^" },
  { urlFilter: "||webview.unityads.unity3d.com^" },
  { urlFilter: "||ads30.adcolony.com^" },
  { urlFilter: "||media.net^" },
  { urlFilter: "||static.media.net^" },

  // Ad Scripts
  { urlFilter: "/adsbygoogle.js" },
  { urlFilter: "/ads.js" },
  { urlFilter: "/advertisement.js" }
];

const ANALYTICS_RULES = [
  { urlFilter: "||google-analytics.com^" },
  { urlFilter: "||analytics.google.com^" },
  { urlFilter: "||googletagmanager.com/gtag/js^" },
  { urlFilter: "||googletagmanager.com/gtm.js^" },
  { urlFilter: "||connect.facebook.net^" },
  { urlFilter: "||facebook.net^" },
  { urlFilter: "||hotjar.com^" },
  { urlFilter: "||hotjar.io^" },
  { urlFilter: "||mouseflow.com^" },
  { urlFilter: "||luckyorange.com^" },
  { urlFilter: "||freshmarketer.com^" },
  { urlFilter: "||sentry.io^" },
  { urlFilter: "||browser.sentry-cdn.com^" },
  { urlFilter: "||bugsnag.com^" },
  { urlFilter: "||notify.bugsnag.com^" },
  // d3Host Specifics
  { urlFilter: "||click.googleanalytics.com^" },
  { urlFilter: "||adm.hotjar.com^" },
  { urlFilter: "||identify.hotjar.com^" },
  { urlFilter: "||insights.hotjar.com^" },
  { urlFilter: "||script.hotjar.com^" },
  { urlFilter: "||cdn.mouseflow.com^" },
  { urlFilter: "||o2.mouseflow.com^" },
  { urlFilter: "||gtm.mouseflow.com^" },
  { urlFilter: "||api.mouseflow.com^" },
  { urlFilter: "||claritybt.freshmarketer.com^" },
  { urlFilter: "||fwtracks.freshmarketer.com^" },
  { urlFilter: "||api.luckyorange.com^" },
  { urlFilter: "||stats.wp.com^" }
];

const TRACKING_RULES = [
  { urlFilter: "||fingerprintjs.com^" },
  { urlFilter: "||bluekai.com^" },
  { urlFilter: "||crwdcntrl.net^" },
  { urlFilter: "||rlcdn.com^" },
  { urlFilter: "||demdex.net^" }
];

const SOCIAL_RULES = [
  { urlFilter: "||pixel.facebook.com^" },
  { urlFilter: "||an.facebook.com^" },
  { urlFilter: "||analytics.twitter.com^" },
  { urlFilter: "||ads-api.twitter.com^" },
  { urlFilter: "||static.ads-twitter.com^" },
  { urlFilter: "||ads.linkedin.com^" },
  { urlFilter: "||trk.pinterest.com^" },
  { urlFilter: "||log.pinterest.com^" },
  { urlFilter: "||analytics.pinterest.com^" },
  { urlFilter: "||events.reddit.com^" },
  { urlFilter: "||events.redditmedia.com^" },
  { urlFilter: "||analytics.tiktok.com^" },
  { urlFilter: "||analytics-sg.tiktok.com^" },
  { urlFilter: "||business-api.tiktok.com^" },
  { urlFilter: "||log.byteoversea.com^" }
];

const OEM_RULES = [
  { urlFilter: "||metrics.apple.com^" },
  { urlFilter: "||smetrics.samsung.com^" },
  { urlFilter: "||data.mistat.xiaomi.com^" },
  { urlFilter: "||metrics.data.hicloud.com^" },
  { urlFilter: "||udc.yahoo.com^" },
  { urlFilter: "||udcm.yahoo.com^" },
  { urlFilter: "||analytics.query.yahoo.com^" },
  { urlFilter: "||partnerads.ysm.yahoo.com^" },
  { urlFilter: "||log.fc.yahoo.com^" },
  { urlFilter: "||iot-eu-logser.realme.com^" },
  { urlFilter: "||iot-logser.realme.com^" },
  { urlFilter: "||bdapi-ads.realmemobile.com^" },
  { urlFilter: "||bdapi-in-ads.realmemobile.com^" },
  { urlFilter: "||api.ad.xiaomi.com^" },
  { urlFilter: "||tracking.rus.miui.com^" },
  { urlFilter: "||adsfs.oppomobile.com^" },
  { urlFilter: "||adx.ads.oppomobile.com^" },
  { urlFilter: "||ck.ads.oppomobile.com^" },
  { urlFilter: "||data.ads.oppomobile.com^" },
  { urlFilter: "||logservice.hicloud.com^" },
  { urlFilter: "||click.oneplus.cn^" },
  { urlFilter: "||open.oneplus.net^" },
  { urlFilter: "||nmetrics.samsung.com^" },
  { urlFilter: "||analytics-api.samsunghealthcn.com^" }
];

// -------------------- WHITELIST RULES --------------------
const WHITELIST_RULES = [
  {
    id: WHITELIST_RULE_BASE_ID,
    priority: 1000,
    action: { type: "allow" },
    condition: {
      urlFilter: "||clients1.google.com/complete/search*",
      resourceTypes: ["xmlhttprequest", "script"]
    }
  },
  {
    id: WHITELIST_RULE_BASE_ID + 1,
    priority: 3,
    action: { type: "allow" },
    condition: {
      urlFilter: "||fonts.googleapis.com/*",
      resourceTypes: ["stylesheet", "font"]
    }
  }
];

// -------------------- HELPER FUNCTIONS --------------------

function buildAllowRulesForDomain(baseId, domain) {
  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/^www\./, '').trim();
  return [{
    id: baseId,
    priority: 4,
    action: { type: "allow" },
    condition: {
      urlFilter: `||${cleanDomain}`,
      resourceTypes: ["main_frame", "sub_frame"]
    }
  }];
}

function buildBlockingRule(id, baseRule) {
  return {
    id,
    priority: 1,
    action: { type: "block" },
    condition: {
      urlFilter: baseRule.urlFilter,
      resourceTypes: [
        "script", "image", "media", "xmlhttprequest",
        "ping", "sub_frame", "other", "stylesheet",
        "font", "websocket"
      ]
    }
  };
}

// -------------------- DIAMOND WALL ADBLOCKER CLASS --------------------

export class DiamondWallAdBlocker {
  constructor() {
    this.settings = {
      enabled: true,
      blockAds: true,
      blockAnalytics: true,
      blockTracking: true,
      blockSocialTrackers: true,
      blockOEMTrackers: true,
      userWhitelist: [],
      aggressiveMode: true
    };
    this.stats = {
      adsBlocked: 0,
      trackersBlocked: 0,
      malware: 0
    };
    this.init();
  }

  async init() {
    await this.loadSettings();

    // =========================================================
    // 💥 NUCLEAR OPTION: FORCE RESET WHITELIST
    // This runs ONCE to fix your corrupted storage "Ghost Whitelist"
    // =========================================================
    if (this.settings.userWhitelist && this.settings.userWhitelist.length > 0) {
      console.log("💥 DiamondWall: FORCE RESETTING WHITELIST to fix ad leakage.");
      this.settings.userWhitelist = [];
      await this.saveSettings();
    }
    // =========================================================

    await this.applyAllRules();
  }

  buildAllEnabledRules() {
    const rules = [];
    let currentId = BASE_RULE_ID_START;

    // 1. Exclusions
    const allExclusions = [...SITE_EXCLUSIONS, ...(this.settings.userWhitelist || [])];
    allExclusions.forEach(domain => {
      const domainRules = buildAllowRulesForDomain(currentId, domain);
      rules.push(...domainRules);
      currentId += 2;
    });

    // 2. Critical Whitelist
    WHITELIST_RULES.forEach(rule => rules.push(rule));

    if (!this.settings.enabled) return rules;

    // 3. Blocking Rules
    const addRules = (list) => {
      list.forEach(def => {
        rules.push(buildBlockingRule(currentId++, def));
      });
    };

    if (this.settings.blockAds) addRules(AD_RULES);
    if (this.settings.blockAnalytics) addRules(ANALYTICS_RULES);
    if (this.settings.blockTracking) addRules(TRACKING_RULES);
    if (this.settings.blockSocialTrackers) addRules(SOCIAL_RULES);
    if (this.settings.blockOEMTrackers) addRules(OEM_RULES);

    return rules;
  }

  async applyAllRules() {
    try {
      const existing = await chrome.declarativeNetRequest.getDynamicRules();
      const removeIds = existing.map(r => r.id);
      const newRules = this.buildAllEnabledRules();

      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: removeIds,
        addRules: newRules
      });
      console.log(`[DiamondWall] Successfully updated ${newRules.length} rules.`);
    } catch (error) {
      console.error("[DiamondWall] Rule update failed!", error);
    }
  }

  async loadSettings() {
    try {
      const data = await chrome.storage.local.get(["diamondWallSettings", "diamondWallStats"]);
      if (data.diamondWallSettings) Object.assign(this.settings, data.diamondWallSettings);
      if (data.diamondWallStats) Object.assign(this.stats, data.diamondWallStats);
    } catch (e) {
      console.error("Settings load error:", e);
    }
  }

  async saveStats() {
    await chrome.storage.local.set({ diamondWallStats: this.stats });
  }

  incrementStat(type) {
    if (this.stats[type] !== undefined) {
      this.stats[type]++;
    } else {
      this.stats[type] = 1;
    }
    this.saveStats();
  }

  resetStats() {
    this.stats = {
      adsBlocked: 0,
      trackersBlocked: 0,
      malware: 0
    };
    this.saveStats();
  }

  getStats() {
    return {
      adsBlocked: this.stats.adsBlocked,
      categories: this.stats
    };
  }

  async saveSettings() {
    await chrome.storage.local.set({ diamondWallSettings: this.settings });
  }

  // Handle DNR Rule Matches (for logging ads/trackers)
  handleRuleMatched(info) {
    if (!info || !info.rule) return;
    const ruleId = info.rule.ruleId;

    // Identify type based on ID ranges or simple heuristics
    // We used simple IDs. Let's assume standard rules matches (IDs 1000-6000) are ads/trackers
    if (ruleId >= 1000 && ruleId < 10000) {
      this.incrementStat('adsBlocked');
    }
  }

  handleMessage(request, sender, sendResponse) {
    if (request.action === "get_adblocker_stats") {
      sendResponse({ success: true, data: this.getStats() });
      return true;
    }
    if (request.action === "diamondwall_getStats") {
      sendResponse({ success: true, stats: this.getStats() });
      return true;
    }
    return false;
  }
}