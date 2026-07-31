

// Tab switching
// Tab switching - FIXED VERSION
document.addEventListener('DOMContentLoaded', function () {
  console.log('Settings page loaded - initializing tabs');

  // Initialize tabs first
  initializeTabs();



  // Initialize site blocker if block tab is active on load
  if (document.getElementById('block').classList.contains('active')) {
    initializeSiteBlocker();
  }

  // Load privacy data if privacy tab is active
  if (document.getElementById('privacy').classList.contains('active')) {
    setTimeout(loadPrivacyAnalysisData, 100);
  }

  // Load CORE stats if core tab is active
  if (document.getElementById('core').classList.contains('active')) {
    updateCoreStats();
  }

  // Initialize Data Management
  initializeDataManagement();

  // Initialize Toggles
  initializeGlobalToggles();
});

// Separate function for tab initialization
function initializeTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');

  console.log('Found tab buttons:', tabButtons.length);

  tabButtons.forEach(button => {
    button.addEventListener('click', function () {
      console.log('Tab clicked:', this.dataset.tab);

      // Remove active class from all tabs and contents
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
      });
      document.querySelectorAll('.content').forEach(content => {
        content.classList.remove('active');
      });

      // Add active class to clicked tab and corresponding content
      this.classList.add('active');
      const tabId = this.dataset.tab;
      const content = document.getElementById(tabId);

      if (content) {
        content.classList.add('active');
        console.log('Activated tab:', tabId);

        // Load data for the activated tab
        loadTabData(tabId);
      } else {
        console.error('Content not found for tab:', tabId);
      }
    });
  });
}

// Function to load data when tabs are switched
function loadTabData(tabId) {
  console.log('Loading data for tab:', tabId);

  switch (tabId) {

    case 'block':
      initializeSiteBlocker();
      break;
    case 'privacy':
      setTimeout(loadPrivacyAnalysisData, 100);
      break;
    case 'core':
      updateCoreStats();
      break;
    default:
      console.log('No specific data to load for tab:', tabId);
  }
}

// Toggle buttons in lists (for non-time restriction toggles)
document.addEventListener('click', e => {
  if (e.target.classList.contains('toggle-btn') && !e.target.closest('#siteLimitsList')) {
    e.target.classList.toggle('fa-toggle-on');
    e.target.classList.toggle('fa-toggle-off');
    e.target.classList.toggle('active');
  }
});

// ==================== CORE PROTECTION & STATS ====================

function initializeGlobalToggles() {
  const coreToggle = document.getElementById('coreProtectionToggle');
  const privacyToggle = document.getElementById('privacyMasterToggle');

  // Core Protection (AdBlocker) Toggle
  if (coreToggle) {
    // 1. Get initial state
    chrome.runtime.sendMessage({ action: "adblocker_getSettings" }, response => {
      if (response?.success) {
        coreToggle.checked = response.settings.enabled;
      }
    });

    // 2. Add listener
    coreToggle.addEventListener('change', (e) => {
      chrome.runtime.sendMessage({
        action: "adblocker_toggle",
        enabled: e.target.checked
      });
      // Also toggle visual state of cards maybe? Not strictly needed.
    });
  }

  // Privacy Analysis Toggle
  if (privacyToggle) {
    // 1. Get initial state
    chrome.runtime.sendMessage({ action: "privacy_getStats" }, response => {
      if (response?.success) {
        privacyToggle.checked = response.data.enabled !== false;
      }
    });

    // 2. Add listener
    privacyToggle.addEventListener('change', (e) => {
      chrome.runtime.sendMessage({
        action: "privacy_toggle",
        enabled: e.target.checked
      });
    });
  }
}

