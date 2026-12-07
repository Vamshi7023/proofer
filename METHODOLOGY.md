# SignalReach — Methodology Doc

> Ready to copy-paste into Google Docs (open to anyone with the link). Headings follow the exact order specified in the assignment brief.

---

## Approach

### The Problem as I Understood It
Traditional job boards and ATS portals push high-ownership candidates into resume black holes, while generic AI cold-email tools ("spray-and-pray" wrappers) blast founders with bloated, hallucinated fluff ("I hope this email finds you well…"). Watching how **Mapped** simplifies networking (background extraction → ranked people with reasons → profile view → personalized email → tracking) and how **Backdoor AI** adapts that loop to startup founders (short, proof-driven notes tied to real company signals), the core job-to-be-done is **turning a candidate's messy resume into a high-trust, high-relevance 1:1 founder outreach workflow**—without relying on paid LLM APIs or spammy automation.

### What I Built & Going from Minimal Brief to Product
I built **SignalReach**, a local-first, zero-API-key cold-outreach web application tailored to **Indian startups**. Starting from the minimal 5-step brief, I anchored every product decision around two principles: **explainability** (never show a score or email sentence the user cannot trace back to a real fact) and **safety/frugality** (zero paid API keys, strict test-send guard blocking real founder addresses).

The end-to-end flow:
1. **Add Your Background**: Upload a PDF/TXT CV or answer 3 targeted prompts; extract Education, Past Companies, Skills, Interests, and metric-backed Proof Points into editable chips.
2. **Find the Right People**: Rank 57 founders across 36 curated Indian startups with a transparent 100-point breakdown and a crisp "Why relevant" line.
3. **Profile View**: Slide-over dossier showing founder background, shared common ground, startup thesis ("why work here"), recent signal, and live DNS MX email-pattern check.
4. **Review & Send Emails**: Editable, <120-word grounded cold emails across 3 angles (*Shared Ground*, *Builder Proof*, *Concise Backdoor*), an anti-cliché/word-count audit, and safe test-send to an ephemeral Ethereal inbox, custom test SMTP, or local simulated outbox.
5. **Track Outreach**: Full status pipeline (`Drafted` → `Test Sent` → `Replied` → `Intro Call` → `Follow-up Due` → `Archived`), follow-up dates, inline notes, 1-click follow-up bump drafts, and CSV export.

---

## Data Sourcing

### How I Sourced the Database of Startups in India
Rather than scraping sites against their terms of service or dumping stale Crunchbase CSVs, I hand-curated **36 high-conviction Indian startups (57 founders)** across 6 sectors:
- **AI & Voice**: Sarvam AI, Smallest.ai, TrueFoundry, Emergent, Murf AI, Neysa
- **DevTools & Open Source**: Composio, Portkey, Plane, Appsmith, Hoppscotch, Chatwoot, Hasura, SuperTokens, Devtron, Postman
- **FinTech & Infra**: Setu, Juspay, Hyperface, Razorpay, Groww
- **DeepTech, Space & Mobility**: Pixxel, Agnikul Cosmos, GalaxEye, Exponent Energy, Ather Energy, Ati Motors, ideaForge, The ePlane Company
- **B2B SaaS & Security**: Sprinto, BrowserStack, Darwinbox, Toplyne
- **HealthTech & Consumer**: Qure.ai, Ultrahuman, Zepto

Each record was verified from public company pages, Y Combinator / Peak XV / Lightspeed / Accel / Speciale Invest portfolio disclosures, IIT/BITS incubation ecosystems, and open-source GitHub repositories—capturing verified founder alma maters (IIT Madras, IIT Bombay, IIT Delhi, IIT Kharagpur, IIT Guwahati, IIT Roorkee, BITS Pilani, NIT Kurukshetra, CEG Chennai, MNNIT, Stanford, UC Berkeley, CMU, Columbia, Oxford), past employers (Flipkart, Amazon, Google, Meta, Microsoft, NVIDIA, Ather Energy, Juspay, Dunzo, Freshworks, Yahoo, McKinsey, Sequoia, iSPIRT), domains, cities, stages, and recent product signals.

