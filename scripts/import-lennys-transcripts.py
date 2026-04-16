#!/usr/bin/env python3
"""
Lenny's Podcast Transcript Importer

Processes new transcript files dropped into the inbox directory.
Run manually or via cron weekly.

Usage:
  python3 import-lennys-transcripts.py [path-to-zip-or-directory]
  
If no path provided, checks INBOX_DIR for new files.
"""

import os
import sys
import json
import zipfile
import shutil
from datetime import datetime
from pathlib import Path

# Config
WORKSPACE_DIR = Path('/home/keiko/.openclaw/workspace')
KNOWLEDGE_DIR = WORKSPACE_DIR / 'knowledge' / 'lennys-podcast'
TRANSCRIPTS_DIR = KNOWLEDGE_DIR / 'transcripts'
INDEX_FILE = KNOWLEDGE_DIR / 'index.json'
INBOX_DIR = WORKSPACE_DIR / 'knowledge' / 'lennys-podcast-inbox'
LOG_FILE = KNOWLEDGE_DIR / 'import.log'

def log(message):
    timestamp = datetime.now().isoformat()
    line = f"[{timestamp}] {message}"
    print(line)
    with open(LOG_FILE, 'a') as f:
        f.write(line + '\n')

def load_index():
    try:
        with open(INDEX_FILE) as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []

def save_index(index):
    with open(INDEX_FILE, 'w') as f:
        json.dump(index, f, indent=2)

def parse_filename(filename):
    """Parse YYYYMMDD - Guest Name - Title.txt format"""
    name_no_ext = filename.replace('.txt', '')
    parts = name_no_ext.split(' - ', 2)
    
    date_str = parts[0].strip() if len(parts) >= 1 else ''
    guest = parts[1].strip() if len(parts) >= 2 else ''
    title = parts[2].strip() if len(parts) >= 3 else name_no_ext
    
    # Parse date
    date_iso = ''
    year = 0
    try:
        if len(date_str) == 8 and date_str.isdigit():
            date_obj = datetime.strptime(date_str, '%Y%m%d')
            date_iso = date_obj.strftime('%Y-%m-%d')
            year = date_obj.year
    except ValueError:
        pass
    
    return date_iso, year, guest, title

