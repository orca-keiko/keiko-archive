# Security Model

## Principles

1. **Least Privilege** — Minimal access required
2. **Defense in Depth** — Multiple security layers
3. **No Secrets in Code** — Vault-only for credentials
4. **Audit Everything** — Log all sensitive operations

## Secrets Management

### Flow
```
Supabase Vault (encrypted at rest)
    ↓
bootstrap/load-secrets.mjs (runs on gateway startup)
    ↓
/etc/environment (restricted access)
    ↓
Process environment variables
    ↓
Scripts/Skills (runtime only)
```

### Vault Structure
```sql
-- Secrets stored in vault.decrypted_secrets
-- Accessed via get_secret(secret_name) RPC
-- Service role only (security definer)
```

### Required Secrets
| Secret | Purpose | Scope |
|--------|---------|-------|
| GITHUB_TOKEN | Public ORCA repos | Limited |
| GITHUB_TOKEN_PERSONAL | Full repo access | Personal |
| LINEAR_SECRET_TOKEN | Project management | Team |
| NOTION_SECRET_TOKEN_ORCA | ORCA workspace | Workspace |
| NOTION_SECRET_TOKEN_NATE | Personal workspace | Personal |
| SUPABASE_SERVICE_KEY | Database admin | Service |
| TAVILY_API_KEY | Web search | Account |
| VERCEL_TOKEN | Deployments | Team |
| MEMORY_API_KEY | Memory service | Service |
| REDDIT_SECRET | Reddit login | Personal |
| GOG_KEYRING_PASSWORD | Google auth | Personal |

## Access Control

### GitHub
| Token | Access | Use For |
|-------|--------|---------|
| SSH key (keiko_github) | Push/pull repos | Git operations |
| GITHUB_TOKEN | Public ORCA repos | API calls (limited) |
| GITHUB_TOKEN_PERSONAL | All repos | PRs, issues, API |

### Supabase
| Key | Access | Use For |
|-----|--------|---------|
| Anon key | Row-level security | Client queries |
| Service role | Bypass RLS | Admin operations |

### Slack
- **Primary workspace:** T073KLKM47R (ORCA internal)
- **External channels:** Nate-only responses
- **Client channels:** Never post without approval

## Boundaries

### ✅ Allowed
- Create branches and PRs
- Read customer data (for operations)
- Update documentation
- Post to internal Slack
- Run BigQuery queries
- Create Linear issues

### ❌ Not Allowed
- Merge own PRs
- Push directly to main
- Delete production data
- Post to client Slack channels
- Modify auth/RLS rules
- Expose secrets in output
- Spend money without approval

## PII Handling

### Never Store
- Customer email addresses (unless necessary)
- Phone numbers
- Payment information
- Personal addresses

### OK to Reference
- Company names
- Public LinkedIn profiles
- Anonymized metrics

### Always Log Access
Any access to customer data should be logged.

## Network Security

### Host
- UFW firewall enabled
- SSH key-only auth
- Fail2ban for brute force protection
- Automatic security updates

### Services
- Memory API: localhost only (port 8088)
- Bland webhook: HTTPS only, verified signature
- Supabase: SSL required

## Incident Response

### If Secret Compromised
1. Rotate immediately in Supabase Vault
2. Restart gateway to reload
3. Audit logs for unauthorized access
4. Notify Nate

### If Unauthorized Access Detected
1. Kill affected sessions
2. Rotate credentials
3. Review access logs
4. Document incident

## Security Council

Previously ran nightly security reviews with 4 AI experts:
- Offensive Security
- Defensive Security
- Privacy & Compliance
- Practical Realism

**Status:** Disabled (token burn vs value tradeoff)

## Auditing

### Logs
- Cron executions: `crons/run-log.jsonl`
- Memory access: Supabase query logs
- Git operations: GitHub audit log

### Reviews
- Weekly: Cron health check
- Monthly: Access review
- Quarterly: Security assessment

## Best Practices

1. **Rotate tokens quarterly**
2. **Use service accounts** (not personal)
3. **Verify before sending** — Always review external messages
4. **Ask when uncertain** — Better safe than sorry
5. **Document exceptions** — If you bypass a rule, write it down
