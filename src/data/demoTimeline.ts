import type { DemoStep } from '../types';

export const demoTimeline: DemoStep[] = [
  // Step 1: MT NORTHERN STAR goes AIS dark in Malacca
  {
    id: 'demo_01',
    delayMs: 4000,
    type: 'vessel_update',
    description: 'MT NORTHERN STAR AIS signal lost — Malacca Strait radar gap',
    payload: {
      vesselId: 'v002',
      updates: { speed: 0.2, aisStatus: 'dark' },
      newAnomaly: 'rule_ais_dark',
      anomalyDetails: 'MT NORTHERN STAR AIS signal lost at 03:22 local. Last position: 3.18°N, 101.05°E — within the known 4–6°N radar coverage gap reported by MPA Singapore. Duration: 22 minutes and counting.',
    },
  },
  // Step 2: FV CORAL SEA suspicious night movement
  {
    id: 'demo_02',
    delayMs: 9000,
    type: 'anomaly_event',
    description: 'FV CORAL SEA night high-speed run toward traffic lane',
    payload: {
      vesselId: 'v005',
      ruleId: 'rule_night_ops',
      details: 'FV CORAL SEA conducting high-speed run (8.4 knots) at 02:47 local toward Singapore Strait TSS northbound lane. Speed inconsistent with fishing operations. AIS signal intermittent.',
    },
  },
  // Step 3: BREAKING NEWS — Hormuz threat
  {
    id: 'demo_03',
    delayMs: 14000,
    type: 'breaking_news',
    description: '⚡ BREAKING: Iran threatens Hormuz Strait closure',
    payload: {
      articleId: 'news004',
    },
  },
  // Step 4: C3 responds to Hormuz breaking news
  {
    id: 'demo_04',
    delayMs: 19000,
    type: 'c3_message',
    description: 'C3 analyses Hormuz news and recommends immediate rule adjustments',
    payload: {
      content: `**⚡ BREAKING NEWS ALERT — C3 INTELLIGENCE ASSESSMENT**

Iran's Hormuz closure threat has direct operational implications for this Area of Interest:

**Immediate Impact Analysis:**
1. **MT NORTHERN STAR** (currently dark in Malacca Strait, Bandar Abbas origin) becomes significantly more operationally important to Iranian supply chain if Hormuz closes — vessels already outside the strait are pre-positioned
2. **Shadow fleet intensification expected**: Iranian crude rerouting will increase Malacca STS transfer activity within 72–96 hours of any Hormuz restriction
3. **Cover for other operations**: Heightened Hormuz focus may be deliberate distraction while grey zone infrastructure operations proceed in South China Sea

**C3 Assistant Recommendation — Rule Weight Adjustment:**
Given the Hormuz escalation, I recommend temporarily elevating weights for the **Shadow Fleet** and **Illicit Oil Trade** scenarios for all vessels with Iranian connection or Bandar Abbas origin:

- *rule_geopolitical_origin* weight: **68 → 90** (elevated for Hormuz-origin vessels)
- Shadow Fleet scenario critical threshold: **120 → 100** (lower bar for 30 days)

Should I apply these temporary weight adjustments?`,
      recommendation: {
        type: 'modify_scenario',
        title: 'Hormuz Crisis: Shadow Fleet Weight Elevation',
        rationale: 'Iran Hormuz closure threat directly increases likelihood of shadow fleet operations through Malacca Strait. Pre-positioned vessels like MT NORTHERN STAR become higher priority. Temporary weight elevation warranted for 30-day period.',
        ruleLogic: 'Elevate rule_geopolitical_origin weight from 68 to 90. Lower Shadow Fleet critical threshold from 120 to 100. Apply for all vessels with Bandar Abbas origin or Iranian crew/operator connection. Auto-revert in 30 days unless renewed.',
        details: {
          id: 'scenario_shadow_fleet',
          thresholds: { low: 35, medium: 60, high: 90, critical: 100 },
        },
        status: 'pending',
      },
    },
  },
  // Step 5: MV DEEP SURVEY confirmed over cable route
  {
    id: 'demo_05',
    delayMs: 28000,
    type: 'anomaly_event',
    description: 'MV DEEP SURVEY confirmed loitering over APCN-2 cable route',
    payload: {
      vesselId: 'v007',
      ruleId: 'rule_cable_proximity',
      details: 'MV DEEP SURVEY stationary at 3.50°N, 106.55°E for 3.5 hours. Position verified at 1.1nm from APCN-2 submarine cable centreline. AIS dark. No NOTAM filed. Chinese crew. Comoros flag (recent change from Tuvalu).',
    },
  },
  // Step 6: Incident event — cable interference detected
  {
    id: 'demo_06',
    delayMs: 36000,
    type: 'incident_event',
    description: 'Cable fault detected on APCN-2 segment',
    payload: {
      id: 'inc_001',
      type: 'cable_interference',
      title: 'APCN-2 Submarine Cable — Fault Detected',
      description: 'Cable operator reports signal degradation on APCN-2 segment at coordinates consistent with MV DEEP SURVEY loiter position. Anchor drag signature detected on seismic monitoring. Estimated 40% capacity loss on Singapore–Manila link.',
      position: { lat: 3.52, lon: 106.42 },
      severity: 'critical',
      relatedVesselIds: ['v007', 'v004'],
    },
  },
  // Step 7: MT GHOST WIND moves toward cable zone
  {
    id: 'demo_07',
    delayMs: 44000,
    type: 'vessel_update',
    description: 'MT GHOST WIND accelerates toward cable incident area',
    payload: {
      vesselId: 'v004',
      updates: { position: { lat: 3.52, lon: 106.42 }, speed: 0.3 },
      newAnomaly: 'rule_sts_transfer',
      anomalyDetails: 'MT GHOST WIND now at near-identical position to MV DEEP SURVEY (0.2nm separation). Both vessels in close proximity over cable fault location. Satellite imagery confirms two stationary vessels.',
    },
  },
  // Step 8: Piracy incident — Singapore Strait
  {
    id: 'demo_08',
    delayMs: 54000,
    type: 'incident_event',
    description: 'Armed boarding attempt — Singapore Strait',
    payload: {
      id: 'inc_002',
      type: 'armed_boarding',
      title: 'Armed Boarding Attempt — MV STRAITS FORTUNE',
      description: 'MV STRAITS FORTUNE reporting armed boarding attempt by 5 persons from speedboat (unlit). Perpetrators approached from 165° bearing. 2 crew injured. Vessel requested assistance. ReCAAP ISC alerted. FV CORAL SEA operating 2.8nm from incident position.',
      position: { lat: 1.28, lon: 103.58 },
      severity: 'high',
      relatedVesselIds: ['v005', 'v008'],
    },
  },
  // Step 9: Second piracy incident
  {
    id: 'demo_09',
    delayMs: 62000,
    type: 'incident_event',
    description: 'Second piracy incident — Singapore Strait eastern approaches',
    payload: {
      id: 'inc_003',
      type: 'piracy',
      title: 'Piracy Attack — MV AURORA EXPLORER',
      description: 'MV AURORA EXPLORER reports pirates boarded vessel at 03:15 local. 3 armed men, knives. Engine room entered. Cash and equipment stolen. Vessel continuing voyage. Perpetrator craft (approx. 8m, open hull) departed south toward Indonesian waters.',
      position: { lat: 1.24, lon: 103.72 },
      severity: 'high',
      relatedVesselIds: ['v001'],
    },
  },
  // Step 10: Threat escalation — GHOST WIND critical
  {
    id: 'demo_10',
    delayMs: 68000,
    type: 'threat_update',
    description: 'MT GHOST WIND and MV DEEP SURVEY threat levels escalate',
    payload: {
      vesselId: 'v004',
      threatLevel: 'critical',
      threatScore: 138,
      triggeredScenarios: {
        scenario_hybrid_maritime: 138,
        scenario_floating_bomb: 112,
        scenario_shadow_fleet: 108,
      },
    },
  },
  // Step 11: C3 analyses multi-incident cluster — proposes new rule
  {
    id: 'demo_11',
    delayMs: 74000,
    type: 'c3_message',
    description: 'C3 detects multi-incident cluster and proposes new rule',
    payload: {
      content: `**PATTERN ALERT — MULTI-INCIDENT CLUSTER DETECTED**

Within the past 40 minutes, I have detected the following correlated events across this Area of Interest:

| Time | Event | Location |
|------|-------|----------|
| -40m | MV DEEP SURVEY loiter over APCN-2 cable | 3.50°N, 106.55°E |
| -24m | APCN-2 cable fault detected (anchor drag signature) | 3.52°N, 106.42°E |
| -20m | MT GHOST WIND converges on cable fault position | 3.52°N, 106.42°E |
| -16m | Armed boarding — MV STRAITS FORTUNE | Singapore Strait W |
| -8m | Piracy attack — MV AURORA EXPLORER | Singapore Strait E |

**C3 Assessment: This is not coincidence.**

The simultaneous occurrence of infrastructure targeting (cable) and kinetic incidents (2× piracy) across different maritime zones within a 40-minute window matches the documented signature of **Coordinated Grey Zone Maritime Operations** — a tactic where infrastructure attacks are paired with kinetic distractions to degrade response capacity.

Baltic precedent (Nov 2024): Estlink-2 cable damage occurred during simultaneous increased piracy-style vessel activity in adjacent sea areas, assessed as deliberate distraction.

**PROPOSED NEW RULE: "Multi-Domain Incident Correlation"**

**Rule Logic:**
- **Trigger condition**: 2 or more distinct incident types (infrastructure + kinetic, or kinetic + AIS evasion cluster) detected across different maritime zones within a **6-hour window**
- **Geographic scope**: Incidents must occur in different zones (e.g., Malacca + SCS, or Singapore Strait + SCS) — same-zone incidents may be coincidental
- **Confidence boost**: Rule weight increases by **+40%** if any vessel in proximity shows AIS dark/spoofing simultaneously
- **Proposed base weight**: 88
- **Rationale**: Individual incidents are explicable; simultaneous cross-domain incidents are statistically unlikely without coordination. This rule captures the "grey zone tempo" that no single-incident rule can detect.

Should I add this rule to the anomaly ruleset?`,
      recommendation: {
        type: 'new_rule',
        title: 'Multi-Domain Incident Correlation',
        rationale: 'Simultaneous infrastructure + kinetic incidents across different maritime zones within 6 hours statistically requires coordination. No existing rule captures this cross-domain pattern.',
        ruleLogic: 'Trigger: 2+ distinct incident types (infrastructure/kinetic/AIS-evasion) in different geographic zones within 6 hours. Weight: 88 base. +40% boost if simultaneous AIS dark/spoofing in any related vessel. The key insight is CROSS-DOMAIN correlation — same-type incidents in same zone may be coincidental, but different types across zones indicate directed tempo.',
        details: {
          id: 'rule_multi_domain_correlation',
          name: 'Multi-Domain Incident Correlation',
          description: 'Two or more distinct incident types (infrastructure targeting, kinetic attack, AIS evasion cluster) detected across different maritime zones within a 6-hour window — indicates coordinated grey zone maritime operation.',
          category: 'operational',
          weight: 88,
          isNew: true,
          recommendedBy: 'c3',
        },
        status: 'pending',
      },
    },
  },
  // Step 12: C3 proposes new Grey Zone scenario modification
  {
    id: 'demo_12',
    delayMs: 90000,
    type: 'c3_message',
    description: 'C3 proposes modifying existing Hybrid Maritime scenario',
    payload: {
      content: `**FOLLOW-ON RECOMMENDATION — SCENARIO RECONFIGURATION**

Based on today's incident cluster, the existing **Hybrid Maritime / Grey Zone** scenario needs reconfiguration to properly capture the cable + piracy combination pattern now confirmed in this AO.

**Current scenario gap:**
The existing scenario weights *rule_cable_proximity* highest (×2.5) but does not account for the **pairing** of infrastructure targeting with simultaneous kinetic incidents. A vessel near a cable is medium concern; the same vessel when paired with same-time kinetic activity elsewhere is a different risk category entirely.

**Proposed scenario modification:**

1. Add **rule_multi_domain_correlation** to Hybrid Maritime scenario with weight multiplier **×3.0** (highest in scenario) — this becomes the defining indicator
2. Lower **CRITICAL threshold from 110 → 85**: Grey zone operations are designed to stay below response thresholds — by the time a vessel scores 110, the operation may already be complete
3. Add **automatic cross-vessel flagging**: when Hybrid Maritime scenario triggers CRITICAL on any vessel, all associated vessels (knownAssociates field) should auto-trigger a 48-hour elevated monitoring period

**Real-world reference:**
The Baltic cable incidents confirm that grey zone operators assess the response threshold and calibrate their operations to stay just below it. A lower critical threshold forces earlier response, degrading the attacker's timing advantage.

**Accept this scenario modification?** You can adjust the threshold values before confirming.`,
      recommendation: {
        type: 'modify_scenario',
        title: 'Hybrid Maritime Scenario: Add Multi-Domain Rule + Lower Critical Threshold',
        rationale: 'Cable + piracy combination in this incident cluster exceeds what the current scenario captures. Adding the Multi-Domain Correlation rule and lowering the critical threshold forces earlier response before grey zone operations complete.',
        ruleLogic: 'Add rule_multi_domain_correlation to scenario_hybrid_maritime with ×3.0 multiplier (highest in scenario). Lower critical threshold from 110 to 85. Auto-flag associated vessels for 48h elevated monitoring when any vessel hits CRITICAL. Rationale: grey zone operators calibrate below response thresholds — lower threshold forces earlier detection and response.',
        details: {
          id: 'scenario_hybrid_maritime',
          thresholds: { low: 35, medium: 60, high: 85, critical: 85 },
          ruleWeights: {
            rule_multi_domain_correlation: 3.0,
            rule_cable_proximity: 2.5,
            rule_ais_spoofing: 2.0,
          },
        },
        status: 'pending',
      },
    },
  },
];
