
import os

def apply_rules():
    js_path = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard\BULWARK\background\adblocker-tracker.js"
    rules_path = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard\rules_snippet.js"
    
    with open(js_path, 'r', encoding='utf-8') as f:
        js_content = f.read()
        
    with open(rules_path, 'r', encoding='utf-8') as f:
        new_rules_content = f.read().strip()
        
    # Find start and end of MALWARE_RULES array
    start_marker = "const MALWARE_RULES = ["
    end_marker = "];"
    
    start_idx = js_content.find(start_marker)
    if start_idx == -1:
        print("Error: Could not find MALWARE_RULES start")
        return

    # Find the closing bracket AFTER the start (accounting for nested structures if any, though here it's simple)
    # We look for the next "];" after start_marker
    # However, since other arrays exist, we must be careful.
    # The view showed it ends before "const EMAIL_RULES" or "// 9) EMAIL TRACKING"
    
    # Let's search for the start of the NEXT section or the closing bracket
    # A safe bet is finding "const EMAIL_RULES" and looking backwards for "];"
    
    next_section_idx = js_content.find("const EMAIL_RULES", start_idx)
    if next_section_idx == -1:
        # Fallback: just look for the next ];
        end_idx = js_content.find(end_marker, start_idx) + len(end_marker)
    else:
        # Find the last "];" before the next section
        end_idx = js_content.rfind(end_marker, start_idx, next_section_idx) + len(end_marker)
        
    if end_idx == -1 or end_idx <= start_idx:
        print("Error: Could not find MALWARE_RULES end")
        return
        
    print(f"Replacing content from index {start_idx} to {end_idx}")
    
    # Construct new content
    new_content = js_content[:start_idx] + new_rules_content + js_content[end_idx:]
    
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
        
    print("Successfully updated adblocker-tracker.js")

if __name__ == "__main__":
    apply_rules()