// Unified Stats Updater
async function updateCoreStats() {
  console.log("Updating Core Stats...");

  // 1. Phishing / Threats Blocked (Use Activity Log for accuracy)
  try {
    const logResponse = await chrome.runtime.sendMessage({ action: "get_activity_log" });
    if (logResponse && logResponse.success && logResponse.data) {
      const blocks = logResponse.data.filter(a => (a.type === 'phishing' || a.type === 'block') && !a.message.includes('Kill Switch'));
      document.getElementById('phishingBlocked').textContent = blocks.length;
    }
  } catch (e) {
    console.error("Activity log stats error:", e);
  }

  // 2. Ad Stats (Just for Ads count)
  try {
    const adStats = await chrome.runtime.sendMessage({ action: "adblocker_getStats" });
    if (adStats?.success) {
      // Keep ads count from adblocker stats
      // Note: We are no longer using trackersBlocked for phishing count
      const adsCountEl = document.getElementById('adsBlockedCount');
      if (adsCountEl) adsCountEl.textContent = adStats.stats.adsBlocked || 0;
    }
  } catch (e) {
    console.error("Ad stats error:", e);
  }

  // 3. Blocked Sites Count (Manual Blocker)
  try {
    const blockStats = await chrome.runtime.sendMessage({ action: "blocker_getStats" });
    if (blockStats?.success) {
      document.getElementById('blockedSitesCount').textContent = blockStats.data.blockedCount || 0;
    }
  } catch (e) {
    console.error("Blocker stats error:", e);
  }

  // 4. Privacy Scans Count
  try {
    const privacyStats = await chrome.runtime.sendMessage({ action: "privacy_getStats" });
    if (privacyStats?.success) {
      document.getElementById('privacyScansCount').textContent = privacyStats.data.totalScans || 0;
    }
  } catch (e) {
    console.error("Privacy stats error:", e);
  }
}

// Call on load + refresh every 5 seconds
updateCoreStats();
setInterval(updateCoreStats, 5000);





function showError(elementId, message) {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = message;
    element.style.display = 'block';
    element.style.color = '#ef4444';
    console.error('Error:', message);
  }
}

function showSuccess(message) {
  const statusElement = document.getElementById('saveStatus');
  if (statusElement) {
    statusElement.textContent = message;
    statusElement.style.color = '#10b981';
    statusElement.style.display = 'block';
    console.log('Success:', message);

    setTimeout(() => {
      statusElement.style.display = 'none';
    }, 3000);
  }
}

function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


// ==================== PRIVACY ANALYSIS FUNCTIONALITY ====================
function loadPrivacyAnalysisData() {
  chrome.runtime.sendMessage({ action: "get_privacy_stats" }, response => {
    if (response && response.success) {
      updatePrivacyAnalysisUI(response.data);
    } else {
      console.error('Failed to load privacy analysis data');
    }
  });
}

function updatePrivacyAnalysisUI(data) {
  // Update overall score - User requested removal, so we will set it to a generic title or empty
  const overallElement = document.getElementById('overallPrivacyScore');
  if (overallElement) {
    overallElement.textContent = "Select a site to view details";
    overallElement.style.fontSize = "1.2rem";
    overallElement.style.color = "var(--muted)";
  }

  // Update daily analyzed count
  document.getElementById('dailyAnalyzedCount').textContent = data.dailyAnalyzed || 0;

  // Update graphs with average data from stored sites
  updatePrivacyGraphs(data.storedSites);

  // Update analyzed sites list
  updateAnalyzedSitesList(data.storedSites);
}

function updatePrivacyGraphs(storedSites) {
  if (!storedSites || storedSites.length === 0) {
    // Show default/empty state
    document.getElementById('dataCollectionBar').style.width = '0%';
    document.getElementById('dataUsageBar').style.width = '0%';
    document.getElementById('dataSharingBar').style.width = '0%';

    document.getElementById('dataCollectionText').textContent = 'Data Collection: No data';
    document.getElementById('dataUsageText').textContent = 'Data Usage: No data';
    document.getElementById('dataSharingText').textContent = 'Data Sharing: No data';
    return;
  }

  // Calculate averages
  let totalCollection = 0;
  let totalUsage = 0;
  let totalSharing = 0;

  storedSites.forEach(site => {
    // Map legacy or new structure correctly
    const read = (site.analysis && site.analysis.read) ? site.analysis.read.score : (site.read ? site.read.score : 0);
    const store = (site.analysis && site.analysis.store) ? site.analysis.store.score : (site.store ? site.store.score : 0);
    const share = (site.analysis && site.analysis.share) ? site.analysis.share.score : (site.share ? site.share.score : 0);

    totalCollection += read;
    totalUsage += store;
    totalSharing += share;
  });

  const avgCollection = Math.round(totalCollection / storedSites.length);
  const avgUsage = Math.round(totalUsage / storedSites.length);
  const avgSharing = Math.round(totalSharing / storedSites.length);

  // Update bars
  document.getElementById('dataCollectionBar').style.width = avgCollection + '%';
  document.getElementById('dataUsageBar').style.width = avgUsage + '%';
  document.getElementById('dataSharingBar').style.width = avgSharing + '%';

  // Update texts
  document.getElementById('dataCollectionText').textContent =
    `Data Collection: ${avgCollection}% - ${getRiskLevel(avgCollection)}`;
  document.getElementById('dataUsageText').textContent =
    `Data Usage: ${avgUsage}% - ${getRiskLevel(avgUsage)}`;
  document.getElementById('dataSharingText').textContent =
    `Data Sharing: ${avgSharing}% - ${getRiskLevel(avgSharing)}`;
}

