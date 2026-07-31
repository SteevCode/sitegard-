import os
import re
import csv

def extract_urls_from_text(text):
    return re.findall(r'https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+[^\s]*', text)

def main():
    base_dir = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard"
    output_file = os.path.join(base_dir, "all_blocked_urls.txt")
    
    unique_urls = set()

    # 1. list url.txt
    list_url_path = os.path.join(base_dir, "list url.txt")
    if os.path.exists(list_url_path):
        try:
            with open(list_url_path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
                urls = extract_urls_from_text(content)
                unique_urls.update(urls)
                print(f"Added {len(urls)} URLs from list url.txt")
        except Exception as e:
            print(f"Error reading list url.txt: {e}")

    # 2. ai_cyber_ext_pro/core/blacklist.py (Manual Blacklist)
    blacklist_py_path = os.path.join(base_dir, "ai_cyber_ext_pro", "core", "blacklist.py")
    if os.path.exists(blacklist_py_path):
        try:
            with open(blacklist_py_path, 'r', encoding='utf-8') as f:
                content = f.read()
                # Simple extraction of strings that look like URLs inside the MANUAL_BLACKLIST set definition
                # We can just extract all URLs found in the file, which covers the set and imports
                urls = extract_urls_from_text(content)
                unique_urls.update(urls) 
                print(f"Added {len(urls)} URLs from blacklist.py")
        except Exception as e:
            print(f"Error reading blacklist.py: {e}")

    # 3. ai_cyber_ext_pro/blocked_urls.txt
    blocked_urls_path = os.path.join(base_dir, "ai_cyber_ext_pro", "blocked_urls.txt")
    if os.path.exists(blocked_urls_path):
        try:
            with open(blocked_urls_path, 'r', encoding='utf-8') as f:
                content = f.read()
                urls = extract_urls_from_text(content)
                unique_urls.update(urls)
                print(f"Added {len(urls)} URLs from blocked_urls.txt")
        except Exception as e:
            print(f"Error reading blocked_urls.txt: {e}")

    # 4. phishing_site_urls.csv (Only if it exists)
    csv_path = os.path.join(base_dir, "phishing_site_urls.csv")
    if os.path.exists(csv_path):
        try:
            # Check size to avoid memory issues if massive, but for now we read streaming
            count = 0
            with open(csv_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.reader(f)
                next(reader, None) # header
                for row in reader:
                    if row:
                        url = row[0].strip()
                        # If label is 'bad' (based on blacklist.py logic)
                        if len(row) > 1 and row[1].strip() == 'bad':
                             unique_urls.add(url)
                             count += 1
                        # If no label, assume bad? Or just add all? Let's check logic.
                        # blacklist.py checks for label == 'bad'. We stick to that.
            print(f"Added {count} URLs from phishing_site_urls.csv")
        except Exception as e:
            print(f"Error reading CSV: {e}")

    # Write output
    try:
        with open(output_file, 'w', encoding='utf-8') as f:
            for url in sorted(unique_urls):
                f.write(url + "\n")
        print(f"Successfully wrote {len(unique_urls)} unique URLs to {output_file}")
    except Exception as e:
        print(f"Error writing output: {e}")

if __name__ == "__main__":
    main()
