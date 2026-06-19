# AfterIntelligence 🛸

AfterIntelligence is a space-themed, premium AI chat platform where users bring their own API keys (OpenAI, Anthropic, Google, OpenRouter, NVIDIA NIM, Mistral, Cohere) and use them through a polished, responsive web application. 

Chats are stored **ONLY on the user's personal Google Drive** (via secure OAuth 2.0 `drive.file` scope). The platform never stores user chat history on its own servers, satisfying zero-knowledge privacy requirements.

## 🌌 Tech Stack
- **Framework:** Astro.js 4.x (SSR with Node.js Adapter) + React islands (`client:load`)
- **CSS:** Tailwind CSS v4 with custom CSS variables
- **Auth:** Clerk (`@clerk/astro`) for session guard and middleware protection
- **Database:** Supabase (PostgreSQL) — stores user profile metadata, encrypted API keys, and aggregated usage logs
- **Animations:** Framer Motion (React islands) + CSS Keyframes
- **Charts:** Chart.js + `react-chartjs-2`
- **Markdown:** `react-markdown` + `react-syntax-highlighter` (oneDark theme for code snippets)

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in the required keys:
```bash
cp .env.example .env
```

### 3. Initialize Database Schema
Run the SQL script located in [schema.sql](file:///C:/Users/javal/Videos/AfterIntelligence/supabase/schema.sql) directly in your Supabase project's SQL editor to initialize tables and enable Row-Level Security (RLS) policies.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:4321](http://localhost:4321) in your browser.

---

## 🔑 Key Features
- **Bring Your Own Keys:** Connect keys, tested locally, encrypted with AES-256-GCM before saving to Supabase.
- **Google Drive Storage:** All conversations are saved as JSON files in a dedicated `AfterIntelligence/chats/` directory in your Drive.
- **Monthly Spending Caps:** Restrict chat requests dynamically if token costs exceed settings thresholds.
- **Interactive Space Backdrop:** programmatic animated canvas with mouse gravity attraction and drifting nebulae.
