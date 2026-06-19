# AfterIntelligence — Product Requirements Document

**Version:** 1.0.0
**Author:** Javali Ajayakumar (AJAYMYTH)
**Status:** Draft
**Date:** June 2026

---

## 1. Executive Summary

AfterIntelligence is a **space-themed, premium AI platform** that removes the "last mile" barrier between users who have API keys and the LLMs they want to use. Users come with existing keys from OpenRouter, OpenAI, Anthropic, Google, NVIDIA NIM, and others — and AfterIntelligence provides a polished, animated interface to chat, manage usage, monitor billing, and store conversations — all without ever touching a backend database for their private chat history. Chats are stored exclusively on the user's own Google Drive via OAuth, making AfterIntelligence zero-knowledge for conversations.

**Target Users:** Developers, students, researchers, and AI enthusiasts who have acquired API keys and need a premium interface to actually use them.

---

## 2. Problem Statement

Thousands of users learn how to obtain AI API keys — from tutorials, YouTube videos, and documentation — but then face a wall: there is no clean, unified platform to actually use those keys with a real chat interface. They either write raw `curl` commands, use clunky Postman setups, or pay again for a premium subscription to services like ChatGPT Plus that force them to use a specific model. AfterIntelligence solves this entirely: bring your own key, use any model, pay nothing extra.

---

## 3. Goals & Success Metrics

| Goal | Metric | Target (6 months post-launch) |
|---|---|---|
| User adoption | Monthly active users | 5,000+ |
| Retention | 30-day return rate | ≥ 40% |
| Engagement | Avg. sessions per week per user | ≥ 3 |
| Google Drive adoption | % users connecting Google Drive | ≥ 70% |
| Performance | LCP (Largest Contentful Paint) | < 2.5s |
| Animation quality | User-rated "feels premium" | ≥ 4.2 / 5 |

---

## 4. Non-Goals

- AfterIntelligence does NOT resell API access or act as a proxy service for anonymous users.
- AfterIntelligence does NOT store chat history on its own servers (zero-knowledge design).
- AfterIntelligence does NOT generate or provide API keys — it only consumes them.
- AfterIntelligence does NOT support mobile apps at v1.0 (web-only, but fully responsive).

---

## 5. Tech Stack

| Layer | Technology | Justification |
|---|---|---|
| **Frontend Framework** | Astro.js 4.x | Islands architecture; blazing-fast static shell + hydrated interactive zones |
| **CSS** | Tailwind CSS v4 | Native cascade layers, zero-config content detection, CSS variables integration |
| **Runtime / API Routes** | Node.js (Astro SSR with Node adapter) | Server-side API key proxying without exposing keys to the browser |
| **Authentication** | Clerk | Pre-built animated auth UI, social OAuth, MFA, session management |
| **Database** | Supabase (PostgreSQL) | Stores ONLY: user profile, API keys (encrypted), usage logs, billing snapshots |
| **Chat Storage** | User's Google Drive (OAuth 2.0) | Chats stored as JSON files in a dedicated `AfterIntelligence/chats/` Drive folder |
| **AI Providers** | OpenRouter, OpenAI, Anthropic, Google Gemini, NVIDIA NIM | Via provider SDKs or REST; keys provided by user |
| **Animations** | CSS custom animations + Framer Motion (via React islands) | Space-grade, 60fps; streaming text typewriter; particle systems |
| **Deployment** | Vercel (Astro Node SSR) | Edge functions, instant rollbacks, great Astro support |

---

## 6. Design System — Space Theme

### 6.1 Color Palette

| Token | Hex | Usage |
|---|---|---|
| `--color-void` | `#030508` | Page background — deep space |
| `--color-nebula` | `#0d1117` | Card / panel backgrounds |
| `--color-star` | `#ffffff` | Primary text |
| `--color-pulsar` | `#00d4ff` | Primary accent (electric cyan — matches AfterLink brand) |
| `--color-aurora` | `#7c3aed` | Secondary accent (deep violet) |
| `--color-corona` | `#f59e0b` | Warning states, billing alerts |
| `--color-supernova` | `#ef4444` | Error states, quota exceeded |
| `--color-dim` | `#6b7280` | Muted text, placeholders |
| `--color-border` | `#1f2937` | Subtle borders, dividers |
| `--gradient-cosmos` | `linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%)` | Hero text, CTAs |

### 6.2 Typography

