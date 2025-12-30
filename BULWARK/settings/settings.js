// Global variable to store current site limits
let currentSiteLimits = [];

// Tab switching
// Tab switching - FIXED VERSION
document.addEventListener('DOMContentLoaded', function() {
  console.log('Settings page loaded - initializing tabs');
  
  // Initialize tabs first
  initializeTabs();
  
  // Then initialize other functionality
  initializeTimeRestrictions();
  
  // Initialize site blocker if block tab is active on load
  if (document.getElementById('block').classList.contains('active')) {
    initializeSiteBlocker();
  }
  
  // Load privacy data if privacy tab is active
  if (document.getElementById('privacy').classList.contains('active')) {
    setTimeout(loadPrivacyAnalysisData, 100);
  }
  
  // Load ad block stats if core tab is active
  if (document.getElementById('core').classList.contains('active')) {
    loadAdBlockStats();
  }
});

// Separate function for tab initialization
function initializeTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  
  console.log('Found tab buttons:', tabButtons.length);
  
  tabButtons.forEach(button => {
    button.addEventListener('click', function() {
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
  
  switch(tabId) {
    case 'time':
      loadTimeSettings();
      break;
    case 'block':
      initializeSiteBlocker();
      break;
    case 'privacy':
      setTimeout(loadPrivacyAnalysisData, 100);
      break;
    case 'core':
      loadAdBlockStats();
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

// Load Ad Blocker Stats
async function loadAdBlockStats() {
  try {
    const response = await chrome.runtime.sendMessage({ action: "get_adblocker_stats" });
    if (response?.success) {
      document.getElementById('adsBlockedCount').textContent = response.data.adsBlocked;
    }
  } catch (err) {
    console.log("Ad stats not ready yet");
  }
}

// Call on load + refresh every 3 seconds
loadAdBlockStats();
setInterval(loadAdBlockStats, 3000);

// ==================== TIME RESTRICTIONS FUNCTIONALITY ====================
function initializeTimeRestrictions() {
  try {
    console.log('Initializing time restrictions...');
    
    // Load current settings when page loads
    if (document.getElementById('time').classList.contains('active')) {
      loadTimeSettings();
    }
    
    // Add event listeners
    const addSiteLimitBtn = document.getElementById('addSiteLimit');
    const saveTimeSettingsBtn = document.getElementById('saveTimeSettings');
    const timeMasterToggle = document.getElementById('timeMasterToggle');
    
    if (addSiteLimitBtn) {
      addSiteLimitBtn.addEventListener('click', addSiteLimit);
    }
    if (saveTimeSettingsBtn) {
      saveTimeSettingsBtn.addEventListener('click', saveAllTimeSettings);
    }
    if (timeMasterToggle) {
      timeMasterToggle.addEventListener('change', toggleTimeRestrictions);
    }
    
    // Input validation
    const siteUrlInput = document.getElementById('siteUrl');
    const siteMinsInput = document.getElementById('siteMins');
    const globalLimitInput = document.getElementById('globalTimeLimit');
    
    if (siteUrlInput) siteUrlInput.addEventListener('input', clearErrors);
    if (siteMinsInput) siteMinsInput.addEventListener('input', clearErrors);
    if (globalLimitInput) globalLimitInput.addEventListener('input', clearErrors);
    
  } catch (error) {
    console.error('Error initializing time restrictions:', error);
    showError('siteLimitError', 'Failed to initialize time restrictions');
  }
}

function loadTimeSettings() {
  console.log('🔄 Loading time settings...');
  
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.sendMessage({action: "time_getStats"}, response => {
      if (response && response.success) {
        console.log('✅ Time settings loaded:', response.data);
        currentSiteLimits = response.data.siteLimits || [];
        updateTimeUI(response.data);
      } else {
        console.error('❌ Failed to load time settings:', response);
        // Use empty data if Chrome API fails
        const emptyData = {
          globalUsed: 0,
          globalLimit: null,
          siteLimits: [],
          enabled: false,
          warningMessage: "Your daily browsing time is over! Take a break."
        };
        currentSiteLimits = [];
        updateTimeUI(emptyData);
      }
    });
  } else {
    console.error('❌ Chrome runtime not available');
    const emptyData = {
      globalUsed: 0,
      globalLimit: null,
      siteLimits: currentSiteLimits,
      enabled: false,
      warningMessage: "Your daily browsing time is over! Take a break."
    };
    updateTimeUI(emptyData);
  }
}
function updateTimeUI(data) {
  try {
    console.log('🔄 Updating time UI with data:', data);

    if (!data) {
      console.error('❌ No data provided to updateTimeUI');
      return;
    }

    // Update global limit - handle null/undefined
    const globalLimitInput = document.getElementById('globalTimeLimit');
    if (globalLimitInput) {
      globalLimitInput.value = data.globalLimit || '';
      console.log('✅ Set global limit input to:', data.globalLimit);
    }

    // Update warning message
    const warningInput = document.getElementById('warningMessage');
    if (warningInput) {
      warningInput.value = data.warningMessage || "Your daily browsing time is over! Take a break.";
    }

    // Update master toggle - enable only if global limit is set
    const masterToggle = document.getElementById('timeMasterToggle');
    if (masterToggle) {
      masterToggle.checked = data.enabled && data.globalLimit > 0;
      console.log('✅ Set master toggle to:', masterToggle.checked);
    }

    // Update site limits list
    updateSiteLimitsList(data.siteLimits || []);

    console.log('✅ Time UI updated successfully');

  } catch (error) {
    console.error('❌ Error updating time UI:', error);
    showError('siteLimitError', 'Error displaying time settings: ' + error.message);
  }
}



function updateSiteLimitsList(siteLimits) {
  const container = document.getElementById('siteLimitsList');
  if (!container) {
    console.error('siteLimitsList container not found!');
    return;
  }
  
  try {
    console.log('Updating site limits list with:', siteLimits);
    
    // Update the global state
    currentSiteLimits = siteLimits;
    
    // Always clear the container first
    container.innerHTML = '';
    
    if (!siteLimits || siteLimits.length === 0) {
      container.innerHTML = '<div style="text-align: center; color: var(--muted); padding: 20px;">No site limits added yet</div>';
      console.log('No site limits to display');
      return;
    }
    
    siteLimits.forEach(site => {
      const div = document.createElement('div');
      div.className = 'item';
      div.innerHTML = `
        <span>
          <strong>${escapeHtml(site.site)}</strong><br>
          ${site.limit} min/day • Used: ${site.used || 0} min • ${site.enabled ? 'Enabled' : 'Disabled'}
        </span>
        <div>
          <i class="fas ${site.enabled ? 'fa-toggle-on' : 'fa-toggle-off'} toggle-btn ${site.enabled ? 'active' : ''}" 
             data-site="${escapeHtml(site.site)}" title="${site.enabled ? 'Disable' : 'Enable'}"></i>
          <i class="fas fa-trash remove" data-site="${escapeHtml(site.site)}" title="Remove"></i>
        </div>
      `;
      container.appendChild(div);
    });
    
    console.log('Added ' + siteLimits.length + ' site limits to the list');
    
    // Add event listeners for toggle and remove buttons
    container.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        const site = this.dataset.site;
        const enabled = !this.classList.contains('active');
        console.log('Toggling site limit:', site, 'to', enabled);
        toggleSiteLimit(site, enabled);
      });
    });
    
    container.querySelectorAll('.remove').forEach(btn => {
      btn.addEventListener('click', function() {
        const site = this.dataset.site;
        console.log('Removing site limit:', site);
        if (confirm(`Are you sure you want to remove time limit for ${site}?`)) {
          removeSiteLimit(site);
        }
      });
    });
    
  } catch (error) {
    console.error('Error updating site limits list:', error);
    showError('siteLimitError', 'Error displaying site limits');
  }
}

