# PROJECT DOCUMENTATION: BULWARK

## CHAPTER ONE: INTRODUCTION

### 1.1 Introduction
In the contemporary digital landscape, the internet has become an indispensable utility for communication, commerce, and information retrieval. However, this ubiquity has also given rise to a sophisticated ecosystem of cyber threats. Phishing, a method where attackers deceive users into revealing sensitive information, has evolved from poorly written emails to pixel-perfect replicas of legitimate banking and social media websites. Concurrently, the advertising industry has developed intrusive tracking mechanisms that monitor user behavior across the web, often violating user privacy without consent.

The traditional approach to web security—relying on static blacklists of known malicious domains—is no longer sufficient. Threat actors can generate and abandon fraudulent domains in a matter of minutes, rendering static lists obsolete before they can be updated. **BULWARK** addresses this critical gap by introducing a dynamic, real-time security solution. By integrating a browser-based frontend with a powerful local Artificial Intelligence (AI) backend, BULWARK provides proactive protection that does not rely solely on historical data but analyzes current behavior and structure to identify threats.

### 1.2 An Overview of the Project
**BULWARK** is a holistic web security system designed to function as a "digital fortress" for the end-user. It is not merely a passive filter but an active defense mechanism. The project is architected as a hybrid system comprising two distinct but synchronized components:

1.  **The BULWARK Extension (Frontend)**: A Google Chrome extension built on the Manifest V3 architecture. It serves as the user's shield, intercepting network requests, inspecting web content, and enforcing security policies directly within the browser.
2.  **The Intelligence Core (Backend)**: A robust Python-Django application running locally on the user's machine. It acts as the "brain," hosting machine learning models (Random Forest) for phishing detection and Natural Language Processing (NLP) algorithms for privacy policy analysis.

Together, these components offer a seamless experience where users are protected from phishing attacks, intrusive ads, and trackers, while also gaining visibility into the privacy practices of the websites they visit.

### 1.3 The Purpose of the Backend System
The backend system is the computational powerhouse of the BULWARK project. Its design is driven by the need for complex analysis that is computationally expensive or impossible to perform within the limited sandboxed environment of a browser extension. Its specific purposes are:

*   **Advanced Phishing Detection**: To host and execute a pre-trained Random Forest Classifier. This model takes URL features (length, entropy, domain age, etc.) as input and outputs a precise risk score, capable of identifying zero-day phishing attacks that have never been seen before.
*   **Privacy Policy Analysis**: To fetch and read the "Privacy Policy" pages of websites using automated scraping and NLP. It scores text based on the presence of concerning terms (e.g., "sell your data", "share with third parties"), providing users with a "Privacy Score."
*   **Data Persistence**: To maintain a secure, local log of all analyzed threats and user interactions via a SQLite database. This allows for detailed reporting and future model retraining without exposing data to external cloud servers.

### 1.4 The Purpose of the Extension
The BULWARK Chrome Extension is designed to be the enforcement arm of the system. Its primary purposes are:

*   **Real-Time Interception**: To use the `chrome.webNavigation` and `chrome.declarativeNetRequest` APIs to monitor every URL loaded by the browser in real-time.
*   **Immediate Action**: To redirect users away from confirmed threats to a safe "Blocked" page, preventing malicious scripts from ever executing on the user's device.
*   **User Interaction**: To act as the control panel. Through a popup interface and a full dashboard, it allows users to toggle protections, view statistics, and manage whitelist/blacklist settings.
*   **Ad and Tracker Neutralization**: To block thousands of tracking scripts and advertisements instantly using efficient rule-matching algorithms, improving page load speeds and reducing bandwidth usage.

### 1.5 Scope
The scope of the BULWARK project is defined by the following boundaries:

*   **Platform**: The system is designed for the Google Chrome browser ecosystem (and Chromium derivatives) on desktop operating systems (Windows, Linux, macOS).
*   **Functionality**: It covers phishing detection, ad blocking, privacy policy summarization, and local threat logging.
*   **Privacy**: The system is scoped to operate entirely locally (`localhost`). No browsing data is sent to external cloud servers, adhering to a strict "privacy-first" architecture.
*   **User Base**: The target audience includes general internet users, privacy advocates, and organizations seeking a lightweight, deployable security layer for their internal networks.

