
input_file = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard\temp_urls.txt"
output_file = r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard\formatted_urls.txt"

visited = set()

with open(input_file, "r") as f:
    lines = f.readlines()

formatted_lines = []
for line in lines:
    url = line.strip()
    if url and url not in visited:
        visited.add(url)
        formatted_lines.append(f'    "{url}",')

with open(output_file, "w") as f:
    f.write("\n".join(formatted_lines))

print(f"Processed {len(formatted_lines)} URLs.")