function getRiskLevel(score) {
  if (score >= 70) return 'High Risk';
  if (score >= 40) return 'Medium Risk';
  return 'Low Risk';
}

function updateAnalyzedSitesList(storedSites) {
  const container = document.getElementById('analyzedSitesList');
  container.innerHTML = '';

  if (!storedSites || storedSites.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px">No sites analyzed yet</div>';
    return;
  }

  storedSites.forEach(site => {
    const siteBtn = document.createElement('div');
    siteBtn.className = 'site-btn';
    siteBtn.innerHTML = `
      <div style="font-weight:600">${site.domain}</div>
      <div style="font-size:0.9rem;color:${getScoreColor(site.overallScore)}">
        ${site.overallScore}% Privacy
      </div>
    `;
    siteBtn.onclick = () => showSitePrivacyDetails(site);
    container.appendChild(siteBtn);
  });
}

function getScoreColor(score) {
  if (score >= 80) return 'var(--green)';
  if (score >= 60) return '#f59e0b';
  return 'var(--red)';
}

function showSitePrivacyDetails(site) {
  // Update overall header using the repurposed element
  const overallElement = document.getElementById('overallPrivacyScore');
  if (overallElement) {
    overallElement.textContent = `Results for: ${site.domain}`;
    overallElement.style.color = "var(--text)";
  }

  // Update graphs with specific site data using correct paths
  // Fallback chain: site.analysis.read -> site.read -> 0
  const readScore = (site.analysis && site.analysis.read && site.analysis.read.score)
    || (site.read && site.read.score)
    || 0;

  const shareScore = (site.analysis && site.analysis.share && site.analysis.share.score)
    || (site.share && site.share.score)
    || 0;

  const storeScore = (site.analysis && site.analysis.store && site.analysis.store.score)
    || (site.store && site.store.score)
    || 0;

  document.getElementById('dataCollectionBar').style.width = readScore + '%';
  document.getElementById('dataUsageBar').style.width = storeScore + '%'; // usage = store
  document.getElementById('dataSharingBar').style.width = shareScore + '%';

  document.getElementById('dataCollectionText').textContent = `Data Collection: ${readScore}%`;
  document.getElementById('dataUsageText').textContent = `Data Usage: ${storeScore}%`;
  document.getElementById('dataSharingText').textContent = `Data Sharing: ${shareScore}%`;
}

// ==================== SITE BLOCKER FUNCTIONALITY ====================
// ==================== SITE BLOCKER FUNCTIONALITY (UI) ====================
async function loadBlockedSites() {
  try {
    console.log('Loading blocked sites...');
    const response = await chrome.runtime.sendMessage({ action: "blocker_getBlockedSites" });

    if (response && response.success) {
      console.log('Blocked sites loaded:', response.data);
      updateBlockedSitesUI(response.data);
    } else {
      console.error('Failed to load blocked sites:', response);
      updateBlockedSitesUI([]);
    }
  } catch (error) {
    console.error('Error loading blocked sites:', error);
    updateBlockedSitesUI([]);
  }
}

