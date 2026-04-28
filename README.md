# Maritime Security C3 System

A real-time maritime security C3 system that sensemakers threat intelligence for monitoring vessel behaviour, detecting anomalies, and managing intelligence gaps across Southeast Asian waters. Powered by an integrated AI assistant (C3 Assistant) that analyses patterns, proposes detection rules, and supports human-in-the-loop decision-making.

---

## Overview

The platform covers five core threat domains:

- **Shadow fleet & sanctions evasion** — AIS manipulation, flag-hopping, OFAC-linked operators
- **Piracy & armed robbery** — pattern detection in the Singapore Strait and Gulf of Guinea
- **Submarine cable infrastructure threats** — loitering, AIS-dark vessels near cable corridors
- **Hybrid / grey-zone maritime operations** — multi-domain incident correlation
- **Weapons proliferation** — cargo anomalies, sanctioned crew, port-of-origin risk

---

## Features

### Situation Picture (Dashboard)
Full-screen maritime map as the primary operations view. Includes:
- Live vessel layer (tracked and background contacts) with colour-coded threat levels
- Shipping lane overlays, submarine cable routes, risk zones, and port infrastructure
- Layer visibility controls (left side, below zoom buttons) to toggle each overlay on/off
- Statistics strip showing active anomalies, high-priority contacts, and incidents
- Breaking news banner with automatic C3 Assistant assessment
- C3 Assistant notification panel showing the latest AI intelligence update
- Alert feed (collapsed by default) — click any alert to dismiss it; bulk-dismiss all with the header button
- Vessel filter widget — appears when flag filters are active, showing applied filters with individual or bulk removal

### Vessel of Interest (VOI) Tracker
Detailed vessel browser ranked by threat score. For each vessel:
- Individual track map (Leaflet) with position history trail and animated position marker
- **Overview tab** — IMO/MMSI, flag, cargo, owner/operator, crew nationalities, ETA, analyst notes
- **Anomalies tab** — triggered detection rules with category, weight contribution, and triggered threat scenarios
- **Intelligence tab** — related news articles matched by vessel ID, scenario overlap, or name mention

### Anomaly Detection Rules
Full control over the detection rule library:
- Enable/disable rules individually; 17 rules across seven categories: `movement`, `identity`, `operational`, `cargo`, `crew`, `association`, `infrastructure`
- Per-rule parameter sliders to tune detection thresholds (e.g. minimum AIS dark duration, loitering speed, proximity radius)
- Statistics strip showing total rules, active rules, events today, and pending C3 Assistant recommendations
- **C3 Assistant Recommendation panel** — accept or reject proposed new rules and threshold changes directly from the manager

### Threat Assessment
Scenario-based composite scoring engine:
- Five predefined scenarios (Piracy, Floating IED, Shadow Fleet, Hybrid Maritime, Weapons Proliferation)
- Each scenario defines per-rule weight multipliers (editable via sliders, ×0.5–×3.0) and four alert thresholds (low / medium / high / critical)
- Vessel hit counts per scenario with radar chart visualisation
- Effective weight display updates live as multipliers are adjusted; colour-coded by severity

### Intelligence Feed
Open-source news articles enriched with C3 Assistant analysis:
- Relevance tagging (high / medium / low) with region and scenario cross-references
- Related vessel chips linking directly to VOI profiles
- **C3 Assistant Intelligence Summary panel** — aggregates key trends identified across all current intelligence reports
- Breaking news alerts automatically surface on the Dashboard

### Entity Browser (VVOCC)
Relational intelligence across five entity types:
- **Vessels** — ownership chain, flag history, sanction status, mini voyage route map
- **Voyages** — port calls, cargo, crew manifest, anomaly events
- **Operators / Companies** — sanction flags, vessel fleets, risk scores
- **Crew** — nationality, passport, vessel assignment, individual risk flags
- **Cargo** — hazard class, shipper/consignee, verification status
- **Generate Boarding Report** — C3 Assistant compiles a full boarding operations report for any selected vessel and posts a download link in the chat panel