def process_transcript_file(source_path, index):
    """Process a single transcript file"""
    filename = os.path.basename(source_path)
    
    # Skip if already in index
    existing = next((e for e in index if e['filename'] == filename), None)
    if existing:
        return {'skipped': True, 'reason': 'Already exists', 'entry': existing}
    
    # Read content for word count
    with open(source_path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    
    word_count = len(content.split())
    size_bytes = os.path.getsize(source_path)
    
    # Parse metadata
    date_iso, year, guest, title = parse_filename(filename)
    
    entry = {
        'date': date_iso,
        'year': year,
        'guest': guest,
        'title': title,
        'filename': filename,
        'size_bytes': size_bytes,
        'word_count': word_count,
        'imported_at': datetime.now().isoformat()
    }
    
    # Copy to transcripts dir
    dest_path = TRANSCRIPTS_DIR / filename
    shutil.copy2(source_path, dest_path)
    
    return {'skipped': False, 'entry': entry}

def process_zip_file(zip_path, index):
    """Process a zip file containing transcripts"""
    added = []
    skipped = []
    errors = []
    
    with zipfile.ZipFile(zip_path, 'r') as zf:
        for name in zf.namelist():
            # Skip directories and macOS metadata
            if name.endswith('/') or '__MACOSX' in name:
                continue
            if not name.endswith('.txt'):
                continue
            
            filename = os.path.basename(name)
            
            try:
                # Extract to temp
                temp_path = f'/tmp/lenny-import-{datetime.now().timestamp()}-{filename}'
                with open(temp_path, 'wb') as f:
                    f.write(zf.read(name))
                
                # Process
                result = process_transcript_file(temp_path, index)
                
                if result['skipped']:
                    skipped.append({'filename': filename, 'reason': result['reason']})
                else:
                    added.append(result['entry'])
                    index.append(result['entry'])
                
                # Cleanup
                os.unlink(temp_path)
                
            except Exception as e:
                errors.append({'filename': filename, 'error': str(e)})
    
    return {'added': added, 'skipped': skipped, 'errors': errors}

def check_inbox():
    """Check inbox directory for new files"""
    log('Checking inbox for new transcripts...')
    
    # Ensure directories exist
    TRANSCRIPTS_DIR.mkdir(parents=True, exist_ok=True)
    INBOX_DIR.mkdir(parents=True, exist_ok=True)
    
    index = load_index()
    inbox_files = list(INBOX_DIR.iterdir())
    
    total_added = 0
    total_skipped = 0
    
    for file_path in inbox_files:
        if not file_path.is_file():
            continue
        
        filename = file_path.name
        
        try:
            if filename.endswith('.zip'):
                log(f'Processing zip: {filename}')
                result = process_zip_file(str(file_path), index)
                total_added += len(result['added'])
                total_skipped += len(result['skipped'])
                
                for added in result['added']:
                    log(f"  + Added: {added['guest']} - {added['title']}")
                for skipped in result['skipped']:
                    log(f"  - Skipped: {skipped['filename']} ({skipped['reason']})")
                for error in result['errors']:
                    log(f"  ✗ Error: {error['filename']} - {error['error']}")
                
                # Move to processed
                processed_dir = INBOX_DIR / 'processed'
                processed_dir.mkdir(exist_ok=True)
                shutil.move(str(file_path), str(processed_dir / f"{int(datetime.now().timestamp())}-{filename}"))
                
            elif filename.endswith('.txt'):
                log(f'Processing transcript: {filename}')
                result = process_transcript_file(str(file_path), index)
                
                if result['skipped']:
                    log(f"  - Skipped: {filename} ({result['reason']})")
                    total_skipped += 1
                else:
                    log(f"  + Added: {result['entry']['guest']} - {result['entry']['title']}")
                    index.append(result['entry'])
                    total_added += 1
                    
                    # Move to processed
                    processed_dir = INBOX_DIR / 'processed'
                    processed_dir.mkdir(exist_ok=True)
                    shutil.move(str(file_path), str(processed_dir / f"{int(datetime.now().timestamp())}-{filename}"))
        
        except Exception as e:
            log(f"  ✗ Error processing {filename}: {e}")
    
    # Save updated index
    if total_added > 0:
        index.sort(key=lambda x: x.get('date') or '')
        save_index(index)
        log(f"Index updated: {len(index)} total episodes")
    
    log(f"Import complete. Added: {total_added}, Skipped: {total_skipped}")
    return {'added': total_added, 'skipped': total_skipped, 'total': len(index)}

def main():
    if len(sys.argv) > 1:
        # Process specific path
        input_path = Path(sys.argv[1])
        index = load_index()
        
        if input_path.is_dir():
            # Copy all files to inbox then process
            for file in input_path.iterdir():
                if file.suffix in ['.txt', '.zip']:
                    shutil.copy2(str(file), str(INBOX_DIR / file.name))
            result = check_inbox()
            print(json.dumps(result, indent=2))
            
        elif input_path.suffix == '.zip':
            result = process_zip_file(str(input_path), index)
            for entry in result['added']:
                index.append(entry)
            save_index(index)
            print(json.dumps(result, indent=2))
            
        elif input_path.suffix == '.txt':
            result = process_transcript_file(str(input_path), index)
            print(json.dumps(result, indent=2))
            if not result['skipped']:
                index.append(result['entry'])
                save_index(index)
    else:
        # Check inbox
        result = check_inbox()
        print(json.dumps(result, indent=2))

if __name__ == '__main__':
    main()