| Role | Font | Source |
|---|---|---|
| Display / Hero | `Orbitron` | Google Fonts — futuristic, space-native |
| Body / UI | `Inter` | Google Fonts — clean, readable |
| Code / Monospace | `JetBrains Mono` | Google Fonts — terminal aesthetic for API keys, code blocks |

### 6.3 Motion Principles

| Principle | Rule |
|---|---|
| **Entry animations** | All cards, panels, and modals fade + slide in from Y+20px, 400ms ease-out |
| **Streaming text** | LLM tokens appear one-by-one with a blinking cursor; cursor fades after stream ends |
| **Particle background** | 200 tiny white dots on canvas; parallax on mouse move; subtle nebula fog layers |
| **Page transitions** | Astro View Transitions API — cross-fade with 300ms |
| **Hover states** | Cards: `box-shadow` glow in `--color-pulsar` at 30% opacity; scale 1.02 |
| **Loading states** | Pulsing ring spinner in cyan; skeleton loaders for chat history |
| **Reduced motion** | All animations respect `prefers-reduced-motion: reduce` |

---

## 7. Information Architecture

```
afterintelligence.app/
├── / (Landing Page)
├── /login
├── /signup
├── /dashboard
│   ├── /chat (new conversation)
│   ├── /chat/:id (existing conversation)
│   ├── /history (Google Drive chat browser)
│   ├── /keys (API key manager)
│   ├── /usage (usage & billing monitor)
│   └── /settings (profile, theme, Drive connection)
└── /docs (embedded quick-start guide)
```

---

## 8. Pages & Features

### 8.1 Landing Page (`/`)

**Goal:** Convert visitors in under 10 seconds.

**Sections:**

1. **Hero Section**
   - Animated starfield / particle canvas background
   - Headline: `"Your AI Keys. Infinite Intelligence."` in Orbitron with cosmos gradient
   - Sub-headline: `"Connect your OpenAI, Anthropic, Google, or OpenRouter key and start chatting — no subscriptions, no lock-in."`
   - Two CTAs: `[Start Free]` (Clerk sign-up) · `[See Demo]` (scroll to feature demo)
   - Floating mock chat window below headline, showing a live typewriter demo with a fake LLM response

2. **Supported Providers Section**
   - Animated logo row: OpenAI · Anthropic · Google · OpenRouter · NVIDIA NIM · Mistral · Cohere
   - Logos fade in on scroll with stagger

3. **Features Section** (3-column grid)
   - 🔑 Bring Your Own Keys
   - 💬 Chat with Any Model
   - 📂 Chats on YOUR Google Drive
   - 📊 Real-Time Usage Monitoring
   - 🆓 Free Tier Friendly
   - 🔒 Zero-Knowledge Design

4. **How It Works** (3-step visual)
   - Step 1: Sign up with Clerk
   - Step 2: Paste your API key
   - Step 3: Start chatting

5. **Provider Comparison Table**
   - Shows free tier models (GPT-4o-mini free tier, Gemini Flash free, OpenRouter free models, etc.)

6. **CTA Footer Band** — "Ready to launch?" with sign-up button

---

### 8.2 Login Page (`/login`)

- Full-screen starfield background (animated canvas)
- Centered Clerk `<SignIn>` component with custom appearance overrides:
  - Background: `--color-nebula`
  - Accent: `--color-pulsar`
  - Font: Inter
- Entry animation: panel slides in from Y+40, opacity 0→1, 500ms
- Floating constellation dots animated behind the panel
- Tagline above the form: `"Welcome back, explorer."` in Orbitron

---

### 8.3 Sign-Up Page (`/signup`)

- Same space background as `/login`
- Clerk `<SignUp>` component with same custom styling
- Entry animation: panel fades in with a brief scale 0.95→1.0 spring
- Tagline: `"Begin your mission."` in Orbitron
- Below form: micro-text listing privacy promise — "We never store your chats."

---

### 8.4 Dashboard — Chat Interface (`/dashboard/chat`)

This is the core product page.

**Layout:**

```
┌─────────────────────────────────────────────────────┐
│  Sidebar (260px)          │  Chat Area               │
│  ─────────────────        │  ────────────────────    │
│  [New Chat]               │  [Model Picker Bar]      │
│  Chat History (Drive)     │  Messages Scroll Area    │
│  ─────────────────        │  [Streaming response]    │
│  Usage Mini-Widget        │  [Input Bar + Send]      │
└─────────────────────────────────────────────────────┘
```

