#!/usr/bin/env node
/**
 * Lenny's Podcast Transcript Importer
 * 
 * Processes new transcript files dropped into the inbox directory.
 * Run manually or via cron weekly.
 * 
 * Usage:
 *   node import-lennys-transcripts.mjs [path-to-zip-or-directory]
 *   
 * If no path provided, checks INBOX_DIR for new files.
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Config
const KNOWLEDGE_DIR = path.join(__dirname, '..', 'knowledge', 'lennys-podcast');
const TRANSCRIPTS_DIR = path.join(KNOWLEDGE_DIR, 'transcripts');
const INDEX_FILE = path.join(KNOWLEDGE_DIR, 'index.json');
const INBOX_DIR = path.join(__dirname, '..', 'knowledge', 'lennys-podcast-inbox');
const LOG_FILE = path.join(__dirname, '..', 'knowledge', 'lennys-podcast', 'import.log');

async function log(message) {
  const timestamp = new Date().toISOString();
  const line = `[${timestamp}] ${message}\n`;
  await fs.appendFile(LOG_FILE, line);
  console.log(line.trim());
}

async function loadIndex() {
  try {
    const data = await fs.readFile(INDEX_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function saveIndex(index) {
  await fs.writeFile(INDEX_FILE, JSON.stringify(index, null, 2));
}

function parseFilename(filename) {
  // Format: YYYYMMDD - Guest Name - Title.txt
  const nameNoExt = filename.replace(/\.txt$/, '');
  const parts = nameNoExt.split(' - ', 2);
  
  const dateStr = parts[0]?.trim() || '';
  const rest = parts[1]?.trim() || nameNoExt;
  
  // Try to extract guest and title from the rest
  const guestMatch = rest.match(/^([^-]+)\s+-\s+(.+)$/);
  const guest = guestMatch ? guestMatch[1].trim() : rest;
  const title = guestMatch ? guestMatch[2].trim() : rest;
  
  // Parse date
  let dateIso = '';
  let year = 0;
  try {
    if (/^\d{8}$/.test(dateStr)) {
      const dateObj = new Date(
        parseInt(dateStr.slice(0, 4)),
        parseInt(dateStr.slice(4, 6)) - 1,
        parseInt(dateStr.slice(6, 8))
      );
      dateIso = dateObj.toISOString().split('T')[0];
      year = dateObj.getFullYear();
    }
  } catch {}
  
  return { dateStr, dateIso, year, guest, title };
}

async function processTranscriptFile(sourcePath, index) {
  const filename = path.basename(sourcePath);
  
  // Skip if already in index
  const existing = index.find(e => e.filename === filename);
  if (existing) {
    return { skipped: true, reason: 'Already exists', entry: existing };
  }
  
  // Read content
  const content = await fs.readFile(sourcePath, 'utf-8');
  const wordCount = content.split(/\s+/).length;
  const stats = await fs.stat(sourcePath);
  
  // Parse metadata
  const { dateIso, year, guest, title } = parseFilename(filename);
  
  const entry = {
    date: dateIso,
    year,
    guest,
    title,
    filename,
    size_bytes: stats.size,
    word_count: wordCount,
    imported_at: new Date().toISOString()
  };
  
  // Copy to transcripts dir
  const destPath = path.join(TRANSCRIPTS_DIR, filename);
  await fs.copyFile(sourcePath, destPath);
  
  return { skipped: false, entry };
}

async function processZipFile(zipPath, index) {
  const { default: AdmZip } = await import('adm-zip');
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();
  
  const results = { added: [], skipped: [], errors: [] };
  
  for (const entry of entries) {
    // Skip directories and macOS metadata
    if (entry.isDirectory || entry.entryName.startsWith('__MACOSX')) {
      continue;
    }
    
    // Only process .txt files
    if (!entry.entryName.endsWith('.txt')) {
      continue;
    }
    
    const filename = path.basename(entry.entryName);
    
    try {
      // Extract to temp, then process
      const tempPath = path.join('/tmp', `lenny-${Date.now()}-${filename}`);
      zip.extractEntryTo(entry, '/tmp', false, true);
      
      // The extracted file will be at /tmp/filename
      const extractedPath = path.join('/tmp', filename);
      
      const result = await processTranscriptFile(extractedPath, index);
      
      if (result.skipped) {
        results.skipped.push({ filename, reason: result.reason });
      } else {
        results.added.push(result.entry);
        index.push(result.entry);
      }
      
      // Cleanup temp
      try { await fs.unlink(extractedPath); } catch {}
    } catch (err) {
      results.errors.push({ filename, error: err.message });
    }
  }
  
  return results;
}

async function checkInbox() {
  await log('Checking inbox for new transcripts...');
  
  // Ensure directories exist
  await fs.mkdir(TRANSCRIPTS_DIR, { recursive: true });
  await fs.mkdir(INBOX_DIR, { recursive: true });
  
  const index = await loadIndex();
  const inboxFiles = await fs.readdir(INBOX_DIR);
  
  let totalAdded = 0;
  let totalSkipped = 0;
  
  for (const file of inboxFiles) {
    const filePath = path.join(INBOX_DIR, file);
    const stats = await fs.stat(filePath);
    
    if (!stats.isFile()) continue;
    
    try {
      let result;
      
      if (file.endsWith('.zip')) {
        await log(`Processing zip: ${file}`);
        result = await processZipFile(filePath, index);
        totalAdded += result.added.length;
        totalSkipped += result.skipped.length;
        
        for (const added of result.added) {
          await log(`  + Added: ${added.guest} - ${added.title}`);
        }
        for (const skipped of result.skipped) {
          await log(`  - Skipped: ${skipped.filename} (${skipped.reason})`);
        }
        
        // Move processed zip to archive
        const archiveDir = path.join(INBOX_DIR, 'processed');
        await fs.mkdir(archiveDir, { recursive: true });
        await fs.rename(filePath, path.join(archiveDir, `${Date.now()}-${file}`));
        
      } else if (file.endsWith('.txt')) {
        await log(`Processing transcript: ${file}`);
        const processResult = await processTranscriptFile(filePath, index);
        
        if (processResult.skipped) {
          await log(`  - Skipped: ${file} (${processResult.reason})`);
          totalSkipped++;
        } else {
          await log(`  + Added: ${processResult.entry.guest} - ${processResult.entry.title}`);
          index.push(processResult.entry);
          totalAdded++;
          
          // Move to processed
          const archiveDir = path.join(INBOX_DIR, 'processed');
          await fs.mkdir(archiveDir, { recursive: true });
          await fs.rename(filePath, path.join(archiveDir, `${Date.now()}-${file}`));
        }
      }
    } catch (err) {
      await log(`  ✗ Error processing ${file}: ${err.message}`);
    }
  }
  
  // Save updated index
  if (totalAdded > 0) {
    // Sort by date
    index.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    await saveIndex(index);
    await log(`Index updated: ${index.length} total episodes`);
  }
  
  await log(`Import complete. Added: ${totalAdded}, Skipped: ${totalSkipped}`);
  return { added: totalAdded, skipped: totalSkipped, total: index.length };
}

// Main
async function main() {
  const inputPath = process.argv[2];
  
  if (inputPath) {
    // Process specific file/directory
    const stats = await fs.stat(inputPath);
    const index = await loadIndex();
    
    if (stats.isDirectory()) {
      // Process all files in directory
      const files = await fs.readdir(inputPath);
      for (const file of files) {
        if (file.endsWith('.txt') || file.endsWith('.zip')) {
          const result = await checkInbox();
          console.log(result);
        }
      }
    } else if (inputPath.endsWith('.zip')) {
      const result = await processZipFile(inputPath, index);
      console.log(result);
      await saveIndex(index);
    } else if (inputPath.endsWith('.txt')) {
      const result = await processTranscriptFile(inputPath, index);
      console.log(result);
      if (!result.skipped) {
        index.push(result.entry);
        await saveIndex(index);
      }
    }
  } else {
    // Check inbox
    const result = await checkInbox();
    console.log(JSON.stringify(result, null, 2));
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