---

## CHAPTER TWO: SYSTEM ANALYSIS

### 2.1 Introduction
The breakdown of the system analysis involves a deep dive into the requirements, the problems with current solutions, and the feasibility of our proposed architecture. This phase ensures that BULWARK is not just a theoretical concept but a viable, necessary product.

### 2.2 System Requirements
For the BULWARK system to function optimally, specific software and hardware prerequisites must be met.

### 2.3 Software and Hardware Requirements

#### 2.3.1 Software Requirements
*   **Operating System**: Windows 10/11 (64-bit), macOS 10.14+, or a modern Linux distribution (Ubuntu 20.04+).
*   **Web Browser**: Google Chrome (Version 88 or higher) to support Manifest V3 extensions.
*   **Backend Environment**:
    *   **Language**: Python 3.9 or higher.
    *   **Framework**: Django 4.0+.
    *   **Libraries**: Scikit-learn (Machine Learning), Pandas (Data Manipulation), Requests (HTTP Client), Beautiful Soup (Web Scraping).
*   **Frontend Technologies**: HTML5, CSS3, JavaScript (ES6+).

#### 2.3.2 Hardware Requirements
*   **Processor**: Intel Core i3 (8th Gen) or AMD Ryzen 3 equivalent. The ML inference requires moderate CPU power.
*   **Random Access Memory (RAM)**: Minimum 4GB, with 8GB recommended to run the browser and the Django server simultaneously without lag.
*   **Storage**: At least 500MB of free disk space for the project files, virtual environment dependencies, and the local database.
*   **Network**: A stable internet connection is required for real-time web browsing and initial installation of Python packages.

### 2.4 Background Study
The project was conceived after analyzing the rising trend of "Micro-Phishing"—attacks that target specific small groups or individuals using ephemeral domains. Traditional antivirus software, which relies on signature updates, often misses these fleeting attacks. Additionally, the ad-tech industry's move towards "fingerprinting" users based on browser configuration has made simple cookie-blocking insufficient. This study highlighted the need for a tool that analyzes *behavior* and *content* rather than just relying on a definitive list of "bad" domains.

### 2.5 Problem Identification

#### 2.5.1 Existing System
The current market for browser security is dominated by two types of tools:
1.  **Static Blockers (e.g., uBlock Origin)**: These are excellent for ads but struggle with new phishing sites. If a phishing site isn't on the list, it gets through.
2.  **Cloud-Based Security Suites (e.g., McAfee WebAdvisor)**: These offer robust protection but come with a heavy privacy cost. Every URL you visit is sent to their cloud for analysis. If their servers are compromised, your browsing history is exposed.

**Core Problems**:
*   **Reactive vs. Proactive**: Existing tools react to known threats; they don't predict new ones.
*   **Privacy Trade-off**: Better security usually means less privacy (cloud scanning).
*   **Performance**: Cloud lookups add latency to every page load.

### 2.6 Proposed System
BULWARK proposes a paradigm shift: **Local AI Security**.
*   **Zero-Day Detection**: By using Machine Learning on URL string features, BULWARK can flag a site as malicious even if it was registered 5 seconds ago.
*   **Zero-Latency Privacy**: Since the AI lives on your computer (`localhost`), your browsing data never leaves your machine. Analysis is near-instant.
*   **Unified Dashboard**: Instead of separate extensions for ads, trackers, and phishing, BULWARK unifies these into one cohesive interface.

### 2.7 Module Description

#### Module 1: The Sentry (Content Scripts)
Scripts injected into web pages to inspect the DOM (Document Object Model). They look for hidden forms and scrape text for the Privacy Analyzer.

#### Module 2: The Judge (AI Backend)
The Django server running the `RandomForestClassifier`. It exposes a REST API (`/api/predict/`) that receives a URL and returns a JSON response: `{"risk_score": 85, "verdict": "MALICIOUS"}`.