### Information Gap Analysis
Intelligence collection gap tracker powered by continuous C3 Assistant scanning:
- Gaps categorised by priority (critical / high / medium / low) and type (`vessel_intel`, `ais_gap`, `news_followup`, `infrastructure`, `collection_req`)
- Per-gap C3 Assistant analysis with numbered suggested collection actions
- Related entity chips (vessel, news article) with direct navigation
- Mark as Collected / Reopen workflow
- Live scanning animation with last-scan timestamp and re-scan trigger

### C3 Assistant
Floating chat widget (bottom-right FAB) available on every page:
- Context-aware responses to natural-language queries (piracy risk, shadow fleet status, cable threats)
- Structured recommendations for new anomaly rules and scenario threshold changes
- Accept / Reject workflow with confirmation messages — accepted recommendations are applied immediately to the live detection framework
- **`/findvessel <name>`** slash command — autocompletes tracked vessel names; selecting a vessel pans the map and opens its detail panel
- **`/findvesselflag <country>`** slash command — autocompletes flag nations from all vessels on the map (tracked + background); selecting a country applies a flag filter showing only vessels of that nationality
- Unread badge count on the FAB when new messages arrive while the panel is closed
- Full light/dark mode support

---

## Top Bar

The top bar provides at-a-glance operational status across four sections:

| Section | Content |
|---|---|
| Demo Mode (left) | Toggle switch + running step counter |
| Tour C3 Assistant | Guided interactive tour of all C3 Assistant features |
| UTC Clock | Live HH:MM:SS time and date in UTC |
| Vessels Tracked | Count of tracked vessels of interest |
| Threat Level | CRITICAL / HIGH / NOMINAL with vessel count and dynamic colour |
| AOR | Area of Responsibility label (SE ASIA) |
| Alert Bell | Unacknowledged alert count badge |
| Dark Mode | Light / dark theme toggle |
| LIVE indicator | Pulsing green dot confirming live data feed |

---

## Tour C3 Assistant

A built-in guided tour (activated from the top bar) walks through all major C3 Assistant capabilities with a spotlight overlay and tooltip cards at each step:

| Step | Feature | Module |
|---|---|---|
| 1 | Welcome — overview of C3 Assistant | — |
| 2 | C3 Assistant FAB — the floating chat button | Map |
| 3 | Chat panel — conversation interface | Map |
| 4 | Message history — past interactions | Map |
| 5 | Slash commands — `/findvessel` and `/findvesselflag` | Map |
| 6 | Alert Feed — real-time dismissible alerts | Map |
| 7 | C3 Notification panel — proactive AI updates | Map |
| 8 | Intelligence Feed analysis — C3 trend summary | Intelligence Feed |
| 9 | Anomaly rule recommendations — accept/reject workflow | Anomaly Rules |
| 10 | Boarding Report generation — one-click C3 report | VVOCC |
| 11 | Information Gap analysis — collection gap identification | Info Gap |
| 12 | Done — return to map | Map |

The tour navigates automatically between modules, highlights the relevant UI element with a spotlight cutout, and can be stopped at any time via the **Stop Tour** button or the Escape key.

---

## Vessel Flag Filtering

The `/findvesselflag` command (available in the C3 Assistant chat) applies map-level flag filters:

- Type `/findvesselflag ` in the chat input to see a dropdown of all flag nations present on the map, sorted by vessel count
- Select a country to filter the map — only vessels flying that flag (tracked and background) are displayed
- The **Vessel Filter Widget** appears on the map (top-left) showing all active flag filters as chips
- Remove individual filters by clicking the × on each chip, or clear all filters at once
- Multiple filters can be stacked by running the command again with a different country

---

## Alert Feed

The Alert Feed panel (top-right of the map, collapsed by default) aggregates anomaly events and incidents in reverse-chronological order:

- Each alert row shows a pulsing orange dot, severity chip, and short description
- **Click any alert** to dismiss it immediately (removes it from the feed)
- **Dismiss All** button (header) clears all active alerts at once
- The unacknowledged count badge in the TopBar updates in real time

---

## Demo Mode

System backend is mocked with a scripted scenario that unfolds automatically when Demo Mode is toggled from the top bar. The sequence includes:

