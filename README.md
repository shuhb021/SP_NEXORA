# NEXAURA — Beyond Information. Into Intelligence.
### AI-POWERED DOCUMENT & LIFE INTELLIGENCE

**NEXAURA** is an intelligent document reasoning and life admin navigator that transforms complex, bureaucratic, or confusing documents (insurance denials, legal notices, tax assessments, contracts, summons, and tenancy agreements) into crystal-clear plain-English explanations, proactive deadline tracking, and actionable checklists — with every AI claim traceable directly back to verifiable source text.

---

## 🌟 Key Capabilities & Architecture

- **Ares Particle Orb & Voice Assistant**: 60 FPS physics-animated cybernetic orb with reactive state colors (Idle Cyber-Cyan, Thinking Amber, Listening Emerald, Speaking Purple, Error Crimson), integrated Web Speech STT dictation & TTS reading.
- **Modern Modular Dashboard**: Horizontal snap-carousel for indexed documents, 2x2 Quick Actions, Upcoming Deadlines radar with urgency scoring, and Recent AI Analyses.
- **Native Android Experience (`android/`)**: React Native + Expo app with native Animated NexaOrb, dedicated interactive modal assistant sheet, deadline push notifications, and biometric-ready authentication.
- **ORC Local Document Intelligence Core (`ORC/`)**: Local FastAPI daemon integrating Windows Native Media OCR, PyMuPDF, hierarchical clause parsing, technical feature mining, and Okapi BM25 + dense vector hybrid retrieval (RRF k=60) powered by local Ollama LLMs with Google Gemini Flash fallback.
- **Zero-Hallucination Grounded Citations**: Every explanation, deadline, or requirement links directly to exact clauses, paragraphs, and pages in the original document.

---

## 📁 Repository Structure

```
NEXAURA/
├── android/             # Expo + React Native mobile application with native NexaOrb & assistant sheet
├── backend/             # Express 5 + MongoDB API gateway — auth, storage, Gemini & ORC bridge
├── frontend/
│   └── website/         # React + Vite + Tailwind CSS SPA with Ares Orb & modular dashboard
├── ORC/                 # Local Document Intelligence & Multi-Agent Daemon (FastAPI + Ollama)
├── architecture_diagrams/ # 8 architectural diagrams in PNG, SVG, and Mermaid formats
├── Dockerfile           # Production container configuration
├── docker-compose.yml   # Multi-service container orchestration
├── package.json         # Root scripts & unified task runner
└── start.js             # Single-terminal concurrent full-stack launcher
```

---

## 🚀 Quick Start

### Option 1: Unified Single-Terminal Runner (Recommended)

Run backend, frontend, and ORC intelligence together with unified logging:

```bash
# 1. Install all dependencies
npm run install:all

# 2. Build production assets & start servers
node start.js
```

### Option 2: Individual Service Startup

#### 1. Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env   # configure MONGODB_URI, JWT_SECRET, GEMINI_API_KEY
node src/index.js      # runs on http://localhost:4000
```

#### 2. Frontend Web App (`frontend/website/`)
```bash
cd frontend/website
npm install
npm run dev            # runs on http://localhost:5173
```

#### 3. Android Mobile App (`android/`)
```bash
cd android
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL to your LAN IP (e.g. http://192.168.1.5:4000)
npx expo start         # scan QR code in Expo Go
```

#### 4. Local ORC Intelligence Daemon (`ORC/`)
```bash
cd ORC
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
python run.py            # runs on http://127.0.0.1:8000
```

---

## 🐳 Docker Deployment

To build and host NEXAURA with Docker:

```bash
docker-compose up --build
```

Access the web interface at `http://localhost:4000`.

---

## 🔒 Security & Privacy

- Document uploads are processed locally first via ORC; user uploaded PDFs are safely excluded from version control via `.gitignore`.
- Authentication uses bcrypt password hashing (12 salt rounds), rate limiting (20 requests / 15 minutes on `/auth/*`), and secure JWT bearer tokens.
- Safe client-side routing and anti-enumeration error handling are enforced across both Web and Android clients.
