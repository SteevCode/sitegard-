// Load all dashboard data
document.addEventListener('DOMContentLoaded', function() {
  loadTimeData();
  loadPrivacyData();
  loadBlockedSites();
  loadActivityLog();
  loadProtectionStats();
});

// Time data loading for dashboard
// Time data loading for dashboard
function loadTimeData() {
  chrome.runtime.sendMessage({action: "time_getStats"}, response => {
    if (response && response.success) {
      console.log('Time data loaded for dashboard:', response.data);
      updateTimeDisplay(response.data);
    } else {
      console.error('Failed to load time data for dashboard');
      document.getElementById('timeUsed').innerHTML = '<span class="no-limit">Error loading</span>';
    }
  });
}

function updateTimeDisplay(data) {
  const timeElement = document.getElementById('timeUsed');
  const siteInfoElement = document.getElementById('siteTimeInfo');
  
  try {
    if (data.globalLimit && data.globalLimit > 0) {
      const percentage = (data.globalUsed / data.globalLimit) * 100;
      const color = percentage >= 90 ? '#ef4444' : percentage >= 75 ? '#f59e0b' : '#10b981';
      
      timeElement.innerHTML = `
        <div style="color: ${color}; font-weight: 800;">${data.globalUsed}</div>
        <small style="font-size:1.5rem;color:#94a3b8">/${data.globalLimit}</small>
        <div style="font-size: 0.8rem; color: var(--muted); margin-top: 5px;">
          ${Math.round(percentage)}% used today
        </div>
      `;
    } else {
      timeElement.innerHTML = '<span class="no-limit">No limit set</span>';
    }
    
    // Show active site limits
    const activeLimits = data.siteLimits ? data.siteLimits.filter(site => site.enabled && site.used > 0) : [];
    if (activeLimits.length > 0) {
      let siteInfo = 'Active limits: ';
      siteInfo += activeLimits.slice(0, 3).map(site => 
        `${site.site} (${site.used}/${site.limit}min)`
      ).join(', ');
      
      if (activeLimits.length > 3) {
        siteInfo += ` +${activeLimits.length - 3} more`;
      }
      
      siteInfoElement.textContent = siteInfo;
    } else {
      siteInfoElement.textContent = data.siteLimits && data.siteLimits.length > 0 ? 
        `${data.siteLimits.length} site limits configured` : 
        'No site limits set';
    }
    
  } catch (error) {
    console.error('Error updating time display:', error);
    timeElement.innerHTML = '<span class="no-limit">Error</span>';
    siteInfoElement.textContent = '';
  }
}

// Privacy data loading
function loadPrivacyData() {
  chrome.runtime.sendMessage({action: "get_privacy_stats"}, response => {
    if (response && response.success) {
      updatePrivacyDisplay(response.data);
    } else {
      console.error('Failed to load privacy data');
      document.getElementById('dailyAnalyzed').textContent = '0';
    }
  });
}

function updatePrivacyDisplay(data) {
  // Update daily analyzed count
  document.getElementById('dailyAnalyzed').textContent = data.dailyAnalyzed || 0;
  
  // Update privacy scores list
  const container = document.getElementById('privacyScoresList');
  container.innerHTML = '';
  
  if (data.storedSites && data.storedSites.length > 0) {
    data.storedSites.slice(0, 4).forEach(site => {
      const div = document.createElement('div');
      div.className = 'item';
      const scoreColor = site.overallScore >= 80 ? 'var(--green)' : 
                        site.overallScore >= 60 ? '#f59e0b' : 'var(--red)';
      
      div.innerHTML = `
        <span>${site.domain}</span>
        <span style="color:${scoreColor}; font-weight:600">${site.overallScore}%</span>
      `;
      container.appendChild(div);
    });
  } else {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:10px">No privacy data yet</div>';
  }
}

// Site Blocker functionality
function removeSite(siteToRemove) {
  const blockedSites = JSON.parse(localStorage.getItem('blockedSites') || '[]');
  const updated = blockedSites.filter(s => s !== siteToRemove);
  localStorage.setItem('blockedSites', JSON.stringify(updated));
  loadBlockedSites();
}

function loadBlockedSites() {
  const blockedSites = JSON.parse(localStorage.getItem('blockedSites') || '[]');
  const container = document.getElementById('blockedSitesList');
  container.innerHTML = '';
  
  if (blockedSites.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px">No sites blocked yet</div>';
  } else {
    blockedSites.forEach(site => {
      const div = document.createElement('div');
      div.className = 'blocked-item';
      div.innerHTML = `
        <span style="font-weight:600">${site}</span>
        <i class="fas fa-trash-alt remove-site" onclick="removeSite('${site}')"></i>
      `;
      container.appendChild(div);
    });
  }
  
  document.getElementById('blockedCount').textContent = blockedSites.length;
}

