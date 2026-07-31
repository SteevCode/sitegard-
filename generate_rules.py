
import os
import re

def normalize_url(url):
    """Clean up URL to be consistent with blacklist format"""
    return url.strip()

def update_blacklist():
    # Paths
    base_dir = os.path.dirname(os.path.abspath(__file__))
    input_file = os.path.join(base_dir, "backup-legacy", "list url.txt")
    target_js_file = os.path.join(base_dir, "BULWARK", "background", "phishing-blacklist.js")

    if not os.path.exists(input_file):
        print(f"Error: Input file not found at {input_file}")
        return

    if not os.path.exists(target_js_file):
        print(f"Error: Target JS file not found at {target_js_file}")
        return

    # 1. Read new URLs
    new_urls = set()
    print(f"Reading new URLs from {input_file}...")
    with open(input_file, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            line = line.strip()
            if not line or "Dateadded" in line or "Malware URL" in line:
                continue
            
            # Extract URL pattern
            # If line is just a URL, use it
            # If CSV, might need splitting (but specific file seems to be just URLs)
            match = re.search(r'(https?://[^\s,]+)', line)
            if match:
                url = match.group(1)
                new_urls.add(url)
            elif line.startswith('http'):
                 new_urls.add(line)

    print(f"Found {len(new_urls)} unique new URLs.")

    # 2. Read existing JS file
    print(f"Reading existing blacklist from {target_js_file}...")
    with open(target_js_file, 'r', encoding='utf-8') as f:
        content = f.read()

    # 3. Extract existing array content
    # We look for export const PHISHING_BLACKLIST = [ ... ];
    start_marker = "export const PHISHING_BLACKLIST = ["
    end_marker = "];"
    
    start_idx = content.find(start_marker)
    if start_idx == -1:
        print("Error: Could not find PHISHING_BLACKLIST array start")
        return

    # Find the end of the array
    # We'll search for the last ]; in the file or rely on bracket balancing if needed
    # But for this file structure, finding the first ]; after start_marker is risky if strings contain it
    # However, usually it's at the end of the file or block.
    # formatting is usually:
    # ...
    # ];
    #
    
    # Let's try to parse the content between [ and ] 
    array_start = start_idx + len(start_marker)
    end_idx = content.rfind(end_marker)
    
    if end_idx == -1:
        print("Error: Could not find PHISHING_BLACKLIST array end")
        return

    existing_array_content = content[array_start:end_idx]
    
    # Parse existing URLs (rough parsing to avoid ast)
    # We assume they are double quoted or single quoted strings, comma separated
    existing_urls = set()
    for match in re.finditer(r'["\'](https?://[^"\']+)["\']', existing_array_content):
        existing_urls.add(match.group(1))
        
    print(f"Found {len(existing_urls)} existing URLs.")

    # 4. Merge
    all_urls = existing_urls.union(new_urls)
    print(f"Total URLs after merge: {len(all_urls)}")
    
    # 5. Reconstruct file
    # We sort them for neatness
    sorted_urls = sorted(list(all_urls))
    
    new_array_content = "\n"
    for url in sorted_urls:
         new_array_content += f'    "{url}",\n'
    
    # Reassemble
    final_content = content[:array_start] + new_array_content + content[end_idx:]
    
    # 6. Write back
    with open(target_js_file, 'w', encoding='utf-8') as f:
        f.write(final_content)
        
    print("Successfully updated phishing-blacklist.js")

if __name__ == "__main__":
    update_blacklist()
