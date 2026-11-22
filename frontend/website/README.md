# NEXAURA — Web Frontend

The modern React single-page application (SPA) for **NEXAURA**, providing real-time document reasoning, deadline radar, and multi-agent conversational assistance with click-to-verify evidence citations.

---

## 🚀 Key Features

- **Ares Particle Orb (`AIOJASOrb.tsx`, `AIOJASOrbWidget.tsx`)**:
  - 60 FPS CSS physics animations (breathing, rotation, bobbing, dynamic wave bars) adapted from Ares AI.
  - Multi-state reactive glowing halos (Idle Cyan, Thinking Amber, Listening Emerald, Speaking Purple, Error Crimson).
  - Web Speech API integration: SpeechRecognition microphone dictation and SpeechSynthesis read-aloud voice playback.
- **Modular Dashboard Architecture**:
  - `WelcomeSection.tsx`: Personalized greeting, document statistics, and brand badge.
  - `DocumentCarousel.tsx`: Horizontal snap-scroll carousel with document cards, status badges, and deadline indicators.
  - `QuickActions.tsx`: 2x2 action tile grid (Upload, Ask NEXAURA, Analyze, Find Deadlines).
  - `UpcomingDeadlines.tsx`: Priority-ranked compliance deadlines with countdown chips.
  - `RecentAnalyses.tsx`: AI document analysis summaries.
- **Document Review & Grounded Citations**:
  - Full PDF and image preview side-by-side with extracted clauses and technical features.
  - Click-to-verify evidence provenance: clicking an AI claim instantly highlights the supporting source text and page.
- **Vault-Wide Semantic Intelligence**:
  - Cross-document conversational Q&A via `POST /documents/chat`, providing grounded answers across all uploaded files.
- **Action Plans & Print-Ready Export**:
  - Step-by-step compliance checklist with interactive confirmation gates.
  - One-click PDF compilation via `jsPDF`.

---

## 🛠️ Tech Stack

- **Framework**: React 19, Vite 8
- **Language**: TypeScript & Modern JSX
- **Styling**: Tailwind CSS v4, custom CSS physics animations (`src/styles/ai-ojas-orb.css`)
- **Icons**: Lucide React
- **Routing**: React Router 7 with client-side history navigation
- **Speech**: HTML5 Web Speech API (Recognition + Synthesis)

---

## 🏃 Running the Frontend

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (optional, defaults to http://localhost:4000)
cp .env.example .env

# 3. Start development server
npm run dev
```

Build for production:
```bash
npm run build
```
*(Build artifact generated in `dist/` and served by Express 5 backend in production)*
