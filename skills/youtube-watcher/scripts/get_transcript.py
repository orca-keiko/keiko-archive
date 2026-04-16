#!/usr/bin/env python3
"""
Fetch YouTube transcript using yt-dlp with Node.js runtime.
If this fails due to bot protection, use the browser tool as fallback.
"""
import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

def clean_vtt(content: str) -> str:
    """
    Clean WebVTT content to plain text.
    Removes headers, timestamps, and duplicate lines.
    """
    lines = content.splitlines()
    text_lines = []
    
    timestamp_pattern = re.compile(r'\d{2}:\d{2}:\d{2}\.\d{3}\s-->\s\d{2}:\d{2}:\d{2}\.\d{3}')
    
    for line in lines:
        line = line.strip()
        if not line or line == 'WEBVTT' or line.isdigit():
            continue
        if timestamp_pattern.match(line):
            continue
        if line.startswith('NOTE') or line.startswith('STYLE'):
            continue
        if text_lines and text_lines[-1] == line:
            continue
        line = re.sub(r'<[^>]+>', '', line)
        text_lines.append(line)
        
    return '\n'.join(text_lines)

def get_transcript(url: str):
    with tempfile.TemporaryDirectory() as temp_dir:
        cmd = [
            "yt-dlp",
            "--js-runtimes", "node:/usr/bin/node",
            "--write-subs",
            "--write-auto-subs",
            "--skip-download",
            "--sub-lang", "en",
            "--output", "subs",
            url
        ]
        
        try:
            result = subprocess.run(cmd, cwd=temp_dir, capture_output=True)
            if result.returncode != 0:
                error_msg = result.stderr.decode()
                if "bot" in error_msg.lower() or "sign in" in error_msg.lower():
                    print("ERROR: YouTube bot protection triggered.", file=sys.stderr)
                    print("FALLBACK: Use the browser tool to extract transcript:", file=sys.stderr)
                    print('  browser open "' + url + '"', file=sys.stderr)
                    print("Then navigate to the transcript panel and extract text.", file=sys.stderr)
                    sys.exit(2)  # Exit code 2 = use fallback
                print(f"Error running yt-dlp: {error_msg}", file=sys.stderr)
                sys.exit(1)
        except FileNotFoundError:
            print("Error: yt-dlp not found. Please install it.", file=sys.stderr)
            sys.exit(1)

        temp_path = Path(temp_dir)
        vtt_files = list(temp_path.glob("*.vtt"))
        
        if not vtt_files:
            print("No subtitles found for this video.", file=sys.stderr)
            sys.exit(1)
            
        vtt_file = vtt_files[0]
        content = vtt_file.read_text(encoding='utf-8')
        clean_text = clean_vtt(content)
        print(clean_text)

def main():
    parser = argparse.ArgumentParser(description="Fetch YouTube transcript.")
    parser.add_argument("url", help="YouTube video URL")
    args = parser.parse_args()
    get_transcript(args.url)

if __name__ == "__main__":
    main()