### How I Chose Startups I Would Want to Work At
I filtered for four "builder-conviction" criteria rather than raw valuation:
1. **Technical depth or category creation**: Sovereign models/voice (Sarvam, Smallest), orbital/hardware systems (Pixxel, Agnikul, GalaxEye, Exponent), or global developer primitives (Hasura, Postman, Composio, Portkey, Plane, Hoppscotch).
2. **Founder-problem fit**: Repeat builders or deep domain insiders (e.g., ex-Ather CPO building Exponent Energy, Juspay co-founder building Hyperface, AI4Bharat mentors building Sarvam).
3. **High learning density**: Teams where an individual engineer or PM can ship directly alongside founders across Bengaluru, Chennai, Mumbai, Hyderabad, Gurugram, and Kochi.
4. **Healthy ecosystem diversity**: Balanced from Seed/Series A (fastest ownership) up to Growth/Pre-IPO engineering powerhouses (Razorpay, Groww, BrowserStack).

---

## Email-Finding Method

### How I Find & Verify Founder Emails (and Why Not Blindly Guess)
For early-stage startups, founder addresses are overwhelmingly predictable once you verify the corporate mail domain. My 4-stage pipeline works as follows:

1. **Pattern Permutation (Free)**: Normalize the founder's name (strip honorifics like `Dr.`/`Prof.`) against the company's canonical domain (`sarvam.ai`, `composio.dev`, `setu.co`, etc.) to rank candidate formats by Indian startup prevalence:
   - Priority 1: `{first}@domain` (most common at Seed–Series B startups, e.g., `sudarshan@smallest.ai`)
   - Priority 2: `{first}.{last}@domain` (common at larger teams or name collisions)
   - Priority 3: `{f}{last}@domain` / `{first}{l}@domain`
2. **Free Passive DNS Verification (Built into SignalReach)**: Using Node's native `dns.resolveMx` and `dns.resolveTxt`, we check whether the domain has active MX records, identify the mail provider (Google Workspace, Microsoft 365, Zoho Mail), and check SPF/DMARC posture—all without touching the target's SMTP server or risking IP blacklisting.
3. **Public Signal Confirmation (Free)**: Cross-check public GitHub commit author headers (for open-source startups like Composio, Portkey, Plane, Chatwoot, Hoppscotch, SuperTokens, Hasura, Devtron), `robots.txt`/`security.txt`/press pages, and public founder blogs.
4. **Low-Cost Verification Before Live Outreach**: Because Google Workspace and Microsoft 365 frequently mask or throttle unauthenticated `RCPT TO` probes (or use catch-all routing), running raw SMTP handshakes from a laptop IP produces false positives and risks spam-list flags. In production, the right approach is passing only unconfirmed candidates through a dedicated bulk verification API (e.g., **MillionVerifier** or **Reoon**) and falling back to single-credit enrichment (**Apollo** / **Prospeo**) only for catch-all or non-standard aliases (~15% of founders).

### Cost per 1,000 Founders
| Step | Method | Cost / 1,000 Founders |
| :--- | :--- | :--- |
| 1. Pattern Permutation | Deterministic generator | **$0.00** |
| 2. Domain MX / SPF / DMARC Check | Node `dns.resolveMx` / `resolveTxt` | **$0.00** |
| 3. Public OSS / GitHub / Site Match | Public repo commit & site metadata (~25–35% hit rate on dev startups) | **$0.00** |
| 4. Bulk Email Verification API | MillionVerifier / Reoon on remaining candidates | **~$0.50 – $1.50** |
| 5. Fallback Enrichment (~150 catch-all/misses) | Apollo / Prospeo pay-as-you-go credits | **~$1.00 – $3.00** |
| **Total Frugal Cost** | **End-to-end verified founder list** | **~$1.50 – $4.50 / 1,000 founders** |

---

## Matching and Personalisation

