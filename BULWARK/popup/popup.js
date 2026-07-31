// popup/popup.js – UPDATED WITH STATS
document.addEventListener("DOMContentLoaded", () => {
  console.log("Bulwark Popup Loaded – initializing...");

  // 1. Initialize Toggles
  initToggles();

  // 2. Load Stats
  loadStats();

  // 3. Navigation Buttons
  document.getElementById("openDashboard").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("dashboard/dashboard.html") });
  });

  document.getElementById("openSettings").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("settings/settings.html") });
  });

  // 3a. Clear Data Button
  const clearBtn = document.getElementById("clearData");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      // Send reset messages to background
      chrome.runtime.sendMessage({ action: "diamondwall_resetStats" });
      chrome.runtime.sendMessage({ action: "reset_privacy_stats" }); // Assuming this exists or will be added

      // Visual feedback
      clearBtn.textContent = "Done!";
      setTimeout(() => {
        clearBtn.textContent = "Clear";
        loadStats(); // Reload to show 0
      }, 1000);
    });
  }

  // 4. Kill Switch
  initKillSwitch();

  // Refresh stats every 5 seconds while popup is open
  setInterval(loadStats, 5000);
});

function initToggles() {
  const toggleAds = document.getElementById('toggleAds');
  const toggleSites = document.getElementById('toggleSites');

  // Load initial states
  chrome.storage.local.get(['adBlockerEnabled', 'siteBlockerEnabled'], (data) => {
    if (toggleAds) toggleAds.checked = data.adBlockerEnabled !== false;
    if (toggleSites) toggleSites.checked = data.siteBlockerEnabled !== false;
  });

  // Listeners
  if (toggleAds) {
    toggleAds.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      chrome.storage.local.set({ adBlockerEnabled: enabled });
      chrome.runtime.sendMessage({ action: "adblocker_toggle", enabled: enabled });
    });
  }

  if (toggleSites) {
    toggleSites.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      chrome.storage.local.set({ siteBlockerEnabled: enabled });
      chrome.runtime.sendMessage({ action: "blocker_toggle", enabled: enabled });
    });
  }
}

function loadStats() {
  // 1. Protection Stats (Phishing/Malware) - MATCHES DASHBOARD LOGIC
  chrome.runtime.sendMessage({ action: "get_activity_log" }, (response) => {
    if (response && response.success && response.data) {
      // Calculate count from the actual log, exactly like dashboard.js
      const blocks = response.data.filter(a => (a.type === 'phishing' || a.type === 'block') && !a.message.includes('Kill Switch'));
      updateStat("totalBlocked", blocks.length);
    } else {
      updateStat("totalBlocked", "0");
    }
  });

  // 2. Site Blocker Stats
  chrome.runtime.sendMessage({ action: "blocker_getBlockedSites" }, (response) => {
    if (response && response.success && Array.isArray(response.data)) {
      updateStat("blockedCount", response.data.length);
    }
  });

  // 3. Sites Scanned (Total Analyzed Today)
  chrome.runtime.sendMessage({ action: "get_privacy_stats" }, (response) => {
    if (response && response.success && response.data) {
      updateStat("scannedCount", response.data.dailyAnalyzed || 0);
    } else {
      updateStat("scannedCount", "0");
    }
  });
}

function updateStat(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function initKillSwitch() {
  const killSwitch = document.getElementById("killSwitch");
  if (!killSwitch) return;

  killSwitch.addEventListener("click", () => {
    const wasOn = killSwitch.classList.contains("on");
    const newState = !wasOn;
    updateKillSwitchUI(newState);
    chrome.storage.local.set({ killSwitch: newState });
    chrome.runtime.sendMessage({ action: "killSwitchToggled", enabled: newState });
  });

  chrome.storage.local.get(["killSwitch"], (data) => {
    updateKillSwitchUI(data.killSwitch !== false);
  });
}

function updateKillSwitchUI(isEnabled) {
  const killSwitch = document.getElementById("killSwitch");
  if (!killSwitch) return;
  if (isEnabled) {
    killSwitch.classList.add("on");
    killSwitch.classList.remove("off");
    killSwitch.textContent = "ON";
  } else {
    killSwitch.classList.remove("on");
    killSwitch.classList.add("off");
    killSwitch.textContent = "OFF";
  }
}


// 5. Debug Info
function loadDebugInfo() {
  chrome.runtime.sendMessage({ action: "get_current_tab_risk" }, (response) => {
    const panel = document.getElementById("debugPanel");
    if (response && response.success && response.data) {
      panel.style.display = "block";
      document.getElementById("debugUrl").textContent = response.data.url;
      document.getElementById("debugScore").textContent = response.data.score + "%";

      const mods = (response.data.adjustments && response.data.adjustments.length > 0)
        ? response.data.adjustments.join(", ")
        : "None";
      document.getElementById("debugMods").textContent = mods;
    } else {
      // Hide if no data (e.g. new tab or internal page)
      panel.style.display = "none";
    }
  });
}

// Add to init
loadDebugInfo();
// Refresh every 2s
setInterval(loadDebugInfo, 2000);
