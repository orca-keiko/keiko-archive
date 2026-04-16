# Setup Guide

## Prerequisites

- Ubuntu 22.04+ (or compatible Linux)
- Node.js 18+
- Git
- OpenClaw framework

## Installation

### 1. Install OpenClaw

```bash
# Via npm
npm install -g openclaw

# Or clone and build
git clone https://github.com/openclaw/openclaw.git
cd openclaw
npm install
npm run build
npm link
```

### 2. Clone This Repository

```bash
git clone https://github.com/thenatechambers/keiko-archive.git
cd keiko-archive
```

### 3. Install Skills

```bash
# Copy skills to OpenClaw workspace
cp -r skills/* ~/.openclaw/workspace/skills/

# Or use install script
./install-skills.sh
```

### 4. Set Up Environment

Create `.env` file:

```bash
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# Memory API
MEMORY_API_URL=http://localhost:8088
MEMORY_API_KEY=your-api-key
MEMORY_AGENT_KEY=your-agent-key

# GitHub
GITHUB_TOKEN=your-github-token
GITHUB_TOKEN_PERSONAL=your-personal-token

# Project Management
LINEAR_SECRET_TOKEN=your-linear-token

# Documentation
NOTION_SECRET_TOKEN_ORCA=your-orca-notion-token
NOTION_SECRET_TOKEN_NATE=your-nate-notion-token

# Search
TAVILY_API_KEY=your-tavily-key

# Deployment
VERCEL_TOKEN=your-vercel-token

# Communication
SLACK_BOT_TOKEN=your-slack-token
GOG_ACCOUNT=your-email@example.com
```

### 5. Set Up Supabase

1. Create Supabase project
2. Run schema migrations:
   ```bash
   psql -f bootstrap/create_get_secret_rpc.sql
   ```
3. Store secrets in Vault:
   ```sql
   select vault.create_secret('SECRET_NAME', 'secret_value');
   ```

### 6. Set Up Memory API

```bash
# Clone memory API
git clone https://github.com/ORCA-Analytics/orca-memory-api.git
cd orca-memory-api

# Install dependencies
pip install -r requirements.txt

# Configure
export MEMORY_API_DB_PASSWORD=your-db-password

# Run
python app.py
```

Or use systemd service:
```bash
sudo cp systemd/orca-memory-api.service /etc/systemd/system/
sudo systemctl enable orca-memory-api
sudo systemctl start orca-memory-api
```

### 7. Start OpenClaw Gateway

```bash
openclaw gateway start
```

### 8. Set Up Cron Jobs

```bash
# List current jobs
openclaw cron list

# Create jobs from definitions
openclaw cron create cortex-daily-content \
  --cron "0 16 * * *" \
  --tz America/Los_Angeles \
  --message "Run cortex-research skill" \
  --timeout 600 \
  --announce --channel slack

# Or use helper scripts in crons/
```

## Verification

### Test Memory System
```bash
curl http://localhost:8088/health
```

### Test Skills
```bash
# In OpenClaw session
/help skills
```

### Test Cron
```bash
openclaw cron run cortex-daily-content --now
```

## Troubleshooting

### Gateway Won't Start
- Check port 8080 is free
- Verify config.json syntax
- Check logs: `openclaw logs`

### Memory API Errors
- Verify Supabase credentials
- Check PostgreSQL extensions (vector, vault)
- Review logs: `journalctl -u orca-memory-api`

### Cron Jobs Not Running
- Verify gateway is running
- Check job delivery config
- Review logs: `openclaw cron logs <job>`

## Updates

### Update Skills
```bash
cd keiko-archive
git pull
cp -r skills/* ~/.openclaw/workspace/skills/
```

### Update Scripts
```bash
cp scripts/* ~/.openclaw/workspace/scripts/
```

## Support

- OpenClaw docs: https://docs.openclaw.ai
- Issues: https://github.com/thenatechambers/keiko-archive/issues