1. AIS status change on a known shadow fleet tanker
2. Cable-proximity alert on a survey vessel loitering over the APCN-2 route
3. Breaking news: Iran Hormuz closure threat
4. C3 Assistant recommendation to elevate shadow fleet scenario weights
5. Piracy incident in the Singapore Strait
6. Coordinated cable + kinetic incident trigger
7. C3 Assistant recommendation for a new Multi-Domain Incident Correlation rule
8. C3 Assistant recommendation to lower the Hybrid Maritime scenario critical threshold

Each step fires at a fixed delay (up to ~90 seconds) so the full scenario can be demonstrated in under two minutes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript 5 |
| Build tool | Vite 5 |
| UI library | Material UI v5 (MUI) + Emotion |
| Routing | React Router DOM v6 |
| Maps | Leaflet 1.9 + React Leaflet 4 |
| Charts | Recharts 2 |
| Date utilities | date-fns 3 |
| State management | React Context + `useReducer` |

---

## Project Structure

```
src/
├── App.tsx                          # Route definitions and theme provider
├── main.tsx                         # React entry point
├── types.ts                         # Shared TypeScript interfaces
├── theme.ts                         # MUI theme (dark / light)
│
├── context/
│   └── AppContext.tsx               # Global state, demo orchestration, C3 message handling
│
├── utils/
│   ├── flagUtils.ts                 # Flag code lookup and flag image URL helper
│   └── boardingReportPdf.ts         # Boarding report generation logic
│
├── components/
│   ├── layout/
│   │   ├── Layout.tsx               # Shell: sidebar + topbar + outlet
│   │   ├── Sidebar.tsx              # Collapsible navigation drawer
│   │   └── TopBar.tsx               # Demo toggle, Tour button, operational status block, alert badge, dark mode
│   │
│   ├── dashboard/
│   │   └── Dashboard.tsx            # Full-screen map entry point
│   │
│   ├── map/
│   │   ├── MaritimeMap.tsx          # Leaflet map with layer visibility controls and flag filtering
│   │   └── MapOverlays.tsx          # Alert feed, vessel filter widget, stats strip, breaking news, C3 notification
│   │
│   ├── vessels/
│   │   ├── VesselList.tsx           # VOI Tracker (list + track map + tabbed detail)
│   │   └── VesselMap.tsx            # Individual vessel track map component
│   │
│   ├── anomaly/
│   │   └── AnomalyManager.tsx       # Rule library with parameter sliders and C3 recommendation panel
│   │
│   ├── threats/
│   │   └── ThreatAssessment.tsx     # Scenario matrix with editable multiplier sliders
│   │
│   ├── news/
│   │   └── NewsFeed.tsx             # Intelligence article feed with C3 summary panel
│   │
│   ├── entities/
│   │   └── EntityBrowser.tsx        # VVOCC entity search, detail view, and boarding report generation
│   │
│   ├── gaps/
│   │   └── InformationGap.tsx       # Intelligence gap tracker with C3 analysis
│   │
│   ├── tour/
│   │   └── C3TourManager.tsx        # Guided tour overlay with spotlight and tooltip cards
│   │
│   └── assistant/
│       ├── C3Assistant.tsx                  # Full-page C3 chat interface
│       └── C3AssistantFloatingChat.tsx      # Floating chat widget with /findvessel and /findvesselflag commands
│
└── data/
    ├── mockVessels.ts               # 10 tracked vessels with full profiles
    ├── anomalyRules.ts              # 17 detection rules with per-rule parameters
    ├── threatScenarios.ts           # 5 threat scenarios with thresholds and rule weight multipliers
    ├── mockNews.ts                  # Intelligence articles with C3 summaries
    ├── mockGaps.ts                  # Intelligence gap definitions
    ├── entityData.ts                # Companies, crew, cargo, voyage records
    ├── backgroundVessels.ts         # ~350 background AIS contacts (seeded RNG, water-only positions)
    ├── mapData.ts                   # Cable routes, shipping lanes, risk zones, ports
    └── demoTimeline.ts              # Scripted demo event sequence
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev
# → http://localhost:5173

# Production build
npm run build

# Preview production build
npm run preview
# → http://localhost:4173
```

---

## Tracked Vessels (Mock Data)

The platform ships with ten pre-configured vessels of interest representing real threat archetypes:

