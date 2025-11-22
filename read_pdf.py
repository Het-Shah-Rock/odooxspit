import pypdf
import sys

sys.stdout.reconfigure(encoding='utf-8')

try:
    reader = pypdf.PdfReader("document.pdf")
    text = ""
    for page in reader.pages:
        text += page.extract_text() + "\n"
    print(text)
except Exception as e:
    print(f"Error reading PDF: {e}")