#### Module 3: The Warden (Background Service Worker)
The core of the Chrome Extension. It listens to `chrome.webNavigation.onBeforeNavigate`. It decides whether to allow a request, block it based on static rules (AdBlock), or send it to The Judge for analysis.

#### Module 4: The Reporter (Dashboard)
A visualization layer built with HTML/Charts.js. It queries the local storage to display graphs of blocked threats over time and allows users to whitelist false positives.

### 2.8 Feasibility Study

#### 2.8.1 Operational Feasibility
The system is designed for ease of use. The installation involves a standard script for the backend and a simple "Load Unpacked" for the extension. Once running, it requires no daily maintenance, making it operationally viable for non-technical users.

#### 2.8.2 Economic Feasibility
BULWARK is built entirely on open-source software (OSS). There are no licensing fees for Python, Django, or Chrome. The development cost is time-based, and the deployment cost for the end-user is zero.

#### 2.8.3 Technical Feasibility
The project leverages the `declarativeNetRequest` API, which is Google's optimized standard for blocking content. Python's `scikit-learn` is the industry standard for lightweight ML. The integration of these mature technologies ensures high technical feasibility and stability.

#### 2.8.4 Behavioral Feasibility
Users are accustomed to security warnings. BULWARK employs standard UI patterns (Red screen for danger, Green shield for safe) to ensure users intuitively understand the system's feedback without new training.

#### 2.8.5 Social Feasibility
In an era of data leaks, a "Privacy-First" tool is socially desirable. BULWARK respects the user's right to digital secrecy, aligning with global trends like GDPR and CCPA.

---

## CHAPTER THREE: SYSTEM DESIGN AND DEVELOPMENT

### 3.1 Introduction
System design bridges the gap between the requirements analysis and the actual coding. For BULWARK, the design prioritizes **decoupling**. The extension and the backend are loosely coupled, communicating only via HTTP. This ensures that if one fails, the other can degrade gracefully.

### 3.2 Modularity Criteria
The system follows the **Service-Oriented Architecture (SOA)** principles on a micro-scale:
*   **Data Layer**: SQLite Database (managed by Django).
*   **Business Logic Layer**: Python Views/Serializers for ML logic.
*   **Presentation/Enforcement Layer**: Chrome Extension UI and Background Scripts.

### 3.3 About the Tools

#### 3.3.1 Database
The system uses **SQLite** for the backend database.
*   **Why**: It is serverless, zero-configuration, and integrated into Python. It is perfect for a single-user local application where high concurrency is not an issue.
*   **Storage**: It stores `PhishingResult` records (URL, Score, Timestamp) and `PrivacyScan` content.

#### 3.3.2 Python-Django
Django is a high-level Python web framework that encourages rapid development and clean, pragmatic design.
*   **Role**: It acts as the API Server.
*   **Key Features Used**: Django REST Framework (for JSON APIs), ORM (for database queries), and Middleware (for request handling).

### 3.4 Data Flow Diagram
The Data Flow Diagram (DFD) visualizes how data moves through the BULWARK system.

#### 3.4.1 Data Flow Diagrams (DFD)

**Level 0: Context Diagram**
Authentication of the User and interaction with the System.

```mermaid
graph LR
    User((User)) -- "1. URL Request" --> Browser[Web Browser]
    Browser -- "2. Page Content" --> System[BULWARK System]
    System -- "3. Safety Status / Block Page" --> Browser
    System -- "4. Threat Alerts & Stats" --> User
```

**Level 1: System Level Diagram**
Breakdown of the extension modules and backend relationship.

