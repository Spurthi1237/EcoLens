# EcoLens — Personal Carbon Intelligence & Visual Audit System
> **DSU Hackathon Submission** &bull; An intelligent, localized personal carbon ledger powered by Google Gemini Vision and interactive behavioral modeling.

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Google Gemini](https://img.shields.io/badge/AI-Gemini%20Flash-4285F4?style=flat&logo=google)](https://ai.google.dev/)
[![Prisma](https://img.shields.io/badge/Database-Prisma%20SQLite-2D3748?style=flat&logo=prisma)](https://www.prisma.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 🌿 Overview

Most carbon calculators rely on generic annual averages, abstract global formulas, and disconnected questionnaires that fail to drive daily behavioral change.

**EcoLens** is an editorial, field-journal-inspired personal carbon accounting platform tailored specifically for **urban Indian lifestyles (centered on Bengaluru)**. It connects real daily decisions—from BESCOM electricity consumption and scooter commutes to South/North Indian dietary staples—with multimodal computer vision and a grounded conversational AI coach.

---

## ✨ Key Features

### 1. 📖 Personal Carbon Field Ledger
- **Continuous 30-Day Activity Accounting**: Tracks lifestyle emissions across four primary categories: **Energy, Transport, Food, and Waste**.
- **Localized Indian Benchmarks**: Real-time comparison against the urban Indian baseline (160 kg CO₂e/month) with equivalent metric translations (e.g., equivalent kilometers of clean Namma Metro transit).
- **Ambient Urban Context**: Displays live ambient AQI and particulate telemetry (Silk Board & ORR corridor tracking) highlighting how individual transport choices impact local micro-exposure.

### 2. 📸 Snap & Scan (Multimodal Computer Vision)
- **Visual Footprint Classifier**: Powered by **Google Gemini Vision**, users can take a photo of meal plates, grocery hauls, transport scenes, appliances, or packaging waste to instantly classify carbon impact.
- **Client-Side Optimization**: Automatically downscales images on an HTML5 canvas to a 1024px maximum dimension with an 8MB rejection guard for sub-second uploads.
- **Database Factor Cross-Referencing**: Matches detected items against an embedded SQLite emission factor registry (`co2Kg = quantity * co2PerUnit`).
- **Unmapped Item Estimation**: Generates dynamic estimates flagged with an `ESTIMATED` tag when items are not in the standard factor table.
- **Honest Empty State**: Gracefully handles blank or non-emitting scenes (e.g. walls, plain surfaces) returning *"No carbon-relevant items detected"* without hallucinations or fake data.
- **1-Click Ledger Commit**: Instantly adds scanned items directly into your active footprint ledger.

### 3. 🧪 Digital Twin Scenario Simulator
- **Interactive Lifestyle Levers**: Model the impact of high-leverage interventions before committing:
  - *Namma Metro Transit Switch*: Replace 12 km daily petrol scooter rides with metro transit.
  - *Dietary Adjustment*: Shift to 3 vegetarian days per week.
  - *Rooftop Solar Integration*: Simulate 3 kW solar offset on monthly BESCOM grid draw.
  - *Phantom Load Mitigation*: Cut standby appliance draw.
- **Instant Projection Curves**: Real-time trajectory forecasts showing cumulative vs. daily reduction curves.
- **Twin Commitments**: Active scenario commitments dynamically flow into the AI coach’s system instructions.

### 4. 🤖 Grounded Green Coach (Conversational Intelligence)
- **Telemetry-Grounded System Prompt**: Ingests live database records into every prompt—quoting the exact 30-day footprint (`279.1 kg CO₂e`), top 5 emitting sources, and committed digital twin scenarios.
- **Strict Relevance Gate**:
  - **On-Topic**: Discusses energy efficiency, meal substitutions, transit alternatives, and lifestyle changes, ending with a formatted 3-step action plan titled `"This week:"`.
  - **Off-Topic Deflection**: Sports trivia, news, or unrelated questions are politely deflected in one friendly line suggesting the user's top emission source (e.g., BESCOM electricity).
- **Real Streaming & Typographic Caret**: Clean character-by-character ink typing stream with zero silent fallbacks.

---

## 🛠️ Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Framework** | **Next.js 16.4 (App Router, Turbopack, React 19)** |
| **Artificial Intelligence** | **Google Gemini 3.5 Flash / Flash Lite** (Multimodal Vision & Chat) |
| **Database & ORM** | **SQLite** with **Prisma ORM** |
| **Data Visualization** | **Recharts** (Area charts, bar distributions) |
| **Styling & Design System** | **Tailwind CSS + Vanilla CSS** adhering to the *"Field Journal"* palette (`#F7F4EC`, `#1E4633`, `#3E7C4F`, `#D9A441`, `#8C3A2B`) |
| **Icons** | **Lucide React** |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (version 20 or higher)
- [Git](https://git-scm.com/)
- A free [Google Gemini API Key](https://aistudio.google.com/app/apikey)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Spurthi1237/EcoLens.git
   cd EcoLens
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy the example environment file or create a `.env` / `.env.local` file in the root directory:
   ```bash
   cp .env.example .env.local
   ```
   Add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Initialize the SQLite Database**:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

5. **Start the Development Server**:
   ```bash
   npm run dev
   ```

6. **Open in Browser**:
   Visit [http://localhost:3000](http://localhost:3000) to view your local EcoLens instance.

---

## 📁 Project Structure

```
├── prisma/
│   ├── dev.db             # Local SQLite database (seeded baseline)
│   ├── schema.prisma      # Prisma schema (EmissionFactor, Activity, Scenario, Message)
│   └── seed.ts            # 29 baseline Bengaluru activities & interventions
├── public/
│   └── samples/           # Sample audit images (chips, thali, street, blank wall)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── activities/ # Activity ingestion & ledger management
│   │   │   ├── ai-status/  # Live AI vs Demo mode status endpoint
│   │   │   ├── coach/      # Gemini Conversational Coach with relevance gating
│   │   │   ├── footprint/  # Ledger aggregation & category breakdown
│   │   │   ├── reset/      # 1-click baseline database re-seeding
│   │   │   ├── scan/       # Multimodal Gemini Vision audit endpoint
│   │   │   └── simulate/   # Digital twin mathematical forecasting
│   │   ├── coach/          # Green Coach conversational UI
│   │   ├── scan/           # Snap & Scan computer vision interface
│   │   ├── twin/           # Digital Twin interactive levers
│   │   ├── globals.css     # Field Journal tokens, palette, and animations
│   │   ├── layout.tsx      # Root layout with editorial font styles
│   │   └── page.tsx        # Field Ledger main dashboard
│   ├── components/
│   │   ├── AppShell.tsx    # Responsive shell and navigation
│   │   ├── CommandPalette.tsx # ⌘K fast navigation index
│   │   ├── LeafCelebration.tsx # Canvas leaf particle effect on twin commit
│   │   ├── Sidebar.tsx     # Persistent navigation with live AI status pill
│   │   └── Toast.tsx       # Severity-styled toast notification system
│   └── lib/
│       └── prisma.ts       # Singleton Prisma client instance
└── package.json
```

---

## 🔒 Security & Privacy

- Sensitive API credentials (`GEMINI_API_KEY`) are stored exclusively in `.env.local` and are strictly ignored by Git (`.gitignore`).
- Images are processed in-memory as Base64 strings through secure SSL channels and are never stored or leaked.

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
