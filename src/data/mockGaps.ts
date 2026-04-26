// ── Information Gap data ──────────────────────────────────────────────────────
// Gaps are generated relative to Date.now() so timestamps stay fresh on each
// call. The component calls buildGaps() on mount and on manual re-scan.

export type GapPriority = 'critical' | 'high' | 'medium' | 'low';
export type GapCategory =
  | 'vessel_intel'
  | 'ais_gap'
  | 'news_followup'
  | 'infrastructure'
  | 'collection_req';

export interface InfoGap {
  id: string;
  priority: GapPriority;
  category: GapCategory;
  title: string;
  summary: string;
  c3Analysis: string;          // paragraphs separated by \n\n
  relatedVesselId?: string;
  relatedVesselName?: string;
  relatedNewsId?: string;
  relatedNewsTitle?: string;
  suggestedActions: string[];
  detectedAt: Date;
  acknowledged: boolean;
}

export const PRIORITY_ORDER: Record<GapPriority, number> = {
  critical: 0, high: 1, medium: 2, low: 3,
};

export const CATEGORY_LABEL: Record<GapCategory, string> = {
  vessel_intel:    'Vessel Intel',
  ais_gap:         'AIS Gap',
  news_followup:   'News Follow-up',
  infrastructure:  'Infrastructure',
  collection_req:  'Collection Req.',
};