function updateBlockedSitesUI(blockedSites) {
  const list = document.getElementById('blockedSitesList');
  if (!list) {
    console.error('blockedSitesList element not found!');
    return;
  }

  list.innerHTML = '';

  if (!blockedSites || blockedSites.length === 0) {
    list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px">No sites blocked yet</div>';
    console.log('No blocked sites to display');
    return;
  }

  console.log('Displaying blocked sites:', blockedSites);

  blockedSites.forEach(siteObj => {
    // Handle both new object format and potential legacy string format (just in case)
    const url = typeof siteObj === 'string' ? siteObj : siteObj.url;
    const enabled = typeof siteObj === 'string' ? true : siteObj.enabled;

    const div = document.createElement('div');
    div.className = 'item';
    // Visual indicator: Red border if enabled, Grey/Muted if disabled
    div.style.borderLeftColor = enabled ? 'var(--red)' : '#64748b';
    div.style.opacity = enabled ? '1' : '0.7';

    div.innerHTML = `
      <span style="color: ${enabled ? 'var(--red)' : 'var(--muted)'}; font-weight: 600;">
        ${escapeHtml(url)}
        ${!enabled ? '<span style="font-size:0.8em; color:var(--muted); font-weight:400; margin-left:8px">(Disabled)</span>' : ''}
      </span>
      <div>
        <i class="fas ${enabled ? 'fa-toggle-on' : 'fa-toggle-off'} toggle-btn ${enabled ? 'active' : ''}" 
           data-site="${escapeHtml(url)}" 
           title="${enabled ? 'Disable' : 'Enable'}"
           style="margin-right: 12px; cursor: pointer; color: ${enabled ? 'var(--primary)' : '#64748b'}">
        </i>
        <i class="fas fa-trash remove" data-site="${escapeHtml(url)}" title="Remove"></i>
      </div>
    `;
    list.appendChild(div);
  });

  // Add event listeners for remove buttons
  list.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', function () {
      const site = this.dataset.site;
      removeBlockedSite(site);
    });
  });

  // Add event listeners for toggle buttons
  list.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', function () {
      const site = this.dataset.site;
      const currentState = this.classList.contains('active');
      const newState = !currentState; // Toggle
      toggleBlockedSite(site, newState);
    });
  });
}

async function toggleBlockedSite(site, enabled) {
  try {
    console.log(`Toggling site ${site} to ${enabled}`);
    const response = await chrome.runtime.sendMessage({
      action: "blocker_toggleSite",
      site: site,
      enabled: enabled
    });

    if (response && response.success) {
      // Reload list to reflect changes
      await loadBlockedSites();
      showBlockedSuccess(`Site ${enabled ? 'enabled' : 'disabled'} successfully`);
    } else {
      showBlockedError(response.error || 'Failed to toggle site');
    }
  } catch (error) {
    console.error('Error toggling site:', error);
    showBlockedError('Error toggling site: ' + error.message);
  }
}

async function addBlockedSite() {
  const siteInput = document.getElementById('blockSite');
  let site = siteInput.value.trim();

  if (!site) {
    showBlockedError('Please enter a website');
    return;
  }

  try {
    // Normalize the domain
    site = site.toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split(':')[0];

    // Validate domain
    if (!site.includes('.') || site.length < 3) {
      showBlockedError('Please enter a valid domain (e.g., "facebook.com")');
      return;
    }

    console.log('Adding blocked site:', site);

    const response = await chrome.runtime.sendMessage({
      action: "blocker_addSite",
      site: site
    });

    if (response && response.success) {
      siteInput.value = '';
      clearBlockedError();
      await loadBlockedSites();
      showBlockedSuccess('Site blocked successfully!');
    } else {
      showBlockedError(response.error || 'Failed to block site');
    }
  } catch (error) {
    console.error('Error adding blocked site:', error);
    showBlockedError('Error blocking site: ' + error.message);
  }
}

async function removeBlockedSite(site) {
  if (!confirm(`Are you sure you want to remove ${site} from the block list?`)) return;

  try {
    console.log('Removing blocked site:', site);

    const response = await chrome.runtime.sendMessage({
      action: "blocker_removeSite",
      site: site
    });

    if (response && response.success) {
      await loadBlockedSites();
      showBlockedSuccess('Site removed successfully!');
    } else {
      alert(response.error || 'Failed to remove site');
    }
  } catch (error) {
    console.error('Error removing blocked site:', error);
    alert('Error removing site: ' + error.message);
  }
}

function showBlockedError(message) {
  const errorElement = document.getElementById('blockSiteError');
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }
}

function showBlockedSuccess(message) {
  // Use a temporary success message or reuse the error element with green color
  const errorElement = document.getElementById('blockSiteError');
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.color = '#10b981'; // Green
    errorElement.style.display = 'block';
    setTimeout(() => {
      errorElement.style.display = 'none';
      errorElement.style.color = '#ef4444'; // Reset to red
    }, 3000);
  }
}