function addSiteLimit() {
  console.log('Add site limit clicked');
  
  const urlInput = document.getElementById('siteUrl');
  const minsInput = document.getElementById('siteMins');
  
  if (!urlInput || !minsInput) {
    console.error('Input elements not found');
    return;
  }
  
  let site = urlInput.value.trim();
  const limit = minsInput.value.trim();
  
  console.log('Site:', site, 'Limit:', limit);
  
  // Validation
  if (!site) {
    showError('siteLimitError', 'Please enter a site URL');
    urlInput.focus();
    return;
  }
  
  if (!limit || isNaN(limit) || parseInt(limit) <= 0) {
    showError('siteLimitError', 'Please enter a valid time limit (positive number)');
    minsInput.focus();
    return;
  }
  
  // Improved domain validation and normalization
  try {
    // Remove http://, https://, and www. prefixes
    site = site.replace(/^(https?:\/\/)?(www\.)?/, '');
    
    // Remove any paths after the domain
    site = site.split('/')[0];
    
    // Remove any port numbers
    site = site.split(':')[0];
    
    console.log('Normalized site:', site);
    
    // Check if it's a valid domain format
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    
    if (!domainRegex.test(site) || !site.includes('.')) {
      showError('siteLimitError', 'Please enter a valid domain (e.g., "facebook.com" or "example.co.uk")');
      urlInput.focus();
      return;
    }
    
  } catch (error) {
    console.error('Error validating domain:', error);
    showError('siteLimitError', 'Invalid domain format');
    urlInput.focus();
    return;
  }
  
  clearErrors();
  
  // Check if site already exists
  const existingSiteIndex = currentSiteLimits.findIndex(s => s.site === site);
  if (existingSiteIndex !== -1) {
    showError('siteLimitError', `Site "${site}" already has a time limit`);
    urlInput.focus();
    return;
  }
  
  // Add the new site to current list
  const newSite = {
    site: site,
    limit: parseInt(limit),
    used: 0,
    enabled: true
  };
  
  currentSiteLimits.push(newSite);
  
  // Update the UI with the updated list
  updateSiteLimitsList(currentSiteLimits);
  urlInput.value = '';
  minsInput.value = '';
  showSuccess('Site limit added successfully');
  
  // Save to Chrome storage if available
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.sendMessage({
      action: "time_addSiteLimit",
      site: site,
      limit: limit
    });
  }
}