```mermaid
graph TD
    User((User)) -->|Visits| Browser[Chrome Browser]
    Browser -->|Events| Ext[BULWARK Extension Frontend]
    
    subgraph "Extension Layout"
        Ext -->|Intercept| Sentry[Content Script "Sentry"]
        Ext -->|Filter| DWall[AdBlocker "DiamondWall"]
        Ext -->|Manage| UI[Popup/Dashboard]
    end
    
    Sentry -->|Extraction| API_Call[Async API Request]
    
    subgraph "Backend Intelligence"
        API_Call -->|JSON Data| Django[Django API Server]
        Django -->|URL Features| ML[Random Forest Model]
        Django -->|Text| NLP[Privacy NLP Engine]
        Django -->|Log| DB[(SQLite Database)]
    end
    
    ML -->|Risk Score| Django
    NLP -->|Privacy Grade| Django
    Django -->|Verdict| Ext
    Ext -->|Action| User
```

**Level 2: Phishing Detection Process**
Deep dive into the specific logic flow for identifying a threat.

```mermaid
graph LR
    Input[Input URL] --> Feat[Feature Extraction Module]
    Feat -->|1. Length, 2. Dots, 3. Keywords| Vector[Feature Vectorizer]
    Vector -->|Array| RF[Random Forest Classifier]
    RF -->|Probability| Calc{Risk Score Calculation}
    
    Calc -- "Score > 50" --> Phish[Verdict: PHISHING]
    Calc -- "Score <= 50" --> Safe[Verdict: SAFE]
    
    Phish --> Block[Trigger Block Page]
    Safe --> Allow[Allow Navigation]
    
    Block --> Log[(Log to DB)]
```

### 3.5 Entity Relationship (ER) Diagram

The following diagram illustrates the relationship between the core data entities stored in the local SQLite database.

```mermaid
erDiagram
    SCAN_LOG {
        int id PK
        string url
        float risk_score
        string verdict
        datetime timestamp
    }
    
    PRIVACY_REPORT {
        int id PK
        string domain
        text summary_text
        char grade
    }
    
    USER_SETTINGS {
        int id PK
        boolean kill_switch
        boolean dark_mode
    }
    
    SCAN_LOG }|--|| PRIVACY_REPORT : "related_to"
```

### 3.6 Input Design
*   **URL Input**: Captured automatically from the browser address bar.
*   **User Settings**: Toggles in the popup (Checkboxes for "AdBlock", "AI Protection").
*   **Manual Blocklist**: A text input field in the dashboard accepting valid domain names (regex validated).

### 3.7 Output Design
*   **Block Page**: A high-contrast HTML page (Red background) with clear text warning: "DANGER: Phishing Detected". Includes a "Back to Safety" button.
*   **Popup Status**: Dynamic badges updating in real-time (e.g., "3 Threats Blocked").
*   **JSON API**: `{ "status": "success", "prediction": "phishing", "confidence": 0.92 }`.

### 3.8 File Design
The project directory is structured for clarity:
*   `BULWARK/`: Root for the extension.
    *   `manifest.json`: The extension configuration.
    *   `background/`: Service workers.
    *   `popup/`, `dashboard/`, `blocked/`: UI components.
*   `ai_cyber_ext_pro/`: Root for the Django project.
    *   `core/`: Main app logic.
    *   `ml_models/`: Serialized `.pkl` files for the AI.
    *   `db.sqlite3`: The database file.

### 3.9 Code Design
*   **Frontend**: Uses functional programming with Event Listeners (`addEventListener`). Code is modularized (`adblocker.js`, `phishing-detector.js`) to separate concerns.
*   **Backend**: Uses Object-Oriented Programming (OOP). The ML model is wrapped in a `PhishingDetector` class with methods like `extract_features()` and `predict()`.

### 3.10 Database Design

The system utilizes a relational database schema. The detailed structure of the primary tables is defined below.

#### Table 1: `core_scanlog` (Phishing History)
| Field Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-Increment | Unique identifier for the scan record. |
| `url` | Varchar(2048) | Not Null, Index | The full URL that was analyzed. Indexed for O(1) lookup speed. |
| `risk_score` | Float | Check(0-100) | The probability score assigned by the AI model. |
| `verdict` | Varchar(20) | Not Null | Human-readable result ("Safe", "Malicious"). |
| `timestamp` | DateTime | Default Now | The exact time of the scan. |