function clearBlockedError() {
  const errorElement = document.getElementById('blockSiteError');
  if (errorElement) {
    errorElement.style.display = 'none';
  }
}

function showBlockedSuccess(message) {
  // Create a temporary success message
  const successDiv = document.createElement('div');
  successDiv.style.cssText = `
    background: var(--green);
    color: white;
    padding: 10px;
    border-radius: 8px;
    margin: 10px 0;
    text-align: center;
    font-weight: 600;
  `;
  successDiv.textContent = message;

  const list = document.getElementById('blockedSitesList');
  if (list && list.parentNode) {
    list.parentNode.insertBefore(successDiv, list);

    // Remove after 3 seconds
    setTimeout(() => {
      if (successDiv.parentNode) {
        successDiv.parentNode.removeChild(successDiv);
      }
    }, 3000);
  }
}

// Initialize site blocker when tab is activated
function initializeSiteBlocker() {
  console.log('Initializing site blocker...');

  // Load blocked sites when block tab is active
  loadBlockedSites();

  // Add event listeners
  const addBlockedBtn = document.getElementById('addBlocked');
  const blockSiteInput = document.getElementById('blockSite');
  const siteBlockerToggle = document.getElementById('siteBlockerToggle');

  if (addBlockedBtn) {
    addBlockedBtn.addEventListener('click', addBlockedSite);
  }

  if (blockSiteInput) {
    blockSiteInput.addEventListener('keypress', e => {
      if (e.key === 'Enter') addBlockedSite();
    });
  }

  if (siteBlockerToggle) {
    // Load current toggle state
    chrome.runtime.sendMessage({ action: "blocker_getStats" }, response => {
      if (response && response.success) {
        siteBlockerToggle.checked = response.data.enabled;
      }
    });

    siteBlockerToggle.addEventListener('change', function () {
      chrome.runtime.sendMessage({
        action: "blocker_toggle",
        enabled: this.checked
      });
    });
  }
}

// Temporary debug function - call this in browser console to test
window.debugSiteBlocker = async function () {
  console.log('=== SITE BLOCKER DEBUG ===');

  // Test getting blocked sites
  const response = await chrome.runtime.sendMessage({ action: "blocker_getBlockedSites" });
  console.log('Blocked sites response:', response);

  // Test adding a site
  const testResponse = await chrome.runtime.sendMessage({
    action: "blocker_addSite",
    site: 'test.com'
  });
  console.log('Add test site response:', testResponse);
};

// (Removed redundant DOMContentLoaded listener)

// ==================== DATA MANAGEMENT ====================
function initializeDataManagement() {
  const btnReset = document.getElementById('btnResetAllData');
  const btnClearActivity = document.getElementById('btnClearActivity');

  if (btnReset) {
    btnReset.addEventListener('click', async () => {
      if (confirm('⚠️ FACTORY RESET WARNING ⚠️\n\nThis will delete ALL your settings, blocked sites, and statistics.\nThis action cannot be undone.\n\nAre you sure you want to proceed?')) {
        try {
          const response = await chrome.runtime.sendMessage({ action: "reset_all_data" });
          if (response && response.success) {
            alert('Bulwark has been reset to factory defaults.');
            window.location.reload();
          } else {
            alert('Reset failed: ' + (response?.error || 'Unknown error'));
          }
        } catch (error) {
          console.error(error);
          alert('Error during reset.');
        }
      }
    });
  }

  if (btnClearActivity) {
    btnClearActivity.addEventListener('click', async () => {
      if (confirm('Clear all activity logs and statistics?\nYour settings and blocked lists will be saved.')) {
        try {
          const response = await chrome.runtime.sendMessage({ action: "clear_activity_log" });
          if (response && response.success) {
            alert('Activity logs cleared successfully.');
            // Reload specific stats if on current page, or just reload page
            updateCoreStats();
            // Using a simple reload to refresh all UI
            window.location.reload();
          } else {
            alert('Clear failed: ' + (response?.error || 'Unknown error'));
          }
        } catch (error) {
          console.error(error);
          alert('Error clearing logs.');
        }
      }
    });
  }
}