### How I Match and Rank Founders
Every founder is scored deterministically out of **100 points** across 5 transparent signals—so the user always sees *why* someone is #1 vs #12:
- **Shared Education / Alumni Network (up to 25 pts)**: Exact institute match (e.g., IIT Madras ↔ IIT Madras, BITS Pilani ↔ BITS Pilani) scores +25; peer network match (e.g., IIT ↔ IIT, NIT ↔ NIT, IIM ↔ IIM) scores +10.
- **Shared Past Company (up to 25 pts)**: Direct overlap on prior employers (e.g., Flipkart, Amazon, Google, Ather Energy, Juspay, Dunzo, Freshworks, McKinsey).
- **Skills & Stack Fit (up to 28 pts)**: Normalized skill & alias matching (e.g., `k8s` → `Kubernetes`, `ts` → `TypeScript`) against the startup's `techAndSkills` and founder `focusAreas` (+7 per match, capped at 28).
- **Domain & Interest Alignment (up to 22 pts)**: Taxonomy overlap + tokenized keyword overlap between the user's interests/Q&A answers and the startup's sector, tags, and one-liner.
- **Role, Stage & City Fit (up to 10 pts)**: Pairs technical candidates with CTO/technical co-founders and product/growth candidates with CEOs, plus hub/stage preference alignment.

