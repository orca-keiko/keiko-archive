# orca-dbt Patterns Reference

Source of truth: `ORCA-Analytics/orca-dbt`. Full docs live in `DEVIN_COMMANDS.md` and `ORCA-CONTEXT.md` in the repo.

## File Naming Convention
`{model_type}__{client}.sql` — always lowercase, underscores, no spaces.
- `facebook_ads__armra.sql`, `shopify_orders__andieswim_us.sql`, `pacing__actandacre.sql`

Multi-region: suffix with country code: `andieswim_us`, `andieswim_au`, `fable_uk`

---

## 1. Timezone Changes

Affects **two layers**:

### Layer 1: SQL timezone strings (~5-6 Shopify files)
Files with hardcoded timezone strings:
- `models/shopify/orders/shopify_orders__{client}.sql`
- `models/shopify/product/shopify_products__{client}.sql`
- `models/shopify/product_ltr/shopify_product_ltr__{client}.sql`
- `models/shopify/product_firstbasket/shopify_product_firstbasket__{client}.sql`
- `models/shopify/product_firstsecondorder/shopify_product_firstsecondpurchase__{client}.sql`
- `models/shopify/refunds/shopify_refunds__{client}.sql` (if exists)

Pattern to find: `DATETIME(TIMESTAMP(*.created_at), 'America/New_York')`

### Layer 2: Config tags (20-30 files across ALL platforms)
Replace timezone suffix in tags like `["actandacre", "daily1_est"]`:

| Timezone String | Tag Suffix |
|---|---|
| `America/New_York` | `_est` |
| `America/Chicago` | `_cst` |
| `America/Denver` | `_mst` |
| `America/Los_Angeles` | `_pst` |
| `America/Toronto` | `_est` |

All files with client tag get updated:
- `models/facebook_ads/campaigns/facebook_ads__{client}.sql`
- `models/facebook_ads/creative/facebook_ads_creative__{client}.sql`
- `models/google_ads/campaigns/google_ads__{client}.sql`
- `models/google_ads/keywords/google_ads_keywords__{client}.sql`
- `models/google_ads/products/google_ads_products__{client}.sql`
- `models/tiktok_ads/campaigns/tiktok_ads__{client}.sql`
- `models/tiktok_ads/creative/tiktok_ads_creative__{client}.sql`
- `models/amazon/amazon_ads/amazon_ads__{client}.sql`
- `models/klaviyo/**/*__{client}.sql`
- `models/pacing/pacing__{client}.sql`
- ...and 10-20 more depending on active platforms

---

## 2. Revenue Calculation Changes

Affects `models/pacing/pacing__{client}.sql` only.
Changes in **2 CTEs**: `newcustomers` and `returncustomers` — both must match.

| Option | Formula |
|---|---|
| Gross Revenue (default) | `sum(IFNULL(revenue,0))` |
| Gross - Discounts | `sum(ifnull(revenue,0)) - sum(ifnull(discounts,0))` |
| Gross - Discounts + Shipping | `...+ sum(ifnull(shipping,0))` |
| Gross + Shipping | `sum(ifnull(revenue,0)) + sum(ifnull(shipping,0))` |
| Net (Gross - Discounts - Returns) | `...- sum(ifnull(refund_amount,0))` |
| Net + Shipping | `Net + sum(ifnull(shipping,0))` |
| Total | `Net + Shipping + sum(ifnull(tax,0))` |

Pattern: comment-out old lines, uncomment new ones. Both CTEs must be updated.

---

## 3. Shopify Order Filters

File: `models/shopify/orders/shopify_orders__{client}.sql`
Location: `orders` CTE, in/after the WHERE clause (~line 29-30)

| Filter Type | SQL Pattern |
|---|---|
| Exclude POS | `WHERE source_name != 'pos'` |
| Exclude multiple sources | `WHERE source_name NOT IN ('pos', 'instagram')` |
| Exclude by app_id | `WHERE app_id != 123456` |
| Exclude by tag | `WHERE LOWER(tags) NOT LIKE '%wholesale%'` |
| Multiple tags | `AND LOWER(tags) NOT LIKE '%internal%'` |

---

## 4. Pacing Channel Spend — 3-Location Pattern

File: `models/pacing/pacing__{client}.sql`

Must update **all 3 locations** or you get SQL errors / silent zeros:

1. **Channel CTE** (top of file) — uncomment the full CTE block
2. **totalspend CTE** — uncomment 3 things: column select, addition to total_spend, and JOIN
3. **Final SELECT** — uncomment actual value, comment out `CAST(0.0 AS NUMERIC)` placeholder

### Common Channels

| Channel | CTE Name | Alias | Source Table | Column |
|---|---|---|---|---|
| Meta/Facebook | `fbspend` | `fb` | `facebook_ads__{client}` | `meta_spend` |
| Google | `googlespend` | `google` | `google_ads__{client}` | `google_spend` |
| YouTube | `youtubespend` | `youtube` | `google_ads__{client}` (filtered by campaign_type='Video') | `youtube_spend` |
| TikTok | `ttspend` | `tt` | `tiktok_ads__{client}` | `tiktok_spend` |
| Pinterest | `pinterestspend` | `pinterest` | `pinterest_ads__{client}` | `pinterest_spend` |
| Snapchat | `snapchatspend` | `snapchat` | `snapchat_ads__{client}` | `snapchat_spend` |
| Bing | `bingspend` | `bing` | `bing_ads__{client}` | `bing_spend` |
| Email/SMS | `emailsmsspend` | `emailsms` | varies | `emailsms_spend` |

**Important:** Always use `{{ ref('source_table__client') }}` syntax (not raw table names) when uncommenting CTEs.

Also: when adding new client pacing model, add it to `models/pacing/pacing_internalspend.sql` (UNION ALL).

---

## 5. Common Clients

```
actandacre, ancestralsupplements, andieswim_us, andieswim_au, andieswim_ca,
areygrey, armra, avec, babobotanicals, beefcake, bravosierra, bubbsi,
cheribundi, fable_uk, fable_ca, fultonandroak, hilmarunning, inkeylist_uk,
nood, ruggable, ...
```
Full list: `ls models/pacing/` in the repo.

---

## 6. New Client Onboarding (Template-Based)

New clients get scaffolded via GitHub Actions `repository_dispatch` event (`bq_dataset_created`) + `payload.json`.

For manual template scaffolding:
1. Templates live in `templates/{platform}/`
2. Template placeholder client is `paka` — gets Mustache-substituted
3. `{{ ref() }}` vs raw table names: templates use raw; generated files use `{{ ref() }}`

---

## 7. Key Gotchas to Always Include in Devin Requests

- **3-location rule for pacing**: Missing any one location = SQL error or silent $0 spend
- **Massive commented-out SQL is intentional**: The comment-toggle pattern. Do NOT delete commented code.
- **`payload.json` and `changed.txt` have unresolved merge conflicts**: Known state, ignore them
- **Revenue changes require updating BOTH `newcustomers` AND `returncustomers` CTEs**
- **Timezone changes are wide**: Expect 20-30 file changes, that's normal
- **`pacing_internalspend.sql`**: Add new clients here too when creating a pacing model