export function buildGaps(): InfoGap[] {
  const n = Date.now();

  const gaps: InfoGap[] = [
    // ── CRITICAL ────────────────────────────────────────────────────────────
    {
      id: 'gap001',
      priority: 'critical',
      category: 'vessel_intel',
      title: 'LIA — Cargo Manifest Unverified',
      summary:
        'Declared crude oil cargo has no verified manifest. OFAC-flagged operator "Falcon Maritime LLC" matches current vessel record.',
      c3Analysis:
        'The OFAC designation list (news003) names "Falcon Maritime LLC" as LIA\'s declared operator — an exact match to the vessel record. LIA originated Bandar Abbas with declared cargo "crude oil" but no cargo manifest has been submitted to or verified by Port Klang Authority.\n\nThis is a critical intelligence gap for three reasons: (1) the cargo declaration cannot be trusted given the operator sanction match; (2) Iranian crude transshipped through shadow fleet vessels frequently carries undeclared secondary cargo or falsified quantity declarations to obscure sanctions violations; and (3) without a verified manifest, the vessel cannot be interdicted under Malaysian or Singaporean port authority regulations.\n\nThe Malacca Strait radar coverage gap at the vessel\'s last reported position (news006) further compounds this — a 4-hour window with no radar coverage coincides precisely with the time period when an STS transfer could have occurred without detection.',
      relatedVesselId: 'v002',
      relatedVesselName: 'LIA',
      relatedNewsId: 'news003',
      relatedNewsTitle: 'OFAC Designates 9 Vessels in Iranian Petroleum Shadow Fleet',
      suggestedActions: [
        'Request cargo declaration from Port Klang Authority covering LIA\'s last 3 port calls',
        'Commission independent cargo inspector report via Lloyd\'s Agency Network',
        'Cross-reference with Kpler / TankerTrackers satellite thermal imaging for cargo volume verification',
        'Contact Malaysian Marine Department for boarding inspection authorisation under UNCLOS Art. 110',
        'Query Bandar Abbas port authority for departure cargo declaration via liaison channel',
      ],
      detectedAt: new Date(n - 1000 * 60 * 47),
      acknowledged: false,
    },
    {
      id: 'gap002',
      priority: 'critical',
      category: 'ais_gap',
      title: 'DA YANG YI HAO — 6-Hour Position Gap Over Cable Corridor',
      summary:
        'AIS dark window places vessel directly over the APCN-2 cable route with zero positional tracking for 6 hours.',
      c3Analysis:
        'DA YANG YI HAO went AIS-dark at T-8h and resumed transmission at T-2h, creating a 6-hour positional gap. The vessel\'s last confirmed AIS fix places it within 2.1 nm of the APCN-2 cable route before the dark window began.\n\nThis is the single highest-priority intelligence gap in the current operational picture. Per the IISS Baltic Cable Analysis (news005), anchor-drag cable damage operations require 4–6 hours of stationary or slow-drift activity — exactly matching this window. No commercial SAR pass covered this position during the dark period.\n\nBOLTARIS\'s concurrent AIS spoofing further complicates reconstruction of vessel positions in the cable corridor. Without closing this position gap, it is impossible to determine whether a cable interference event occurred. The next viable SAR window opens in approximately 4 hours.',
      relatedVesselId: 'v007',
      relatedVesselName: 'DA YANG YI HAO',
      relatedNewsId: 'news005',
      relatedNewsTitle: 'Baltic Sea Cable Incidents 2024–25: Post-Incident Analysis',
      suggestedActions: [
        'Immediate tasking of commercial SAR (ICEYE / Capella Space) for retrospective imaging of APCN-2 corridor during T-8h to T-2h window',
        'Request naval authority review of AIS dark vessel tracking logs from regional VTS centres',
        'Contact cable operator NTT Communications for cable integrity telemetry during the gap window',
        'Cross-reference with BOLTARIS movement reconstruction to determine if vessels were co-located',
        'Escalate to MTCC for coordinated maritime authority response',
      ],
      detectedAt: new Date(n - 1000 * 60 * 23),
      acknowledged: false,
    },

    // ── HIGH ─────────────────────────────────────────────────────────────────
    {
      id: 'gap003',
      priority: 'high',
      category: 'infrastructure',
      title: 'APCN-2 Cable Operator — No Integrity Report Received',
      summary:
        'No response from the cable operator consortium to anomaly alert issued 5+ hours ago. Cable integrity status remains unknown.',
      c3Analysis:
        'IRAS satellite imagery (news002) was published 5 hours ago, with dual-vessel anomaly detection confirmed. An alert was generated for the APCN-2 cable operator consortium (NTT Communications / AT&T / SingTel joint venture). No acknowledgement or cable integrity telemetry report has been received.\n\nFor context: following the Estlink-2 incident (Nov 2024), the cable operator did not detect the damage for 11 hours after the causative vessel transited. APCN-2 carries approximately 20% of Southeast Asia\'s internet backbone capacity — any subsurface damage that goes undetected compounds the restoration timeline significantly.\n\nWithout operator confirmation of cable integrity, the current threat assessment cannot be resolved regardless of how vessel behaviour analysis develops.',
      relatedNewsId: 'news002',
      relatedNewsTitle: 'Unidentified Vessels Loitering Over Submarine Cable Corridor — South China Sea',
      suggestedActions: [
        'Escalate to Singapore IDA (Info-communications Development Authority) for emergency cable operator contact',
        'Access ITMF cable fault reporting network for any self-reported alerts from the APCN-2 corridor',
        'Request Singapore MPA to contact cable ship CS Asean Protector for standby readiness',
        'Notify IMDC for coordination with regional cable operators',
      ],
      detectedAt: new Date(n - 1000 * 60 * 18),
      acknowledged: false,
    },
    {
      id: 'gap004',
      priority: 'high',
      category: 'ais_gap',
      title: 'BOLTARIS — True Position During AIS Spoofing Window Unknown',
      summary:
        'Reported AIS position is 38 nm east of satellite-confirmed location. True movements during the 4-hour gap are unaccounted for.',
      c3Analysis:
        'BOLTARIS is currently transmitting a spoofed AIS position 38 nm east of its satellite-confirmed location. The vessel\'s true position, course, and speed for at least the past 4 hours are unknown.\n\nThree scenarios for the vessel\'s true position are assessed:\n\n1. Co-location with DA YANG YI HAO (HIGH probability): Both vessels operating over the cable corridor simultaneously, with AIS spoofing providing positional deniability. This is the worst-case scenario and directly consistent with the coordinated paired-vessel pattern identified in all four Baltic cable incidents.\n\n2. STS transfer operation (MEDIUM probability): Vessel is stationary at a non-declared anchorage conducting a ship-to-ship transfer, consistent with shadow fleet sanctioned-cargo operations.\n\n3. Navigation to alternate undeclared waypoint (LOW probability): Vessel is en route to a destination inconsistent with declared voyage.\n\nAll three scenarios carry significant intelligence implications. Until true position is confirmed via SAR or naval patrol, all must be treated as live.',
      relatedVesselId: 'v004',
      relatedVesselName: 'BOLTARIS',
      suggestedActions: [
        'Task commercial SAR satellite (ICEYE or Capella Space) for current position fix',
        'Cross-reference AIS aggregators (MarineTraffic, VesselFinder, AISHub) for any secondary MMSI transmissions',
        'Request aerial surveillance from regional maritime patrol aircraft (P-8 or equivalent)',
        'Notify OSINT partners for ship-spotter / social media reporting from the spoofed position area',
      ],
      detectedAt: new Date(n - 1000 * 60 * 91),
      acknowledged: false,
    },
    {
      id: 'gap005',
      priority: 'high',
      category: 'news_followup',
      title: 'Hormuz Closure Threat — SEA Tanker Rerouting Volume Unquantified',
      summary:
        'No follow-up data on expected Malacca diversion volumes or War Risk Premium update for SEA transits following IRGC announcement.',
      c3Analysis:
        'The breaking Hormuz closure threat (news004) has downstream implications for Southeast Asian maritime operations that are not yet quantified. Three data gaps remain open:\n\n1. Tanker diversion volume: If Hormuz closes, an estimated 18–21 million barrels/day of crude must reroute. Historical analysis of 2011 and 2019 Hormuz tension events indicates 15–30% of this volume shifts to Malacca Strait routing, significantly increasing traffic density and providing additional cover for shadow fleet operations.\n\n2. War Risk Premium: Lloyd\'s has not yet published updated premiums for Malacca/Singapore transits. A premium spike will drive shadow fleet operators to accelerate voyages, increasing monitoring workload.\n\n3. US Fifth Fleet force posture: No confirmation of carrier group positioning relative to the Strait. This directly affects the interdiction risk calculus for Iranian-linked vessels such as LIA already transiting the Malacca Strait.\n\nWithout these data points, the threat scenario weight adjustments recommended in news004\'s C3 analysis cannot be calibrated accurately.',
      relatedNewsId: 'news004',
      relatedNewsTitle: 'BREAKING: Iran Threatens Hormuz Strait Closure',
      suggestedActions: [
        'Monitor Lloyd\'s Intelligence Unit for War Risk Premium update (check every 2 hours)',
        'Pull Kpler / Vortexa tanker flow data for Hormuz vs. Malacca routing split',
        'Monitor CENTCOM press releases for US Fifth Fleet force posture confirmation',
        'Query IEA Oil Market Report for Hormuz closure scenario modelling',
        'Contact Lloyd\'s Agency Singapore for advance intelligence on premium adjustments',
      ],
      detectedAt: new Date(n - 1000 * 60 * 12),
      acknowledged: false,
    },

    // ── MEDIUM ───────────────────────────────────────────────────────────────
    {
      id: 'gap006',
      priority: 'medium',
      category: 'vessel_intel',
      title: 'KHA YANG 1 — Registered Operator Unconfirmed',
      summary:
        'Declared operator not verifiable through MPA or Malaysian DOF records. Crew count inconsistent with vessel class safe manning requirements.',
      c3Analysis:
        'KHA YANG 1 is registered under Malaysian flag (Labuan) but the declared operator cannot be verified through Malaysian Department of Fisheries records or the Labuan FSA vessel registry. This is anomalous for a vessel of this class operating in Singapore Strait approaches.\n\nAdditional inconsistencies: the declared crew count (3) falls below the minimum safe manning certificate requirement for a 420 GT fishing vessel under SOLAS; the vessel is operating at 2.1 knots in darkness in an area identified as the origination zone for 3 of 4 recent ReCAAP armed robbery incidents; and the operating time window (01:00–04:00 local) matches the perpetrator craft profile exactly.\n\nWithout confirmed operator identity, the vessel cannot be definitively linked to or excluded from the ReCAAP incident cluster. Pattern-of-life analysis is blocked pending operator identification.',
      relatedVesselId: 'v005',
      relatedVesselName: 'KHA YANG 1',
      relatedNewsId: 'news001',
      relatedNewsTitle: 'ReCAAP ISC: Surge in Armed Robbery Incidents — Singapore Strait',
      suggestedActions: [
        'Query Malaysian DOF Vessel Monitoring System (VMS) for vessel registration details',
        'Contact Labuan FSA for ownership and operating company records',
        'Check KHA YANG 1 MMSI against ReCAAP ISC incident vessel profile database',
        'Coordinate with Singapore MPA for documentation check via port state control authority',
      ],
      detectedAt: new Date(n - 1000 * 60 * 34),
      acknowledged: false,
    },
    {
      id: 'gap007',
      priority: 'medium',
      category: 'collection_req',
      title: 'ReCAAP Incident Cluster — Indonesian Bakamla Response Pending',
      summary:
        'Indonesian coast guard has not responded to ReCAAP ISC alert. Perpetrator patrol schedules and departure points remain unknown.',
      c3Analysis:
        'The ReCAAP ISC Q4 report (news001) identified perpetrator boats originating from the Indonesian island chain south of Singapore Strait. An alert was issued to Indonesian Bakamla for patrol adjustment in the identified operating area. No response has been received.\n\nThis gap is operationally significant for three reasons: (1) without Indonesian patrol schedule information, deterrence level during the 01:00–04:00 window cannot be assessed; (2) perpetrator departure point data would enable pattern-of-life analysis for vessel identification; and (3) Indonesian law enforcement action — if taken — would resolve the near-term KHA YANG 1 risk assessment.\n\nHistorically, ReCAAP–Bakamla coordination has a 48–72 hour response window. Current elapsed time since alert: 3 hours. This gap is medium priority now but will escalate to HIGH if no response is received within 24 hours.',
      relatedNewsId: 'news001',
      relatedNewsTitle: 'ReCAAP ISC: Surge in Armed Robbery Incidents — Singapore Strait',
      suggestedActions: [
        'Follow up with ReCAAP ISC focal point on Bakamla response status',
        'Check Indonesian Bakamla public communications channels for patrol announcements',
        'Coordinate with Singapore Police Coast Guard for joint patrol coverage of eastern approaches',
        'Escalate through ASEAN CGPCS bilateral channel if no response within 24 hours',
      ],
      detectedAt: new Date(n - 1000 * 60 * 155),
      acknowledged: false,
    },
    {
      id: 'gap008',
      priority: 'medium',
      category: 'ais_gap',
      title: 'TRAVERSE SINGAPORE — AIS Update Gap (47 min)',
      summary:
        'No AIS position update in 47 minutes. At 12.4 knots, SOLAS requires an update every 2–10 minutes for this vessel class.',
      c3Analysis:
        'TRAVERSE SINGAPORE (bulk carrier, 39,738 GT) has not transmitted an AIS position update in 47 minutes. Under SOLAS Regulation V/19, a vessel at this speed and class should transmit every 2–10 minutes. A 47-minute gap is a significant deviation from compliance.\n\nAt lower priority than primary surveillance targets, but worth flagging because: (1) the vessel is transiting the Malacca Strait in the same general area as LIA; (2) bulk carriers have been used in secondary roles in shadow fleet STS operations to provide cover or act as lightening vessels; and (3) the gap coincides with the 35% radar dead zone identified at 4–6°N in news006.\n\nMost probable cause: routine AIS transponder fault or VHF interference (assessed 70% probability). However, the vessel\'s proximity to LIA and the monitoring gap zone warrants cross-check confirmation before the gap is cleared.',
      relatedVesselId: 'v001',
      relatedVesselName: 'TRAVERSE SINGAPORE',
      suggestedActions: [
        'Cross-check AIS aggregators (MarineTraffic, VesselFinder, AISHub) for secondary MMSI transmissions',
        'Check Singapore VTS radar track for independent position confirmation',
        'Contact vessel via DSC Channel 70 or Inmarsat C for operational status',
      ],
      detectedAt: new Date(n - 1000 * 60 * 8),
      acknowledged: false,
    },

    // ── LOW ──────────────────────────────────────────────────────────────────
    {
      id: 'gap009',
      priority: 'low',
      category: 'vessel_intel',
      title: 'MERATUS DILI — Crew List Not Updated Post-Dili Port Call',
      summary:
        'Crew manifest on record is from the Jakarta port call. 12 crew members unverified following Dili crew rotation.',
      c3Analysis:
        'MERATUS DILI completed a port call at Dili (Timor-Leste) approximately 18 hours ago. Standard procedure requires a new crew manifest to be submitted to MPA Singapore upon entering the Singapore Strait. The crew list on file is from the prior Jakarta port call.\n\nThis is low priority for MERATUS DILI specifically — an established regional carrier with a consistent operational pattern. However, it represents a standing policy gap: crew rotations at Dili are common, and Timor-Leste\'s maritime authority has limited capacity for biometric verification of crew documents. Crew members joining at Dili therefore enter the Singapore Strait with reduced identity verification coverage.\n\nThis gap is flagged as a collection requirement for policy improvement rather than an immediate threat indicator for this specific vessel.',
      relatedVesselId: 'v006',
      relatedVesselName: 'MERATUS DILI',
      suggestedActions: [
        'Request updated crew manifest from vessel operator (PT Meratus Line) via Singapore port agent',
        'Flag the Dili crew rotation pattern in the crew intelligence database for future monitoring',
        'Coordinate with Timor-Leste Port Authority for crew verification capability assessment',
      ],
      detectedAt: new Date(n - 1000 * 60 * 210),
      acknowledged: false,
    },
    {
      id: 'gap010',
      priority: 'low',
      category: 'collection_req',
      title: 'Baltic Cable Framework — Indo-Pacific Adoption Not Confirmed',
      summary:
        'IISS 5-indicator monitoring framework not yet formally adopted by regional maritime authorities (MPA, RAN, Bakamla).',
      c3Analysis:
        'The IISS Maritime Security Review (news005) recommends adoption of a 5-indicator pre-incident monitoring framework derived from the Baltic cable incidents. This framework has already been applied informally in the current DA YANG YI HAO / BOLTARIS assessment — both vessels match all 5 indicators combined.\n\nHowever, no formal adoption by regional maritime authorities (Singapore MPA, Royal Australian Navy, Indonesian Bakamla) has been confirmed. Without formal adoption, the framework cannot serve as the basis for mandatory reporting requirements, vessel boarding justifications under UNCLOS, or coordinated patrol tasking protocols.\n\nThis is a low-priority gap with long-term policy significance. It does not constrain current operations but limits the institutional durability of the existing monitoring approach once this incident cycle closes.',
      relatedNewsId: 'news005',
      relatedNewsTitle: 'Baltic Sea Cable Incidents 2024–25: Post-Incident Analysis and Lessons for Indo-Pacific',
      suggestedActions: [
        'Draft formal framework adoption recommendation for submission to Singapore MPA Maritime Safety Division',
        'Coordinate with IISS Maritime Security Review authors for a regional authority briefing',
        'Submit framework to ReCAAP ISC for inclusion in the next annual information sharing bulletin',
        'Schedule bilateral briefing with Indonesian Bakamla on framework implementation pathway',
      ],
      detectedAt: new Date(n - 1000 * 60 * 60 * 22),
      acknowledged: false,
    },
  ];

  return gaps.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

/** Count of unacknowledged critical + high gaps — used for the sidebar badge. */
export function getInitialGapBadgeCount(): number {
  return buildGaps().filter(
    g => !g.acknowledged && (g.priority === 'critical' || g.priority === 'high'),
  ).length;
}
