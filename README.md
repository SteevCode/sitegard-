# 🦅 Site Guard: AI Cyber Defense Ecosystem

> **Next-Gen Web Protection System** combining a lightweight Chrome Extension (**Bulwark**) with a powerful Local AI Backend.

**Version**: 3.6 (Latest Build)  
**Status**: ✅ Fully Integrated & Production Ready  
**Last Updated**: January 2026

---

## ⚡ Recent Updates (v3.6)
*   **Aggressive Phishing Engine**: Now enforces a strict "Zero Tolerance" policy. Any site with a Risk Score > 50% is blocked instantly, regardless of other factors.
*   **Deep Blacklist Integration**: Added `phishing-blacklist.js` and `malware_hashes.py` for immediate blocking of known threats, bypassing AI analysis to save milliseconds.
*   **Surgical Ad-Blocking**: Refactored `declarativeNetRequest` rules to surgically remove ads from complex platforms (YouTube, Facebook) without breaking site functionality.
*   **Real-time Dashboard**: Completely redesigned dashboard with live "Protection Status", "Phishing History" logging, and visual analytics.
*   **Smart Whitelisting**: Added safety overrides for verified developer environments (localhost, claude.ai) to prevent false positives.
*   **Privacy DNA**: Upgraded NLP model to scan privacy policies for tailored "Dark Pattern" detection.

---

## 🚀 Installation & Setup

### 1. Start the Brain (Python Backend)
The extension relies on a local AI server to analyze privacy risks and detect phishing in real-time.

1.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
2.  **Run the Server**:
    Double-click **`Run_SiteGuard.bat`** in the root folder.
    *(Or navigate to `ai_cyber_ext_pro` and run `python manage.py runserver`)*

### 2. Equip the Shield (Chrome Extension)
1.  Open Chrome/Edge and navigate to `chrome://extensions`.
2.  Enable **Developer Mode** (Top Right).
3.  Click **Load Unpacked**.
4.  Select the **`BULWARK`** folder inside the project directory.

---

## 🏗️ System Architecture

Site Guard uses a **Split-Brain Architecture** to balance performance and intelligence.

### Data Flow Graph
```mermaid
graph TD
    User[User Visits URL] --> Browser[Chrome Browser]
    Browser --> Ext[Bulwark Extension]
    
    subgraph "Extension Layer (Frontend)"
        Ext -- "1. Check Cache/Allowlist" --> LocalCheck{Is Known?}
        LocalCheck -- Yes (Whitelisted) --> Allow[Allow Access]
        LocalCheck -- Yes (Blacklisted) --> Block[BLOCK PAGE]
        LocalCheck -- No --> AdEngine[DiamondWall Adblocker]
    end
    
    AdEngine -- "2. Filter Ads/Trackers" --> CleanPage[Cleaned Page]
    
    CleanPage -- "3. Async Analysis Request" --> Backend[AI Backend (Python)]
    
    subgraph "Intelligence Layer (Backend)"
        Backend -- "Extract Features" --> Extractor[Lexical Feature Engine]
        Extractor -- "Vectorize" --> Vectorizer[Tfidf Vectorizer]
        Vectorizer -- "Features" --> AI[Random Forest Model]
        AI -- "Predict()" --> Score{Risk Score}
    end
    
    Score -- "> 50% (High Risk)" --> ActionBlock[Return: BLOCK]
    Score -- "< 50% (Safe)" --> ActionSafe[Return: SAFE]
    
    ActionBlock --> Ext
    ActionSafe --> Ext
    
    Ext -- "4. Enforce Action" --> FinalDecision{Decision}
    FinalDecision -- Block --> Redirect[Redirect to Block.html]
    FinalDecision -- Safe --> Badge[Update Green Badge]
```

---

## 🧩 Security Modules

The system is divided into **4 Independent Security Modules**.

### 1. 🧠 Phishing Blocking Module (AI Core)
*   **Function**: Detects and blocks fraudulent websites (phishing) in real-time using Machine Learning, even if the site is brand new (Zero-Day).
*   **Workflow**:
    1.  User navigates to a URL.
    2.  **Step A**: Checked against `phishing-blacklist.js`. If match -> **BLOCK**.
    3.  **Step B**: Sent to Python Backend (`api/predict`).
    4.  **Step C**: AI Model calculates Risk Score.
    5.  **Decision**: If Score > 50 -> **BLOCK** (Redirect to `phishing.html`).
