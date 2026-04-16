---
name: youtube-watcher
description: Fetch and read transcripts from YouTube videos. Use when you need to summarize a video, answer questions about its content, or extract information from it.
author: michael gathara
version: 1.0.0
triggers:
  - "watch youtube"
  - "summarize video"
  - "video transcript"
  - "youtube summary"
  - "analyze video"
metadata: {"clawdbot":{"emoji":"📺","requires":{"bins":["yt-dlp"]},"install":[{"id":"brew","kind":"brew","formula":"yt-dlp","bins":["yt-dlp"],"label":"Install yt-dlp (brew)"},{"id":"pip","kind":"pip","package":"yt-dlp","bins":["yt-dlp"],"label":"Install yt-dlp (pip)"}]}}
---

# YouTube Watcher

Fetch transcripts from YouTube videos to enable summarization, QA, and content extraction.

## Primary Method: yt-dlp

Uses yt-dlp with Node.js runtime to download subtitles directly.

### Usage

```bash
python3 {baseDir}/scripts/get_transcript.py "https://www.youtube.com/watch?v=VIDEO_ID"
```

### Examples

**Summarize a video:**

```bash
python3 {baseDir}/scripts/get_transcript.py "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
```

Then read the output and summarize it.

## Fallback Method: Browser Tool

If yt-dlp fails due to YouTube bot protection, use the browser tool:

```bash
# Open the video
browser open "https://www.youtube.com/watch?v=VIDEO_ID"

# Get a snapshot to see the page structure
browser snapshot

# Click the "..." menu (More actions)
browser act --click "More actions"

# Click "Show transcript"
browser act --click "Show transcript"

# Get the transcript text
browser act --evaluate "Array.from(document.querySelectorAll('ytd-transcript-segment-renderer .segment-text')).map(s => s.textContent).join('\\n')"
```

### Browser Fallback Tips

1. Look for the transcript button near the video description
2. If not visible, click "..." (More actions) → "Show transcript"
3. The transcript panel appears on the right side
4. Use `browser act --evaluate` to extract all segment text at once

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "No supported JavaScript runtime" | Node.js is now configured in the script |
| "Sign in to confirm you're not a bot" | Use the browser fallback method |
| "No subtitles found" | Video has no captions (auto or manual) |

## Requirements

- yt-dlp installed and in PATH
- Node.js installed at `/usr/bin/node` (for yt-dlp JS execution)
