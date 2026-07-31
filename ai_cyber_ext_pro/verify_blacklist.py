import requests
import json
import urllib.parse
import sys

# Try to handle potential connection errors gracefully
try:
    API_URL = "http://127.0.0.1:8000/api/predict-risk/"

    # 1. New URLs provided by user
    new_blacklist_urls = [
        "https://bancolombiaprestamosonline.zeabur.app/",
        "https://wgdxf.vip/",
        "https://allegrolokalnie.pl-smart8124122.cfd/",
        "https://www.facebook-login-page-clone-gamma.vercel.app/",
        "http://theforgecalculator.info/",
        "http://pub-1d766f54f60f4b1cb76860717d399ced.r2.dev/",
        "https://gemini-lxiogin.gitbook.io/",
        "https://parking-pcnst.vip/i",
        "https://httpss-roblox.co/users/1937185965/profile",
        "https://parking-pcnsq.vip/i",
        "https://web3.pancake.run/info/infinity",
    ]

    # 2. Sample from list url.txt (assuming it's loaded)
    file_list_samples = [
        "http://110.36.0.116:37704/bin.sh", 
        "http://113.229.109.46:45288/bin.sh"
    ]

    all_urls = new_blacklist_urls + file_list_samples

    print(f"Testing {len(all_urls)} specific URLs...")
    print("-" * 60)
    print(f"{'URL':<50} | {'Action':<10} | {'Score'}")
    print("-" * 60)

    passed = 0
    failed = 0

    for url in all_urls:
        try:
            response = requests.get(API_URL, params={"url": url}, timeout=5)
            if response.status_code == 200:
                data = response.json()
                action = data.get("action", "N/A")
                score = data.get("risk_score", 0)
                
                status = "PASS" if action == "block" and score == 100 else "FAIL"
                if status == "PASS":
                    passed += 1
                else:
                    failed += 1
                    
                print(f"{url[:47]+'...' if len(url)>47 else url:<50} | {action:<10} | {score} ({status})")
            else:
                print(f"{url:<50} | ERROR {response.status_code}")
                failed += 1
        except Exception as e:
            print(f"{url:<50} | EXCEPTION: {e}")
            failed += 1

    print("-" * 60)
    print(f"Passed: {passed} | Failed: {failed}")
    if failed == 0:
        print("SUCCESS: All tested URLs are blocked.")
    else:
        print("FAILURE: Some URLs were not blocked. Ensure server is running.")

except Exception as main_e:
    print(f"Critical Error: {main_e}")