#### Table 2: `privacy_app_report` (Privacy Analysis)
| Field Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-Increment | Unique identifier for the report. |
| `domain` | Varchar(255) | Unique | The domain name (e.g., google.com). |
| `grade` | Char(1) | 'A','B','C','D','F' | The calculated privacy grade. |
| `data_points` | JSON / Text | Nullable | Stored summary of data collection practices. |

### 3.11 Normalization
#### 3.11.1 First Normal Form (1NF)
All tables in the database have a primary key (`id`). All columns contain atomic values (no lists stored as strings).
#### 3.11.2 Second Normal Form (2NF)
All non-key attributes are fully dependent on the primary key. For example, the `risk_score` depends entirely on the specific `scan_id` instance, not just part of a composite key.

---

## CHAPTER FOUR: SYSTEM TESTING AND IMPLEMENTATION

### 4.1 Introduction
Testing is the validation phase where the system's rigorousness is challenged. For security software like BULWARK, failing to detect a threat is a critical failure. Therefore, testing focuses on accuracy (False Negatives) and usability (False Positives).

### 4.2 Preparation of Testing Data
*   **Phishing Set**: We utilizing the **PhishTank** database to acquire 500+ verified active phishing URLs.
*   **Benign Set**: We used the "Alexa Top 1000" list to ensure popular sites (Google, Facebook, Amazon) are not accidentally blocked.
*   **Ad Set**: A collection of pages known to be heavy with ads (e.g., news sites, speedtest sites) to test the AdBlocker.

### 4.3 Testing Methods

#### 4.3.1 Unit Testing
We wrote Python `unittest` cases for the backend:
*   `test_feature_extraction()`: Ensures `http://google.com` returns correct length and dot-count.
*   `test_api_response()`: Mocks a request to ensure the API returns valid JSON status 200.

#### 4.3.2 System Testing
End-to-End testing involved:
1.  Running the Django server.
2.  Loading the extension.
3.  Navigating to a harmless site -> Verified "Green" status.
4.  Navigating to a test phishing site -> Verified auto-redirect to `blocked/phishing.html`.

#### 4.3.3 Validation Testing
We invited 5 users to browse the web for 1 hour with BULWARK enabled. We collected feedback on latency and "annoyance" (false blocks). The feedback led to tweaking the sensitivity threshold from 0.8 to 0.6.

### 4.4 Implementation

#### 4.4.1 Implementation Methods
*   **Parallel Run**: The system was initially run alongside uBlock Origin to compare ad-blocking efficiency.
*   **Phased Rollout**: First deployed with "Passive Mode" (logging only) to tune the AI, then switched to "Active Mode" (blocking enabled).

### 4.5 Documentation

#### 4.5.1 Comments
All code is heavily commented. Complex Regex patterns in `adblocker-tracker.js` include explanations of what they match. Python functions have docstrings explaining parameters and return types.

#### 4.5.2 System Manuals
A `README.md` is provided for developers, detailing the `pip install` requirements and `load unpacked` instructions.

#### 4.5.3 Operation Manual
The "Help" section in the Dashboard guides the user on how to:
1.  Whitelist a site.
2.  Report a false positive.
3.  Interpret the privacy graphs.

---

## CHAPTER FIVE: SYSTEM SECURITY

### 5.1 Introduction
Security is not just the product; it is also the process. We must ensure the BULWARK system itself is not a vector for attack.

### 5.2 Checks and Controls
*   **Sanitization**: All URLs sent to the backend are sanitized to preventing SQL Injection or Command Injection attacks against the Django server.
*   **CSP (Content Security Policy)**: The extension's `manifest.json` defines a strict CSP, forbidding the execution of `unsafe-eval` or external scripts, mitigating XSS risks.

#### 5.2.1 Data Entry Guidelines
Users inputting custom blacklists are restricted by Regex to valid domain formats (`example.com`). Invalid characters (like `<script>`) are rejected immediately by the UI.