// Activity log
function loadActivityLog() {
  const activityLog = [
    { icon: 'fa-check-circle', color: 'var(--green)', text: 'Protection enabled' },
    { icon: 'fa-search', color: 'var(--text)', text: 'Privacy analysis active' },
    { icon: 'fa-exclamation-triangle', color: '#f59e0b', text: 'Site blocker enabled' },
    { icon: 'fa-ban', color: 'var(--red)', text: 'Ads blocking active' },
    { icon: 'fa-clock', color: '#60a5fa', text: 'Time tracking running' }
  ];
  
  const container = document.getElementById('activityLog');
  container.innerHTML = '';
  
  activityLog.forEach(activity => {
    const p = document.createElement('p');
    p.innerHTML = `<i class="fas ${activity.icon}" style="color:${activity.color}"></i> ${activity.text}`;
    container.appendChild(p);
  });
}

// Enhanced loadProtectionStats function
function loadProtectionStats() {
  // Get ad blocker stats
  chrome.runtime.sendMessage({action: "get_adblocker_stats"}, response => {
    if (response && response.success) {
      document.getElementById('adsBlocked').textContent = response.data.adsBlocked || 0;
      document.getElementById('trackersBlocked').textContent = response.data.trackersBlocked || 0;
    } else {
      // Fallback if ad blocker not available
      document.getElementById('adsBlocked').textContent = '0';
      document.getElementById('trackersBlocked').textContent = '0';
    }
  });
  
  // Keep existing phishing stats
  document.getElementById('phishing').textContent = Math.floor(Math.random() * 20) + 5;
}

// Initialize with some example blocked sites if none exist
// Site Blocker functionality for dashboard
async function loadBlockedSites() {
  try {
    const response = await chrome.runtime.sendMessage({ action: "blocker_getBlockedSites" });
    if (response && response.success) {
      updateBlockedSitesDisplay(response.data);
    } else {
      console.error('Failed to load blocked sites');
      updateBlockedSitesDisplay([]);
    }
  } catch (error) {
    console.error('Error loading blocked sites:', error);
    updateBlockedSitesDisplay([]);
  }
}

function updateBlockedSitesDisplay(blockedSites) {
  const container = document.getElementById('blockedSitesList');
  const countElement = document.getElementById('blockedCount');
  
  if (!container || !countElement) return;

  container.innerHTML = '';
  countElement.textContent = blockedSites.length;

  if (blockedSites.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px">No sites blocked yet</div>';
    return;
  }

  // Show only the first 5 sites in dashboard
  blockedSites.slice(0, 5).forEach(site => {
    const div = document.createElement('div');
    div.className = 'blocked-item';
    div.innerHTML = `
      <span style="font-weight:600">${site}</span>
      <i class="fas fa-trash-alt remove-site" data-site="${site}"></i>
    `;
    container.appendChild(div);
  });

  // If there are more than 5 sites, show a message
  if (blockedSites.length > 5) {
    const moreDiv = document.createElement('div');
    moreDiv.style.textAlign = 'center';
    moreDiv.style.color = 'var(--muted)';
    moreDiv.style.padding = '10px';
    moreDiv.textContent = `+${blockedSites.length - 5} more sites blocked`;
    container.appendChild(moreDiv);
  }

  // Add event listeners for remove buttons
  container.querySelectorAll('.remove-site').forEach(btn => {
    btn.addEventListener('click', function() {
      const site = this.dataset.site;
      removeBlockedSite(site);
    });
  });
}

async function removeBlockedSite(site) {
  if (!confirm(`Are you sure you want to unblock ${site}?`)) return;

  try {
    const response = await chrome.runtime.sendMessage({ 
      action: "blocker_removeSite", 
      site: site 
    });
    
    if (response && response.success) {
      await loadBlockedSites();
    } else {
      alert(response.error || 'Failed to unblock site');
    }
  } catch (error) {
    console.error('Error removing blocked site:', error);
    alert('Error unblocking site: ' + error.message);
  }
}

// Update the DOMContentLoaded event in dashboard.js
document.addEventListener('DOMContentLoaded', function() {
  loadTimeData();
  loadPrivacyData();
  loadBlockedSites(); // Load blocked sites on dashboard load
  loadActivityLog();
  loadProtectionStats();
});

// Refresh data every minute
setInterval(() => {
  loadTimeData();
  loadPrivacyData();
}, 60000);