*   **Aggressive Mode**: The AI threshold is set to **50**.

### 2. 🚫 Adblocker Module (DiamondWall)
*   **Function**: Instantly blocks intrusive ads (banners, popups), tracking scripts, and known malware domains at the network level (~1ms latency).
*   **Technology**: `chrome.declarativeNetRequest` (DNR).
*   **Ruleset**: Over 30,000 static rules in `rules/rules.json`.
*   **Privacy**: Zero user data collection; operates purely on matching network headers.

### 3. 👁️ Privacy Policy Analysis Module (Privacy Lens)
*   **Function**: Uses Natural Language Processing (NLP) to read long legal privacy policies and summarize them for humans.
*   **Output**: Privacy Grade (A-F), Key Risks (Data Selling, Tracking).
*   **Visuals**: Colorful chart in Dashboard showing Data Collection vs. Usage.

### 4. ⛔ Manual Blocking Module (Site Blocker)
*   **Function**: A user-defined "Focus Mode" that prevents access to specific distracting or unwanted websites (e.g., Social Media).
*   **Action**: Hard Redirect to `blocked/blocked.html`.

---

## 📟 User Interface (Pages)

### 1. Command Center (`popup.html`)
The main interface accessible from the browser toolbar.
*   **Protection Status Card**: Shows "Active/Inactive" state.
*   **Stats Grid**: Live count of "Threats Blocked", "Sites Blocked", and "Scanned Today".
*   **Global Kill Switch**: (Big Button: `ON`/`OFF`) - "Sleep Mode" for the extension.
*   **Quick Toggles**: Individually toggle Phishing, Ad Blocker, or Privacy components.

### 2. Analytics Dashboard (`dashboard.html`)
A full-page immersive visualizations hub.
*   **Threat Graph**: Visual representation of recent attacks.
*   **Phishing History**: A detailed table of every malicious site you've encountered, timestamped.
*   **Recent Activity Log**: Unified stream of ALL extension actions (Phishing, Ads, Privacy).
*   **System Health**: Status of the connection to the AI Backend.

### 3. Settings Page (`settings.html`)
The centralized control panel.
*   **Core Protection**: Master toggles and stats.
*   **Privacy Analysis**: Toggle automatic scanning and view report history.
*   **Site Blocker**: Manage (Add/Remove) your personal blocked sites list.
*   **Data Management**: Options to "Clear Activity Logs" or "Factory Reset" all data.

---

## 💾 Storage & State Management

| Local State (Chrome Extension) | Size | Backend State (Python/Django) | Type |
| :--- | :--- | :--- | :--- |
| **`chrome.storage.local`** | ~5MB Limit | **`RAM` (Runtime)** | ~200MB |
| `blocked_sites`: List of user-blocked domains | JSON Array | `model.pkl`: The trained Brain | Binary Object |
| `whitelisted_sites`: Trusted domains | JSON Array | `vectorizer.pkl`: Word Processor | Binary Object |
| `phishing_history`: Logs of blocked attacks | Object List | `PHISHING_BLACKLIST`: Known bad URLs | Python Set |
| `protection_status`: Master Toggle | Boolean | `MALWARE_HASHES`: File Signatures | Python Set |
| `stats`: Counters (Ads, Phishing count) | Integer | | |

---

## 🛠️ File Structure

```text
Site_Guard/
├── README.md                # This Documentation
├── Run_SiteGuard.bat        # Quick Start Script
├── requirements.txt         # Python Dependencies
├── ai_cyber_ext_pro/        # 🧠 AI Backend (Django)
│   ├── core/                # Models & Logic
│   └── manage.py            # Server Manager
└── BULWARK/                 # 🛡️ Chrome Extension
    ├── manifest.json        # Config (Permissions)
    ├── background/          # Service Workers & Logic
    ├── dashboard/           # Analytics UI
    ├── popup/               # Quick Menu UI
    └── rules/               # AdBlock Static Rules
```

---

## 👨‍💻 Developer Notes
1.  **Localhost Whitelist**: To prevent infinite loops, the extension is hardcoded to **IGNORE** `127.0.0.1` and `localhost`.
2.  **CSP Compliance**: Inline scripts are banned. All logic is in external `.js` files.

---
**© 2026 Site Guard Project** | [SteevCode/sitegard-](https://github.com/SteevCode/sitegard-)