**Sidebar:**
- Logo: `AfterIntelligence` in Orbitron
- `+ New Chat` button (cyan gradient, hover glow)
- Chat history list fetched from Google Drive (folder: `AfterIntelligence/chats/`)
  - Each item shows: title (first user message truncated), model used, date
  - Items animate in on load with stagger
- Bottom: mini usage bar (tokens used / limit) with a glowing progress ring

**Model Picker Bar (top of chat area):**
- Dropdown listing all models grouped by provider:
  - **Free** group: `gpt-4o-mini (free)`, `gemini-1.5-flash (free)`, `openrouter/auto (free tier)`
  - **Paid** group: `gpt-4o`, `claude-3.5-sonnet`, `gemini-1.5-pro`, `nvidia/llama-3.1-nemotron-70b`, etc.
- Badge next to each: green `FREE` or amber `PAID`
- Current selected model shown in navbar with its provider icon

**Chat Messages Area:**
- User messages: right-aligned, `--color-nebula` bubble with cyan left border
- Assistant messages: left-aligned, dark background, markdown rendered (with syntax highlighting via Shiki)
- **LLM Streaming Animation:** tokens stream in character-by-character with a blinking `▋` cursor that disappears when stream ends
- Timestamps shown on hover
- Copy button per message (clipboard icon, appears on hover)

**Input Bar:**
- Multi-line textarea, auto-resize
- `Send` button: glowing cyan, morphs to a spinner during generation
- Keyboard shortcut: `Ctrl+Enter` to send
- Model token counter shown below textarea: `~340 tokens · $0.0002 est.`
- Attach button (future: image support for vision models)

**Chat Persistence (Google Drive):**
- On each assistant response completion, the full conversation JSON is saved to `AfterIntelligence/chats/<chat-id>.json` on user's Google Drive
- Schema:

```json
{
  "id": "chat_abc123",
  "title": "Explain quantum entanglement",
  "model": "gpt-4o",
  "provider": "openai",
  "created_at": "2026-06-04T10:00:00Z",
  "updated_at": "2026-06-04T10:15:00Z",
  "messages": [
    { "role": "user", "content": "Explain quantum entanglement", "ts": "..." },
    { "role": "assistant", "content": "...", "ts": "...", "tokens": 420 }
  ]
}
```

---

### 8.5 API Key Manager (`/dashboard/keys`)

**Purpose:** Securely store and manage user-provided API keys.

**Features:**
- Add key for each provider: OpenAI, Anthropic, Google, OpenRouter, NVIDIA NIM, Mistral, Cohere
- Keys stored in Supabase, encrypted at rest using AES-256 (column-level encryption via Supabase Vault)
- Key is masked on display: `sk-•••••••••••••••••••••abc123`
- Test button per key — runs a cheap test call (`/v1/models` or equivalent) and shows ✅ Valid / ❌ Invalid
- Delete key button with confirmation modal
- "Active" toggle — disable a key without deleting it

**Free vs Paid Indicator:**
- Each provider card shows: free tier limits, link to get a free key, and current key status
- Provider cards animate in on page load with stagger

---

### 8.6 Usage & Billing Monitor (`/dashboard/usage`)

**Purpose:** Help users track their API spending and avoid surprise bills.

**Layout — 3 sections:**

**1. Overview Cards (top row)**
- Total tokens used this month
- Estimated total cost this month ($ value)
- Most used model
- Requests made today

**2. Usage Charts (middle)**
- Line chart: daily token usage over the past 30 days (using Chart.js via React island)
- Bar chart: cost breakdown by provider
- Both charts use space theme colors: cyan lines on dark background with aurora grid lines

**3. Per-Provider Breakdown Table (bottom)**

| Provider | Model Used | Tokens | Est. Cost | Free Tier Left |
|---|---|---|---|---|
| OpenAI | gpt-4o-mini | 45,200 | $0.07 | 12,800 remaining |
| Anthropic | claude-haiku | 22,100 | $0.03 | — |
| OpenRouter | auto | 8,400 | $0.00 | Free |

**Usage Data Source:**
- Logged to Supabase table `usage_logs` after every API call: `{user_id, provider, model, prompt_tokens, completion_tokens, cost_usd, created_at}`
- Costs calculated using a static pricing table stored in the app (updated manually per provider pricing changes)

**Alerts:**
- User can set a monthly spending cap (stored in Supabase `user_settings`)
- If 80% of cap is reached: amber banner notification
- If 100% reached: red banner + chat input disabled until user raises limit

---