### Keeping Each Email True and Personal
The biggest failure mode of LLM-generated cold emails is **hallucinated flattery** ("I loved your recent podcast on X" when no podcast exists). To eliminate hallucinations completely with zero API keys:
- **Fact-Grounded Generation**: Each draft is assembled strictly from verified fields (`sharedEducation`, `sharedCompanies`, `matchedSkills`, `startup.recentSignal`, and the user's extracted `proofPoints`).
- **Grounding Audit Panel**: Next to every draft, the UI lists the exact facts injected into the email and flags missing proof points, word count >120 words, or generic clichés (*"hope this finds you well"*, *"synergy"*).
- **3 Distinct Angles**: *Shared Ground* (alumni/company lead), *Builder Proof* (signal + metric lead), and *Concise Backdoor* (4-line mobile-first note).

---

## Tools and AI Used

- **AI Coding Assistant**: Built iteratively with an AI coding agent for rapid scaffolding, TypeScript refactoring, dataset structuring, and test generation.
- **Open-Source / Zero-Key Runtime Tools**:
  - `pdf-parse` (local PDF text extraction—zero cloud OCR/LLM calls).
  - Node.js `node:dns/promises` (real DNS MX/SPF/DMARC lookup).
  - `nodemailer` + **Ethereal Email** (free ephemeral SMTP test inbox with real RFC-5322 preview URLs, zero signup/API keys).
  - Deterministic rule + taxonomy NLP extractor & fact-grounded NLG engine (zero inference cost, zero latency, zero hallucination). *Note: Designed cleanly so a local Ollama model (e.g., Llama 3.2 / Qwen 2.5) can be plugged in as an optional polish pass without changing the contract.*

---

## Tech Stack and Architecture

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + `lucide-react` — crisp, high-signal Mapped-inspired workflow with 5 focused views + slide-over Profile Drawer.
- **Backend**: Express + TypeScript (`tsx`) serving `/api/*` and, in production, the static Vite bundle from a single process (`npm start`).
- **Data & Persistence**:
  - `data/startups-india.json`: Immutable curated database of 36 Indian startups & 57 founders.
  - `data/runtime/profile.json` & `outreach.json`: Local JSON persistence so any reviewer can clone, run `npm install && npm run dev`, and test the entire app in under 30 seconds with zero database setup.
- **Safety Layer**: `assertSafeTestRecipient` in `server/lib/mailer.ts` enforces a hard block against all curated founder emails and startup domains during the assignment, routing test sends strictly to Ethereal, the user's own test inbox, or the local simulated outbox.

---

## Costs

### Cost to Run Today (Prototype / Assignment)
- **Compute / Hosting**: **$0/month** locally (or **$0/month** on Render/Railway/Fly free tier for a single Node service).
- **AI / LLM Inference**: **$0.00** (local deterministic NLP + grounded NLG).
- **Email Test Delivery**: **$0.00** (Ethereal Email ephemeral sandbox + local simulated outbox).

### Cost at Scale (e.g., 10,000 Active Candidates / Month)
- **Database & Hosting**: Managed Postgres (Supabase/Neon ~$25/mo) + 2 small Node containers + Redis queue (~$30/mo) = **~$55/mo**.
- **Startup & Signal Refresh Pipeline**: Scheduled enrichment + RSS/funding/GitHub monitors + periodic bulk email verification for ~5,000 new/updated founders/mo ≈ **~$15–$25/mo**.
- **Optional LLM Polish (if added)**: Using a small open-weight model (Llama-3.1-8B / Qwen-2.5-7B via self-hosted vLLM or Groq/Together at ~$0.05–$0.10/1M tokens) for ~300 tokens/email × 50,000 drafts/mo ≈ **~$1.50/mo**.
- **Email Delivery**: Candidates send from their **own Gmail/Outlook via OAuth** (free, highest deliverability, zero transactional email SaaS cost).
- **Total at 10k MAU**: **~$75–$85/month** (~$0.008 per active user/month).

---

## Limitations and Trade-offs

1. **Deterministic CV Parser vs. Heavy LLM Extraction**: My local regex + taxonomy extractor handles standard tech/product resumes reliably and instantaneously with zero API keys, but unconventional resume layouts (multi-column tables, non-standard job titles) can miss edge-case entities. I mitigated this by making every extracted chip directly editable in Step 1.
2. **Curated 36-Startup Sample vs. Exhaustive Directory**: Prioritized accuracy, verified founder backgrounds, and concrete company signals over scraping 1,000 unverified rows.
3. **DNS MX Check vs. Live SMTP `RCPT TO` Verification**: Deliberately avoided raw `RCPT TO` probing from a local IP because residential/cloud IPs get greylisted and catch-all domains (Google Workspace) return false positives. Live verification belongs behind a dedicated bulk verifier API before real sending.
4. **JSON File Storage vs. Postgres**: Chosen for zero-setup evaluator ergonomics; trivially swappable via `server/lib/store.ts` into SQLite/Postgres with `pgvector`.
5. **No Live Reply Polling**: Since real sending is disabled for the assignment, reply statuses (`Replied`, `Intro Call`) are updated manually in the tracker rather than polled via Gmail API webhooks.

---

## Beyond the Product (Brownie Points)

### 1. Expanding Beyond the Reference Workflow
- **Automated Signal Triggers (Backdoor-style)**: Daily monitor over YC launches, Inc42/Entrackr funding announcements, GitHub release velocity, and founder X/blog posts—turning cold outreach into *timely warm outreach* within 24 hours of a funding round or product launch.
- **"Proof-of-Work" Micro-Attachment Generator**: Automatically suggest a 2-bullet product teardown, bug fix PR, or API benchmark tailored to the startup's stack so the email includes tangible value instead of just a resume.
- **Gmail OAuth Send + Thread-Aware Reply Detection**: Send directly from the user's own Gmail (`gmail.send` scope), schedule 4-day automated follow-ups, and auto-cancel sequences the moment a founder replies.

### 2. Engineering to Scale
- **Hybrid Retrieval (`pgvector` + BM25)**: Index startup signals, founder bios, and candidate projects in Postgres + `pgvector` using open-source embeddings (`BAAI/bge-small-en-v1.5`) to scale from 57 founders to 50,000+ startups in <20ms.
- **Asynchronous Ingestion Pipeline**: BullMQ workers refreshing startup signals weekly and running incremental email-bounce feedback loops (if a bounce occurs for `first@domain`, automatically down-rank that pattern for that company).
- **Deliverability Guardrails**: Per-user daily send caps (max 10–15 curated founder emails/day), warm-up checks, and automated bounce-rate circuit breakers.

### 3. Product Direction as Founder / Product Owner
Mapped and Backdoor AI both proved that high-stakes career outreach wins on **trust and signal density, not volume**. As product owner, I would avoid turning this into another bulk-spam CRM and instead position it as a **personal career intelligence agent**:
- **Wedge**: Start with high-agency technical & product talent targeting Seed–Series B startups in India (where founders genuinely read well-researched cold emails).
- **Moat**: A proprietary **outcome graph**—learning which email angles, proof points, and signal hooks actually earn replies from specific founder archetypes (e.g., IIT academic deep-tech founders vs. repeat consumer-app founders), while enforcing strict anti-spam caps so founder inboxes stay high-signal.
- **Monetization**: Freemium (5 curated matches + drafts/week) → Candidate Pro ($12–$19/mo for unlimited signal alerts, Gmail sync, and verified emails) → optional reverse talent-network where vetted startups opt in to receive top-1% matched builder intros.