| Vessel | Threat | Profile |
|---|---|---|
| LIA | Critical | Shadow fleet tanker, OFAC-linked, Iranian crew, Bandar Abbas origin |
| BOLTARIS | High | AIS spoofing confirmed, loitering over APCN-2 cable corridor |
| DA YANG YI HAO | High | Survey vessel, AIS dark, stationary over cable route |
| MT NORTHERN STAR | High | 6-hour AIS dark period, sanctions-linked operator |
| MT GHOST WIND | High | AIS spoofing, known STS transfer history |
| FV CORAL SEA | Medium | Small vessel, night-only high-speed runs, piracy profile |
| MV DEEP SURVEY | Medium | Loitering over cable route, no NOTAM filed |
| MERATUS DILI | Low | Stale crew list, cargo verification pending |
| TRAVERSE SINGAPORE | Low | 47-minute AIS gap in Singapore Strait |
| KHA YANG 1 | Low | Operator identity unconfirmed |

---

## Detection Rules

Rules are grouped into seven categories. Each carries a base weight (points added to a vessel's composite threat score when triggered) and a set of adjustable parameters:

| Category | Example Rules |
|---|---|
| Movement | AIS Dark Period (75 pts), Loitering / Slow Steaming (55 pts), Erratic Course (45 pts) |
| Identity | Flag State Change (65 pts), AIS Spoofing (85 pts), Name / IMO Mismatch (70 pts) |
| Operational | Ship-to-Ship Transfer (70 pts), Unauthorised Anchorage (50 pts), Night Operations (55 pts) |
| Cargo | Undeclared Hazardous Cargo (80 pts), Cargo Manifest Inconsistency (60 pts) |
| Crew | Crew Nationality Anomaly (55 pts), Unlicensed Master (65 pts) |
| Association | Sanctioned Entity Link (90 pts), Geopolitical Stress Zone Origin (68 pts) |
| Infrastructure | Cable Route Proximity (75 pts), Port Infrastructure Loitering (60 pts) |

Each rule exposes one or more threshold parameters (e.g. minimum dark duration in hours, loitering speed in knots, proximity radius in nautical miles) that analysts can tune via sliders without needing to modify code.

---

## Threat Scenarios

| Scenario | Icon | Critical Threshold |
|---|---|---|
| Piracy / Armed Robbery | 🏴‍☠️ | 110 pts |
| Floating IED / Maritime Bomb | 💣 | 130 pts |
| Shadow Fleet / Sanctions Evasion | 👥 | 120 pts |
| Hybrid Maritime / Grey Zone Op | 🌐 | 140 pts |
| Weapons Proliferation | 🔫 | 130 pts |

Each scenario applies different weight multipliers to the underlying rules. A vessel's scenario score is the sum of its triggered rule weights × the scenario's multiplier for each rule. Multipliers are adjustable from ×0.5 to ×3.0 per rule via the Scenario Rule Weights panel.

---

## C3 Assistant

C3 Assistant is a semi-autonomous AI analyst integrated throughout the platform. It:

- **Monitors** all vessel activity, news articles, and anomaly events
- **Analyses** patterns and generates natural-language intelligence assessments
- **Recommends** new detection rules, parameter threshold changes, and scenario reconfigurations
- **Responds** to analyst queries about piracy, shadow fleets, and infrastructure threats
- **Generates** boarding operations reports on demand for any tracked vessel
- **Identifies** information gaps in the intelligence corpus and suggests collection actions
- **Summarises** the intelligence feed into actionable trend assessments
- **Requires analyst approval** before any change is applied to the live detection framework

Recommendations can be accepted (immediately applied) or rejected (logged for review). The floating chat widget (bottom-right) shows an unread badge count when new messages arrive. All messages are attributed to "C3 Assistant" in the conversation view.

---

## Shipping Lanes

The map includes eleven shipping lanes with water-only routing:

- **Solid lines** — IMO Traffic Separation Schemes (TSS): Malacca Strait, Singapore Strait
- **Dashed lines** — Open-ocean commercial corridors: Indian Ocean main route, Arabian Sea, Lombok Strait, Sunda Strait, Luzon Strait, Suez / Mediterranean, Baltic Sea, Gulf of Mexico, Panama approaches

All lanes are routed through validated maritime waypoints (Karimata Strait, Malacca Strait transit, Sicilian Channel, Gulf of Finland) and do not cross land.