### 8.7 Settings (`/dashboard/settings`)

**Sections:**

1. **Profile** — Display name, avatar (from Clerk), email
2. **Google Drive Connection**
   - Connect / Disconnect Google Drive OAuth
   - Shows: connected email, Drive quota used by AfterIntelligence folder
   - Folder path shown: `My Drive / AfterIntelligence / chats /`
3. **Appearance**
   - Theme: Space (default) | Minimal Dark | Minimal Light *(v1.1 addition)*
   - Font size: Small / Medium / Large
4. **Notifications**
   - Email alerts for billing threshold
   - Browser push notifications for long-running completions
5. **Data & Privacy**
   - "Delete all AfterIntelligence files from my Google Drive" — confirmation modal
   - "Delete my AfterIntelligence account" — Clerk account deletion + Supabase data wipe

---

## 9. Database Schema (Supabase)

### Table: `users`
```sql
id           uuid PRIMARY KEY  -- matches Clerk user ID
email        text NOT NULL
display_name text
created_at   timestamptz DEFAULT now()
updated_at   timestamptz DEFAULT now()
drive_connected boolean DEFAULT false
drive_email  text
monthly_cap_usd numeric(10,4) DEFAULT 10.00
```

### Table: `api_keys`
```sql
id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id      uuid REFERENCES users(id) ON DELETE CASCADE
provider     text NOT NULL  -- 'openai' | 'anthropic' | 'google' | 'openrouter' | 'nvidia' | 'mistral' | 'cohere'
key_encrypted text NOT NULL  -- AES-256 encrypted via Supabase Vault
key_hint     text           -- last 6 chars of key for display
is_active    boolean DEFAULT true
created_at   timestamptz DEFAULT now()
```

### Table: `usage_logs`
```sql
id                uuid PRIMARY KEY DEFAULT gen_random_uuid()
user_id           uuid REFERENCES users(id) ON DELETE CASCADE
provider          text NOT NULL
model             text NOT NULL
prompt_tokens     integer NOT NULL
completion_tokens integer NOT NULL
total_tokens      integer GENERATED ALWAYS AS (prompt_tokens + completion_tokens) STORED
cost_usd          numeric(10,6) NOT NULL
created_at        timestamptz DEFAULT now()
```

### Table: `user_settings`
```sql
user_id            uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE
theme              text DEFAULT 'space'
font_size          text DEFAULT 'medium'
monthly_cap_usd    numeric(10,4) DEFAULT 10.00
billing_alert_pct  integer DEFAULT 80
```

**Row-Level Security:** All tables have RLS enabled. Users can only read/write their own rows.

---

## 10. API Routes (Astro SSR Endpoints)

| Route | Method | Purpose |
|---|---|---|
| `/api/chat/stream` | POST | Proxy chat request to provider, stream response |
| `/api/keys` | GET / POST / DELETE | CRUD for user API keys |
| `/api/usage` | GET | Fetch usage logs for dashboard |
| `/api/drive/connect` | GET | Initiate Google OAuth flow |
| `/api/drive/callback` | GET | Handle OAuth callback, store refresh token |
| `/api/drive/chats` | GET | List chat files from user's Drive |
| `/api/drive/chats/:id` | GET / PUT | Read / save a chat JSON file |
| `/api/providers/models` | GET | Return list of supported models per provider |

**Chat Streaming Implementation:**

```typescript
// src/pages/api/chat/stream.ts
import type { APIRoute } from 'astro';

export const POST: APIRoute = async ({ request, locals }) => {
  const { messages, model, provider } = await request.json();
  const userId = locals.auth.userId; // Clerk server-side auth

  // Fetch encrypted key from Supabase → decrypt → call provider
  // Return as ReadableStream (SSE)

  const stream = new ReadableStream({
    async start(controller) {
      // Stream tokens from provider SDK
      // Log usage to Supabase on completion
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    }
  });
};
```

---

## 11. Supported Providers & Models

### Free Tier Models (highlighted in UI)

| Provider | Model | Free Limit |
|---|---|---|
| OpenRouter | Multiple (auto) | $5 credits on sign-up |
| Google AI Studio | `gemini-1.5-flash` | 15 RPM, 1M tokens/day |
| Google AI Studio | `gemini-1.5-pro` | 2 RPM, 32K tokens/day |
| OpenAI | `gpt-4o-mini` | Limited via free tier key |
| NVIDIA NIM | `llama-3.1-nemotron-70b` | Free tier credits |
| Mistral | `mistral-7b-instruct` | Free API via La Plateforme |

