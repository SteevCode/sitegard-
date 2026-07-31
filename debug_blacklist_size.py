
import os
import sys

# Add the project root to sys.path so we can import 'ai_cyber_ext_pro.core.blacklist'
project_root = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard"
sys.path.append(project_root)

try:
    from ai_cyber_ext_pro.core.blacklist import PHISHING_BLACKLIST
    print(f"Total loaded URLs: {len(PHISHING_BLACKLIST)}")
    
    # Check for a specific URL from the 'extra files' if known, or just print a sample
    # Let's check bitcoinyukle.cc since we just added it manually, but we also want to know if CSV loaded.
    
    csv_url_sample = "http://wzlink.cc/" # From lines 46 in blacklist.py views (actually that was manual list)
    # Let's check a random one or just rely on the count. 
    # If the CSV is loaded, the count should be huge (thousands/millions).
    # If it's small (hundreds), the files aren't loading.
    
    print("PHISHING_BLACKLIST size:", len(PHISHING_BLACKLIST))

    if len(PHISHING_BLACKLIST) > 5000:
        print("SUCCESS: Large dataset loaded.")
    else:
        print("WARNING: Dataset size is small. External files might not be loaded.")

except ImportError as e:
    print(f"ImportError: {e}")
except Exception as e:
    print(f"Error: {e}")
