// Load all dashboard data
document.addEventListener('DOMContentLoaded', function () {
  loadPrivacyData();
  loadBlockedSites();
  loadActivityLog();
  // Protection stats mostly static/hidden now, but kept if needed
  loadProtectionStats(); // Now enabled

  // Fix: Settings Button
  const settingsBtn = document.getElementById('openSettingsHeader');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
    });
  }

  loadPhishingHistory();
  loadAIStatus(); // Initial check
});

setInterval(() => {
  loadPhishingHistory();
}, 2000); // Check for phishing updates very frequently


// UNIFIED LOGGING: We now just rely on loadActivityLog() which pulls from the central Background-managed
// activity log. We do NOT need a separate phishing history loader anymore, as AI blocks are logged
// centrally as 'block' events.

function loadPhishingHistory() {
  // This function is kept for backward compatibility if the HTML still calls it,
  // but we redirect its logic to populate from the main activity log if needed,
  // OR we just hide the section if it is redundant.
  // Ideally, the dashboard HTML should just show "Recent Activity".
  // For now, let's keep it safe: do nothing, or duplicate 'block' events here.

  // Actually, user wants "Recent Activity" to work. 
  // loadActivityLog() handles the "#activityLog" container.
  // The "#phishingLog" container might be separate in dashboard.html.
  // Let's populate "#phishingLog" with ONLY block events from the central log.

  chrome.runtime.sendMessage({ action: "get_activity_log" }, response => {
    const container = document.getElementById("phishingLog");
    if (!container) return;

    if (response && response.success && response.data) {
      // Filter for STRICT phishing blocks and malware blocks only
      const blocks = response.data.filter(a => (a.type === 'phishing' || a.type === 'block') && !a.message.includes('Kill Switch'));

      // Update the Green Number (Phishing Neutralized) to match the list count exactly
      const malwareCountEl = document.getElementById("malwareCount");
      if (malwareCountEl) {
        malwareCountEl.textContent = blocks.length;
      }

      if (blocks.length === 0) {
        container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:10px">No active threats detected</div>';
        return;
      }

      container.innerHTML = '';
      blocks.slice(0, 15).forEach(entry => {
        const div = document.createElement("div");
        div.style.padding = "10px";
        div.style.borderBottom = "1px solid rgba(239,68,68,0.15)";
        div.style.fontSize = "0.9em";
        div.style.backgroundColor = "rgba(239,68,68,0.05)";
        div.style.margin = "4px 0";
        div.style.borderRadius = "6px";

        const dateObj = new Date(entry.timestamp);
        const time = dateObj.toLocaleTimeString();
        const date = dateObj.toLocaleDateString();

        div.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <span style="color: #ef4444; font-weight:700; display:flex; align-items:center; gap:6px;">
                    <i class="fas fa-shield-alt"></i> Blocked
                    </span>
                    <span style="color: var(--muted); font-size: 0.75em">${date} ${time}</span>
                </div>
                <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e2e8f0;font-family:monospace;" title="${entry.message}">
                ${entry.message.replace('AI Blocked:', '').replace('Phishing Detected:', '').trim()}
                </div>
            `;
        container.appendChild(div);
      });
    }
  });
}


// Refresh data every minute
setInterval(() => {
  loadPrivacyData();
  // Refresh AI status frequently as requested
  loadAIStatus();
}, 60000);

// Also refresh AI status more frequently (e.g. every 5s) for responsiveness
setInterval(loadAIStatus, 5000);

// Privacy data loading
function loadPrivacyData() {
  chrome.runtime.sendMessage({ action: "get_privacy_stats" }, response => {
    if (response && response.success) {
      updatePrivacyDisplay(response.data);
    } else {
      console.error('Failed to load privacy data');
      const dailyEl = document.getElementById('dailyAnalyzed');
      if (dailyEl) dailyEl.textContent = '0';
    }
  });
}

function updatePrivacyDisplay(data) {
  // Update daily analyzed count
  const dailyEl = document.getElementById('dailyAnalyzed');
  if (dailyEl) dailyEl.textContent = data.dailyAnalyzed || 0;

  // Update privacy scores list
  const container = document.getElementById('privacyScoresList');
  if (!container) return;

  container.innerHTML = '';

  const sites = data.storedSites || [];

  if (sites.length > 0) {
    // Render list
    sites.slice(0, 10).forEach((site, index) => {
      const div = document.createElement('div');
      div.className = 'item privacy-site-item';
      div.style.cursor = 'pointer';
      // Add hover effect via inline style or CSS class
      div.style.padding = '8px';
      div.style.borderBottom = '1px solid rgba(255,255,255,0.05)';

      const scoreColor = site.overallScore >= 80 ? 'var(--red)' :
        site.overallScore >= 50 ? '#f59e0b' : 'var(--green)';

      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; width:100%">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px;">${site.domain}</span>
            <span style="color:${scoreColor}; font-weight:600">${site.overallScore}%</span>
        </div>
        `;

      div.onclick = () => showPrivacyDetails(site);
      container.appendChild(div);
    });

    // Automatically show details for the most recent site (first one)
    showPrivacyDetails(sites[0]);

  } else {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:10px">No privacy data yet</div>';
    // Clear details
    const domainEl = document.getElementById('detail-domain');
    if (domainEl) domainEl.textContent = 'No Data';

    const scoreEl = document.getElementById('detail-score');
    if (scoreEl) scoreEl.textContent = '--%';
  }
}

function showPrivacyDetails(site) {
  if (!site) return;

  const domainEl = document.getElementById('detail-domain');
  if (domainEl) domainEl.textContent = site.domain;

  // Safely access nested properties
  // Data structure: site.analysis.read.score OR site.read.score (legacy)
  const readScore = (site.analysis && site.analysis.read) ? site.analysis.read.score : (site.read ? site.read.score : 0);
  const shareScore = (site.analysis && site.analysis.share) ? site.analysis.share.score : (site.share ? site.share.score : 0);
  const storeScore = (site.analysis && site.analysis.store) ? site.analysis.store.score : (site.store ? site.store.score : 0);

  // Update UI with Progress Bars
  updateMetricBar('detail-collection', 'bar-collection', readScore);
  updateMetricBar('detail-sharing', 'bar-sharing', shareScore);
  updateMetricBar('detail-usage', 'bar-usage', storeScore);
}

function updateMetricBar(textId, barId, score) {
  const textEl = document.getElementById(textId);
  if (textEl) textEl.textContent = score + '%';

  // We need to ensure the HTML has bars. Since user asked for graphs, 
  // we'll update the HTML next, but the JS should support it.
  // If element doesn't exist, this does nothing, which is safe.
  const barEl = document.getElementById(barId);
  if (barEl) {
    barEl.style.width = score + '%';
    barEl.style.backgroundColor = score > 50 ? '#ef4444' : (score > 20 ? '#f59e0b' : '#10b981');
  }
}

// Activity log
function loadActivityLog() {
  chrome.runtime.sendMessage({ action: "get_activity_log" }, response => {
    const container = document.getElementById('activityLog');
    if (!container) return;

    container.innerHTML = '';

    if (response && response.success && response.data && response.data.length > 0) {

      // Filter: Only show Manual Blocks, Privacy Analysis, and System events
      const filteredData = response.data.filter(a => ['manual_block', 'privacy', 'system'].includes(a.type));

      if (filteredData.length === 0) {
        container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:10px">No recent activity</div>';
        return;
      }

      filteredData.slice(0, 10).forEach(activity => { // Show last 10
        const p = document.createElement('p');
        // Simple mapping of type to icons/colors
        let icon = 'fa-info-circle';
        let color = 'var(--text)';

        if (activity.type === 'manual_block') { icon = 'fa-ban'; color = 'var(--red)'; }
        else if (activity.type === 'privacy') { icon = 'fa-user-shield'; color = 'var(--green)'; }

        const timeStr = new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        p.innerHTML = `<i class="fas ${icon}" style="color:${color}"></i> <span style="font-weight:600;margin-right:5px">[${timeStr}]</span> ${activity.message} `;
        container.appendChild(p);
      });
    } else {
      container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:10px">No recent activity</div>';
    }
  });
}

function clearActivityLog() {
  if (!confirm('Are you sure you want to clear the activity log?')) return;

  chrome.runtime.sendMessage({ action: "clear_activity_log" }, response => {
    if (response && response.success) {
      loadActivityLog();
    }
  });
}

// Ensure clear button listener is attached safely
const btn = document.getElementById('clearActivity');
if (btn) {
  btn.onclick = clearActivityLog;
}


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
  // Ensure we have an array
  const sites = Array.isArray(blockedSites) ? blockedSites : [];
  countElement.textContent = sites.length;

  if (sites.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--muted);padding:20px">No sites blocked yet</div>';
    return;
  }

  // Show only the first 5 sites in dashboard
  sites.slice(0, 5).forEach(siteObj => {
    if (!siteObj) return;

    const url = typeof siteObj === 'string' ? siteObj : siteObj.url;
    if (!url) return;

    const div = document.createElement('div');
    div.className = 'blocked-item';
    div.style.padding = '8px';
    div.style.borderBottom = '1px solid rgba(255,50,50,0.1)';
    div.style.display = 'flex';
    div.style.justifyContent = 'space-between';

    div.innerHTML = `
        <span style="font-weight:600">${url}</span>
        <i class="fas fa-trash-alt remove-site" data-site="${url}" style="cursor:pointer; color:var(--red)"></i>
    `;
    container.appendChild(div);
  });

  // If there are more than 5 sites, show a message
  if (sites.length > 5) {
    const moreDiv = document.createElement('div');
    moreDiv.style.textAlign = 'center';
    moreDiv.style.color = 'var(--muted)';
    moreDiv.style.padding = '10px';
    moreDiv.textContent = `+ ${sites.length - 5} more sites blocked`;
    container.appendChild(moreDiv);
  }

  // Add event listeners for remove buttons
  container.querySelectorAll('.remove-site').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const site = e.target.getAttribute('data-site');
      removeBlockedSite(site);
    });
  });
}

async function loadProtectionStats() {
  chrome.runtime.sendMessage({ action: "diamondwall_getStats" }, response => {
    if (response && response.success && response.stats) {
      const malware = response.stats.categories ? response.stats.categories.malware : 0;
      // const el = document.getElementById("malwareCount"); // Handled by loadPhishingHistory now
      // if (el) el.textContent = malware;
    }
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

async function loadAIStatus() {
  try {
    // We'll ask background to check AI server health
    chrome.runtime.sendMessage({ action: "get_ai_status" }, (response) => {
      const statusText = document.getElementById("aiStatusText");
      const statusDot = document.getElementById("aiStatusDot");

      if (!statusText || !statusDot) return;

      if (response && response.success && response.online) {
        statusText.textContent = "AI Active";
        statusText.style.color = "var(--green)";
        statusDot.style.background = "var(--green)";
        statusDot.style.boxShadow = "0 0 10px var(--green)";
      } else {
        statusText.textContent = "AI Offline";
        statusText.style.color = "var(--red)";
        statusDot.style.background = "var(--red)";
        statusDot.style.boxShadow = "none";
      }
    });
  } catch (e) {
    console.error("AI Status Check Error:", e);
  }
}