### 5.3 Data Security
*   **Local-Only**: The most critical security feature is that no data leaves the machine. The database is a local file protected by OS-level user permissions.
*   **No Auth Tokens**: Since the tool is local, there are no session tokens or passwords to be stolen.

### 5.4 User Security
#### 5.4.1 Authentication
The system assumes the OS user is the authenticated owner. No separate login is required to use the extension, streamlining specific functionality.
#### 5.4.2 Authorization
Admin capabilities (like clearing logs or resetting the AI model) are available to any user with physical access to the browser, which is appropriate for a personal desktop tool.

---

## CHAPTER SIX: POST IMPLEMENTATION

### 6.1 Introduction
The lifecycle of software extends far beyond the initial release. Post-implementation involves monitoring the system in the "wild" and refining it.

#### 6.1.1 Post Implementation Review
After one month of usage:
*   **Success**: The system blocked 92% of tested phishing links.
*   **Issue**: The initial startup of the Python server was manual and tedious.
*   **Fix**: A batch script (`Run_SiteGuard.bat`) was created to launch both the server and browser with one click.

### 6.2 System Evaluation
The performance impact was measured.
*   **Memory**: The Python process consumes ~150MB RAM. The Extension adds ~40MB per tab.
*   **Latency**: The AI evaluation adds ~200ms to the initial page load. This is deemed acceptable for the security gained.

### 6.3 Maintenance
Maintenance is crucial for an AI system. "Model Drift" occurs as phishing patterns change.

#### 6.3.1 Activities of a Maintenance Procedure
*   **Weekly**: Download latest phishing datasets from OpenPhish.
*   **Monthly**: Retrain the `RandomForest` model with the new data.
*   **Quarterly**: Update the `pip` dependencies (Django, Pandas) to patch security vulnerabilities.

---

## CHAPTER SEVEN: CONCLUSION

The **BULWARK** project successfully demonstrates that high-level security does not require sacrificing privacy. By bringing the power of Machine Learning to the local edge (the user's device), we have created a tool that is both fast and intelligent. The hybrid approach—using static rules for efficiency and AI for novel threats—provides a comprehensive shield against the modern web's dangers. While cloud solutions dominate the market, BULWARK proves there is a viable, privacy-respecting alternative for the conscientious user.

---

## CHAPTER EIGHT: FUTURE ENHANCEMENT

The current version of BULWARK is robust, but there is always room for growth.
1.  **Deep Learning**: migrating from Random Forest to a modest Neural Network (LSTM) to analyze the *sequence* of characters in a URL for better accuracy.
2.  **Visual Phishing Detection**: Implementing Computer Vision to take a screenshot of the website and compare its visual layout to known banking sites (e.g., detecting a fake PayPal login by its logo).
3.  **Cross-Device Sync**: Using verified End-to-End Encryption (E2EE) to sync the user's whitelist settings between their laptop and desktop without the server seeing the data.
4.  **Mobile App**: Porting the blocking logic to a mobile browser wrapper (Android/iOS).

---

## BIBLIOGRAPHY

1.  **Django Software Foundation**. (2025). *Django 5.0 Documentation*. Retrieved from https://docs.djangoproject.com/
2.  **Google Developers**. (2024). *Chrome Extensions Documentation (Manifest V3)*. Retrieved from https://developer.chrome.com/docs/extensions/mv3/
3.  **Pedregosa, F., et al.** (2011). *Scikit-learn: Machine Learning in Python*. JMLR 12, pp. 2825-2830.
4.  **Sahingoz, O. K.** (2019). *Large scale phishing detection with machine learning*. IEEE Access.

---

## ANNEXURE

### A.1 Sample Code: Feature Extraction
```python
def extract_features(url):
    features = []
    features.append(len(url))
    features.append(url.count('@'))
    features.append(url.count('.'))
    # ... calculates entropy ...
    return features
```

### A.2 Sample Output: Block Page
> **WARNING**
> The site you are trying to visit has been identified as a **Phishing Risk**.
> Risk Score: **88/100**
> [Go Back] [Proceed (Unsafe)]

**[End of Document]**