function toggleSiteLimit(site, enabled) {
  console.log('Toggling site limit:', site, 'to', enabled);
  
  // Update the site in current list
  const siteIndex = currentSiteLimits.findIndex(s => s.site === site);
  if (siteIndex !== -1) {
    currentSiteLimits[siteIndex].enabled = enabled;
    updateSiteLimitsList(currentSiteLimits);
    showSuccess(`Site limit ${enabled ? 'enabled' : 'disabled'} successfully`);
    
    // Save to Chrome storage if available
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        action: "time_toggleSiteLimit",
        site: site,
        enabled: enabled
      });
    }
  }
}

function removeSiteLimit(site) {
  console.log('Removing site limit:', site);
  
  // Remove the site from current list
  currentSiteLimits = currentSiteLimits.filter(s => s.site !== site);
  
  // Update the UI with the updated list
  updateSiteLimitsList(currentSiteLimits);
  showSuccess('Site limit removed successfully');
  
  // Save to Chrome storage if available
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.sendMessage({
      action: "time_removeSiteLimit",
      site: site
    });
  }
}

function toggleTimeRestrictions() {
  const toggle = document.getElementById('timeMasterToggle');
  const globalLimitInput = document.getElementById('globalTimeLimit');
  
  if (!toggle || !globalLimitInput) return;
  
  console.log('Time restrictions toggled:', toggle.checked);
  
  if (!toggle.checked) {
    // Disabling - clear global limit
    globalLimitInput.value = '';
    updateGlobalLimit();
  }
  // Enabling happens when global limit is set
}