### Paid Models (supported)

| Provider | Models |
|---|---|
| OpenAI | gpt-4o, gpt-4-turbo, o1, o1-mini |
| Anthropic | claude-opus-4, claude-sonnet-4, claude-haiku-4 |
| Google | gemini-1.5-pro, gemini-2.0-flash |
| NVIDIA NIM | llama-3.1-405b, mistral-large |
| OpenRouter | All 200+ models via unified API |
| Cohere | command-r-plus |
| Mistral | mistral-large, mixtral-8x22b |

---

## 12. Authentication Flow (Clerk)

```
User visits /login
  → Clerk renders animated SignIn component
  → User signs in (email/password or Google SSO)
  → Clerk issues session JWT
  → Astro middleware validates JWT on SSR requests via `@clerk/astro`
  → On first login: create row in Supabase `users` table
  → Redirect to /dashboard/chat
```

**Clerk Configuration:**
- Enable: Email/password, Google OAuth
- Custom appearance: dark theme, cyan accent, Inter font
- Redirect URLs: `/dashboard/chat` on sign-in/sign-up

---

## 13. Google Drive OAuth Flow

```
User clicks "Connect Google Drive" in /dashboard/settings
  → /api/drive/connect → Google OAuth consent screen
    (scopes: drive.file — only access files AfterIntelligence creates)
  → User approves
  → /api/drive/callback
    → Store refresh_token encrypted in Supabase `users.drive_refresh_token`
    → Create folder: "AfterIntelligence/chats/" in Drive if not exists
    → Set users.drive_connected = true
  → Redirect back to settings with success toast
```

**Privacy Note:** AfterIntelligence requests only `https://www.googleapis.com/auth/drive.file` scope — it can only see files it created, never the user's full Drive.

---

## 14. Project File Structure

```
afterintelligence/
├── astro.config.mjs
├── tailwind.config.mjs
├── package.json
├── .env.example
│
├── src/
│   ├── pages/
│   │   ├── index.astro             # Landing page
│   │   ├── login.astro             # Clerk SignIn
│   │   ├── signup.astro            # Clerk SignUp
│   │   ├── dashboard/
│   │   │   ├── chat.astro          # Main chat page (shell)
│   │   │   ├── chat/[id].astro     # Existing chat
│   │   │   ├── history.astro       # Drive chat browser
│   │   │   ├── keys.astro          # API key manager
│   │   │   ├── usage.astro         # Billing/usage
│   │   │   └── settings.astro      # Settings
│   │   └── api/
│   │       ├── chat/stream.ts
│   │       ├── keys/index.ts
│   │       ├── usage/index.ts
│   │       └── drive/
│   │           ├── connect.ts
│   │           ├── callback.ts
│   │           └── chats/index.ts
│   │
│   ├── components/
│   │   ├── landing/
│   │   │   ├── Hero.astro
│   │   │   ├── ParticleCanvas.tsx  # React island
│   │   │   ├── ProviderLogos.astro
│   │   │   └── FeatureGrid.astro
│   │   ├── chat/
│   │   │   ├── ChatSidebar.tsx     # React island (dynamic)
│   │   │   ├── ChatWindow.tsx      # React island (streaming)
│   │   │   ├── ModelPicker.tsx     # React island
│   │   │   ├── MessageBubble.tsx
│   │   │   └── StreamingText.tsx   # Typewriter animation
│   │   ├── dashboard/
│   │   │   ├── UsageChart.tsx      # Chart.js React island
│   │   │   ├── KeyCard.tsx
│   │   │   └── BillingAlert.tsx
│   │   └── ui/
│   │       ├── Button.astro
│   │       ├── Modal.tsx
│   │       ├── Toast.tsx
│   │       └── SpaceBackground.astro
│   │
│   ├── lib/
│   │   ├── supabase.ts             # Supabase client
│   │   ├── clerk.ts                # Clerk server helpers
│   │   ├── encryption.ts           # AES-256 key encrypt/decrypt
│   │   ├── providers/
│   │   │   ├── openai.ts
│   │   │   ├── anthropic.ts
│   │   │   ├── google.ts
│   │   │   ├── openrouter.ts
│   │   │   └── nvidia.ts
│   │   ├── drive.ts                # Google Drive API helpers
│   │   └── pricing.ts              # Static token cost table
│   │
│   ├── middleware.ts               # Clerk auth middleware
│   └── styles/
│       ├── global.css              # Tailwind v4 + CSS variables
│       └── animations.css          # Keyframes, particle styles
│
└── public/
    ├── favicon.svg                 # AfterIntelligence logo (space/orbit motif)
    └── fonts/                      # Self-hosted subset of Orbitron
```

