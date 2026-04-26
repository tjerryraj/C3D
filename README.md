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
- Clickable alert feed with per-alert and bulk acknowledgement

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
- C3 Assistant Recommendation panel — accept or reject proposed new rules and threshold changes directly from the manager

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
- C3 Assistant Intelligence Summary panel aggregating key trends
- Breaking news alerts automatically surface on the Dashboard

### Entity Browser (VVOCC)
Relational intelligence across five entity types:
- **Vessels** — ownership chain, flag history, sanction status
- **Voyages** — port calls, cargo, crew manifest, anomaly events
- **Operators / Companies** — sanction flags, vessel fleets, risk scores
- **Crew** — nationality, passport, vessel assignment, individual risk flags
- **Cargo** — hazard class, shipper/consignee, verification status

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
- Accept / Reject / Edit workflow with confirmation messages
- Accepted recommendations are applied immediately to the live detection framework
- Unread badge count on the FAB when new messages arrive while the panel is closed
- Full light/dark mode support

---

## Top Bar

The top bar provides at-a-glance operational status across four sections:

| Section | Content |
|---|---|
| Demo Mode (left) | Toggle switch + running step counter |
| UTC Clock | Live HH:MM:SS time and date in UTC |
| Vessels Tracked | Count of tracked vessels of interest |
| Threat Level | CRITICAL / HIGH / NOMINAL with vessel count and dynamic colour |
| AOR | Area of Responsibility label (SE ASIA) |
| Alert Bell | Unacknowledged alert count badge |
| Dark Mode | Light / dark theme toggle |
| LIVE indicator | Pulsing green dot confirming live data feed |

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
├── components/
│   ├── layout/
│   │   ├── Layout.tsx               # Shell: sidebar + topbar + outlet
│   │   ├── Sidebar.tsx              # Collapsible navigation drawer
│   │   └── TopBar.tsx               # Demo toggle (left), operational status block, alert badge, dark mode
│   │
│   ├── dashboard/
│   │   └── Dashboard.tsx            # Full-screen map entry point
│   │
│   ├── map/
│   │   ├── MaritimeMap.tsx          # Leaflet map with layer visibility controls (left side)
│   │   └── MapOverlays.tsx          # Vessel panel, alert feed, stats strip, breaking news, C3 notification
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
│   │   └── NewsFeed.tsx             # Intelligence article feed
│   │
│   ├── entities/
│   │   └── EntityBrowser.tsx        # VVOCC entity search and detail
│   │
│   ├── gaps/
│   │   └── InformationGap.tsx       # Intelligence gap tracker
│   │
│   └── assistant/
│       ├── C3Assistant.tsx                  # Full-page C3 chat interface
│       └── C3AssistantFloatingChat.tsx      # Floating chat widget (FAB + panel)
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
- **Requires analyst approval** before any change is applied to the live detection framework

Recommendations can be accepted (immediately applied), rejected (logged for review), or edited before acceptance. The floating chat widget (bottom-right) shows an unread badge count when new messages arrive. All messages are attributed to "C3 Assistant" in the conversation view.

---

## Alert Feed

The Alert Feed panel (top-right of the map) aggregates anomaly events and incidents in reverse-chronological order:

- Unacknowledged alerts pulse with an orange dot and highlight on hover
- Click any alert row to acknowledge it individually
- Use the **Acknowledge All** button (green ✓✓ icon in the header) to clear all at once
- Acknowledged alerts show a green check, desaturated severity chip, and dimmed title
- The unacknowledged count badge in the TopBar updates in real time

---

## Shipping Lanes

The map includes eleven shipping lanes with water-only routing:

- **Solid lines** — IMO Traffic Separation Schemes (TSS): Malacca Strait, Singapore Strait
- **Dashed lines** — Open-ocean commercial corridors: Indian Ocean main route, Arabian Sea, Lombok Strait, Sunda Strait, Luzon Strait, Suez / Mediterranean, Baltic Sea, Gulf of Mexico, Panama approaches

All lanes are routed through validated maritime waypoints (Karimata Strait, Malacca Strait transit, Sicilian Channel, Gulf of Finland) and do not cross land.