function updateGlobalLimit() {
  const limitInput = document.getElementById('globalTimeLimit');
  const messageInput = document.getElementById('warningMessage');
  
  if (!limitInput || !messageInput) {
    console.error('❌ Global limit inputs not found');
    return;
  }
  
  const limit = limitInput.value.trim();
  const message = messageInput.value.trim();
  
  console.log('🔄 Saving global limit:', { limit, message });
  
  // Validate limit if provided
  if (limit && (isNaN(limit) || parseInt(limit) < 1 || parseInt(limit) > 1440)) {
    showError('siteLimitError', 'Global limit must be between 1 and 1440 minutes');
    return;
  }
  
  // Convert empty string to null
  const processedLimit = limit === '' ? null : limit;
  
  // Save to Chrome storage
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.sendMessage({
      action: "time_updateGlobalLimit",
      limit: processedLimit,
      message: message
    }, response => {
      if (response && response.success) {
        console.log('✅ Global limit saved successfully');
        showSuccess('Global limit saved successfully!');
        
        // Update the UI to reflect the saved state
        loadTimeSettings();
        
      } else {
        console.error('❌ Failed to save global limit:', response);
        showError('siteLimitError', response?.error || 'Failed to save global limit');
      }
    });
  } else {
    showSuccess('Global limit updated (demo mode)');
  }
}
function saveAllTimeSettings() {
  console.log('Saving all time settings');
  updateGlobalLimit();
}

function clearErrors() {
  const errorElement = document.getElementById('siteLimitError');
  if (errorElement) {
    errorElement.style.display = 'none';
  }
  const statusElement = document.getElementById('saveStatus');
  if (statusElement) {
    statusElement.innerHTML = '';
  }
}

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
  chrome.runtime.sendMessage({action: "get_privacy_stats"}, response => {
    if (response && response.success) {
      updatePrivacyAnalysisUI(response.data);
    } else {
      console.error('Failed to load privacy analysis data');
    }
  });
}

function updatePrivacyAnalysisUI(data) {
  // Update overall score
  const overallScore = data.overallPrivacyScore || 0;
  document.getElementById('overallPrivacyScore').textContent = 
    `Overall Privacy Score: ${overallScore}%`;
  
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
    if (site.analysis) {
      totalCollection += site.analysis.dataCollection?.score || 0;
      totalUsage += site.analysis.dataUsage?.score || 0;
      totalSharing += site.analysis.dataSharing?.score || 0;
    }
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
  // Update graphs with specific site data
  if (site.analysis) {
    document.getElementById('dataCollectionBar').style.width = site.analysis.dataCollection?.score + '%';
    document.getElementById('dataUsageBar').style.width = site.analysis.dataUsage?.score + '%';
    document.getElementById('dataSharingBar').style.width = site.analysis.dataSharing?.score + '%';
    
    document.getElementById('dataCollectionText').textContent = 
      `Data Collection: ${site.analysis.dataCollection?.score}%`;
    document.getElementById('dataUsageText').textContent = 
      `Data Usage: ${site.analysis.dataUsage?.score}%`;
    document.getElementById('dataSharingText').textContent = 
      `Data Sharing: ${site.analysis.dataSharing?.score}%`;
  }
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
  
  blockedSites.forEach(site => {
    const div = document.createElement('div');
    div.className = 'item';
    div.style.borderLeftColor = 'var(--red)';
    div.innerHTML = `
      <span style="color: var(--red); font-weight: 600;">${escapeHtml(site)}</span>
      <i class="fas fa-trash remove" data-site="${escapeHtml(site)}" title="Remove"></i>
    `;
    list.appendChild(div);
  });

  // Add event listeners for remove buttons
  list.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', function() {
      const site = this.dataset.site;
      removeBlockedSite(site);
    });
  });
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
  if (!confirm(`Are you sure you want to unblock ${site}?`)) return;

  try {
    console.log('Removing blocked site:', site);
    
    const response = await chrome.runtime.sendMessage({ 
      action: "blocker_removeSite", 
      site: site 
    });
    
    if (response && response.success) {
      await loadBlockedSites();
      showBlockedSuccess('Site unblocked successfully!');
    } else {
      alert(response.error || 'Failed to unblock site');
    }
  } catch (error) {
    console.error('Error removing blocked site:', error);
    alert('Error unblocking site: ' + error.message);
  }
}

function showBlockedError(message) {
  const errorElement = document.getElementById('blockSiteError');
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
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
    
    siteBlockerToggle.addEventListener('change', function() {
      chrome.runtime.sendMessage({
        action: "blocker_toggle",
        enabled: this.checked
      });
    });
  }
}

// Temporary debug function - call this in browser console to test
window.debugSiteBlocker = async function() {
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

// Run when settings page is loaded
document.addEventListener('DOMContentLoaded', () => {
  initializeSiteBlocker();
});