---

## 15. Environment Variables

```bash
# Clerk
PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...

# Supabase
PUBLIC_SUPABASE_URL=https://xyz.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Supabase Vault (for key encryption)
ENCRYPTION_KEY=<32-byte hex>

# Google OAuth (for Drive)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://afterintelligence.app/api/drive/callback

# App
PUBLIC_APP_URL=https://afterintelligence.app
```

---

## 16. Phased Roadmap

### v1.0.0 — Foundation (8 weeks)
- [ ] Landing page with particle animation + all sections
- [ ] Clerk auth (sign-up, login, animated pages)
- [ ] Supabase setup with RLS, all tables
- [ ] API key manager (CRUD, AES-256 encryption, test button)
- [ ] Chat interface with streaming (OpenAI + Anthropic providers)
- [ ] Google Drive OAuth + save/load chat JSON
- [ ] Usage logging to Supabase (basic)
- [ ] Deploy to Vercel

### v1.1.0 — Full Provider Support + Usage Dashboard (4 weeks)
- [ ] All 7 providers integrated (Google, OpenRouter, NVIDIA NIM, Mistral, Cohere)
- [ ] Full usage dashboard with Chart.js charts
- [ ] Billing cap alerts
- [ ] Free tier model badges + provider setup guides
- [ ] Settings page

### v1.2.0 — Polish + Social (4 weeks)
- [ ] Shared chat links (generates public read-only Drive link)
- [ ] System prompt templates library
- [ ] Keyboard shortcuts modal
- [ ] Dark/light theme toggle
- [ ] Landing page demo with live typewriter showcase
- [ ] Waitlist/referral system

### v2.0.0 — Power Features (Q1 2027)
- [ ] Multi-modal: image upload for vision models
- [ ] AI Agents: multi-step tool-use chat with custom tool definitions
- [ ] Team/org accounts: shared key pools
- [ ] Embeddings + RAG: chat with your own documents (stored in Drive)
- [ ] Mobile PWA

---

## 17. Security Considerations

| Concern | Mitigation |
|---|---|
| API key exposure | Keys never sent to browser; decrypted only in SSR server context; encrypted at rest in Supabase Vault |
| Chat privacy | Chats stored only on user's own Google Drive; AfterIntelligence servers never hold chat data |
| Auth | Clerk handles all auth; CSRF, session rotation, MFA all built-in |
| Drive scope creep | Only `drive.file` scope requested — AfterIntelligence cannot access user's pre-existing Drive files |
| RLS bypass | All Supabase tables have RLS; service role key only used server-side in SSR context |
| Cost abuse | Monthly cap system + alert system prevents accidental runaway API costs |

---

## 18. Accessibility

- All interactive elements keyboard-accessible
- `aria-label` on all icon-only buttons
- Focus-visible ring in `--color-pulsar`
- Color contrast ≥ 4.5:1 for all body text
- `prefers-reduced-motion` respected — all animations disabled for users who need it
- Screen reader landmarks: `<main>`, `<nav>`, `<aside>` used correctly

---

## 19. Open Questions

1. Should users be able to share API keys across team members in v1.0 or defer to v2.0?
2. OpenRouter provides access to most models under one key — should we suggest OpenRouter-first onboarding to reduce friction?
3. Should the Drive folder structure be flat (`chats/*.json`) or organized by date (`chats/2026/06/*.json`)?
4. Do we implement a local-only mode (IndexedDB fallback) for users who don't want to connect Google Drive?

---

## 20. References

- [Astro.js Docs](https://docs.astro.build)
- [Tailwind CSS v4 Docs](https://tailwindcss.com/docs)
- [Clerk Astro SDK](https://clerk.com/docs/references/astro/overview)
- [Supabase Vault](https://supabase.com/docs/guides/database/vault)
- [Google Drive API — drive.file scope](https://developers.google.com/drive/api/guides/api-specific-auth)
- [OpenRouter API](https://openrouter.ai/docs)
- [NVIDIA NIM](https://developer.nvidia.com/nim)

---

*This document is owned by Javali Ajayakumar. AfterIntelligence is an original product concept under active development. All provider names are trademarks of their respective owners.*
