import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Vessel, AnomalyEvent, ThreatScenario, AnomalyRule } from '../types';
import { crewMembers, cargoManifests, voyageRecords, companies } from '../data/entityData';

// ── Colour palette (RGB) ──────────────────────────────────────────────────────
const C = {
  navy:    [13,  34,  53]  as [number, number, number],
  accent:  [41, 182, 246]  as [number, number, number],
  red:     [183,  28,  28] as [number, number, number],
  orange:  [230, 119,   0] as [number, number, number],
  green:   [ 46, 125,  50] as [number, number, number],
  black:   [ 20,  20,  20] as [number, number, number],
  grey:    [100, 100, 100] as [number, number, number],
  midgrey: [160, 160, 160] as [number, number, number],
  lightbg: [245, 249, 253] as [number, number, number],
  white:   [255, 255, 255] as [number, number, number],
};

// ── Threat helpers ────────────────────────────────────────────────────────────
function threatColor(level: string): [number, number, number] {
  if (level === 'critical') return C.red;
  if (level === 'high')     return [180, 60, 0];
  if (level === 'medium')   return C.orange;
  if (level === 'low')      return [30, 100, 160];
  return C.green;
}

function ispsLevel(level: string): string {
  if (level === 'critical' || level === 'high') return 'LEVEL 3 — Exceptional';
  if (level === 'medium')                       return 'LEVEL 2 — Heightened';
  return 'LEVEL 1 — Normal';
}

function ispsColor(level: string): [number, number, number] {
  if (level === 'critical' || level === 'high') return C.red;
  if (level === 'medium')                       return C.orange;
  return C.green;
}

// ── Architectural layout by vessel type ───────────────────────────────────────
const ARCHITECTURE: Record<string, string[]> = {
  tanker: [
    'Construction: Single or double-hull configuration in compliance with MARPOL Annex I.',
    'Cargo spaces: Cargo tanks arranged in port/starboard pairs with centre-line bulkhead. Pump room located forward of engine room.',
    'Access points: Deck manholes to cargo tanks; cofferdam access hatches fore and aft; void spaces via deck plates.',
    'Accommodation: Aft superstructure block (bridge deck + accommodation). Forecastle: anchor windlass and mooring equipment.',
    'Safety systems: Emergency Shutdown (ESD) on all cargo valves; fixed gas detection; inert gas system (IGS); foam monitors on main deck.',
    'Key search areas: Pump room bilges, void spaces, cofferdams, under-tank access plates, bosun store, paint locker.',
  ],
  container: [
    'Construction: Cellular design with transverse framing. Cell guides for 20ft / 40ft ISO containers throughout cargo holds.',
    'Cargo spaces: Multiple cargo holds accessed via hydraulic hatch covers. Lashing bridges between hatch covers for deck cargo securing.',
    'Access points: Hatch coamings, cargo hold ladders, deck manholes, ventilation trunks.',
    'Accommodation: Aft superstructure (bridge + accommodation). Forecastle: anchor and mooring equipment.',
    'Safety systems: Fixed CO₂ fire suppression in holds; smoke/heat detection; container stack monitoring system.',
    'Key search areas: Under-deck void spaces, steering gear room, forepeak, aft peak tank, bosun store.',
  ],
  bulk: [
    'Construction: Single-deck bulk carrier with topside tanks and hopper tanks bounding cargo holds.',
    'Cargo spaces: Multiple cargo holds (typically 5–9) separated by transverse watertight bulkheads. Hatch covers hydraulically operated.',
    'Access points: Hatch coamings with ladder access to all holds; ballast tank manholes on deck; bilge access hatches.',
    'Accommodation: Aft superstructure. Self-unloading variants fitted with cranes/grabs and conveyor systems.',
    'Safety systems: Bilge alarm system; fixed detection in engine room; self-contained breathing apparatus (SCBA) at hold entries.',
    'Key search areas: Hold bilges, double-bottom ballast tanks, void spaces aft of last hold, forepeak tank.',
  ],
  fishing: [
    'Construction: Multi-deck fishing vessel with fish hold / freezer hold below main working deck.',
    'Cargo spaces: Fish hold with refrigerated stowage (RSW or freezer plant). Processing deck aft of bridge or amidships.',
    'Access points: Fish hold hatches, processing deck, net storage areas, winch spaces, engine room skylight.',
    'Accommodation: Aft or amidships superstructure. Crew accommodation typically compact, forward of bridge on smaller vessels.',
    'Safety systems: Life-saving appliances per SOLAS Ch.III; automatic bilge alarm; EPIRB and SART fitted.',
    'Key search areas: Fish hold hidden compartments, net storage, void spaces under processing deck, forepeak.',
  ],
  survey: [
    'Construction: Research/survey vessel with dynamic positioning (DP) capability (typically DP2 or DP3).',
    'Cargo spaces: Survey equipment rooms, wet lab, dry lab, and data processing centre. Moonpool amidships for underwater equipment deployment.',
    'Access points: Moonpool access hatch, equipment rooms, stern A-frame, deck cranes, hull transducer access panels.',
    'Accommodation: Amidships or aft superstructure. Helicopter deck (if fitted) forward. Gymnasium and recreation spaces typical.',
    'Safety systems: DP redundancy systems; thruster rooms; ballast control room; full GMDSS suite.',
    'Key search areas: Moonpool area, equipment voids, ROV hangar, sonar dome access, keel cooler spaces.',
  ],
  general: [
    'Construction: General cargo vessel with multiple cargo holds accessed via hatch covers. Tween decks may be fitted for breakbulk.',
    'Cargo spaces: Two to five cargo holds separated by watertight bulkheads. Ship cranes or shore gear for cargo operations.',
    'Access points: Hatch coamings, cargo hold ladders, tween deck accesses, bilge access hatches.',
    'Accommodation: Aft superstructure. Forecastle for anchor and mooring equipment.',
    'Safety systems: Fixed CO₂ in engine room; portable extinguishers throughout; smoke detection in accommodation.',
    'Key search areas: Cargo hold bilges, bosun store, paint locker, forepeak, steering gear room.',
  ],
  unknown: [
    'Vessel type is unconfirmed — a detailed architectural survey is required prior to boarding.',
    'Request vessel plans from flag state or classification society before conducting any confined space entry.',
    'Assume unknown hazards. Full PPE and buddy system mandatory throughout.',
  ],
};

// ── Mock last boarding records (keyed by vessel type / threat level) ──────────
function mockBoardingRecord(vessel: Vessel): Record<string, string> {
  const monthsAgo = vessel.threatLevel === 'critical' ? 2 : vessel.threatLevel === 'high' ? 4 : 8;
  const boardingDate = new Date();
  boardingDate.setMonth(boardingDate.getMonth() - monthsAgo);

  const authority =
    vessel.flag.includes('Panama') ? 'Panama Maritime Authority (AMP)' :
    vessel.flag.includes('Marshall Islands') ? 'Republic of Marshall Islands Maritime Administrator' :
    vessel.flag.includes('Liberia') ? 'Liberian Registry (LISCR)' :
    vessel.flag.includes('Iran') ? 'Islamic Republic of Iran Shipping Lines Inspectorate' :
    'Singapore MPA / RSN Boarding Party';

  const findings =
    vessel.threatLevel === 'critical'
      ? 'Multiple ISM Code deficiencies. Crew documentation irregularities. Cargo manifest inconsistencies. Vessel detained — operational suspension order issued pending rectification.'
      : vessel.threatLevel === 'high'
      ? 'Minor ISM deficiencies noted. AIS history gaps identified in port records. Safety equipment service overdue. Improvement notices issued; 30-day rectification period granted.'
      : vessel.threatLevel === 'medium'
      ? 'Routine port state control inspection. Three minor deficiencies (fire damper maintenance, lifeboat painter, GMDSS log). Rectification confirmed satisfactory at follow-up.'
      : 'No deficiencies observed. All safety certificates valid. ISPS and ISM documentation in order. Vessel cleared for departure.';

  const port =
    vessel.origin || vessel.destination || 'Port of Singapore';

  return {
    'Date':              boardingDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }),
    'Location':          port,
    'Boarding Authority': authority,
    'Lead Officer':      'Lt Cmdr R. Vasquez (ID: MO-44821)',
    'Boarding Type':     vessel.threatLevel === 'none' || vessel.threatLevel === 'low' ? 'Routine PSC Inspection' : 'Targeted PSC Inspection / Maritime Security Check',
    'Duration':          vessel.threatLevel === 'critical' ? '7 hours 40 minutes' : vessel.threatLevel === 'high' ? '4 hours 15 minutes' : '2 hours 30 minutes',
    'Outcome':           vessel.threatLevel === 'critical' ? 'DETAINED' : vessel.threatLevel === 'high' ? 'DEFICIENCIES NOTED' : 'CLEARED',
    'Findings':          findings,
    'Reference No.':     `PSC-${boardingDate.getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
  };
}

// ── Drawing helpers ───────────────────────────────────────────────────────────
function sectionHeader(doc: jsPDF, y: number, title: string, pageWidth: number): number {
  doc.setFillColor(...C.navy);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.white);
  doc.text(title.toUpperCase(), 18, y + 4.8);
  doc.setTextColor(...C.black);
  return y + 10;
}

function labelValue(doc: jsPDF, y: number, label: string, value: string, col = 14): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.grey);
  doc.text(label, col, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...C.black);
  doc.text(value || '—', col + 52, y);
  return y + 5;
}

// ── Main export ───────────────────────────────────────────────────────────────
export function generateBoardingReportPdf(
  vessel: Vessel,
  anomalyEvents: AnomalyEvent[],
  threatScenarios: ThreatScenario[],
  anomalyRules: AnomalyRule[],
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const PW = doc.internal.pageSize.getWidth();   // 210
  const PH = doc.internal.pageSize.getHeight();  // 297
  const generated = new Date().toLocaleString('en-GB', { timeZone: 'UTC' }) + ' UTC';
  const refNo = `BOPS-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

  // Gather linked data
  const crew    = crewMembers.filter(c => c.currentVesselId === vessel.id);
  const cargo   = cargoManifests.filter(c => c.vesselId === vessel.id);
  const voyages = voyageRecords.filter(v => v.vesselId === vessel.id)
    .sort((a, b) => new Date(b.departure).getTime() - new Date(a.departure).getTime());
  const company = companies.find(c =>
    c.ownedVesselIds.includes(vessel.id) || c.operatedVesselIds.includes(vessel.id));
  const vesselAnomalies = anomalyEvents
    .filter(e => e.vesselId === vessel.id)
    .slice(0, 10);

  const tColor = threatColor(vessel.threatLevel);
  const boarding = mockBoardingRecord(vessel);
  const layout = ARCHITECTURE[vessel.cargoType] ?? ARCHITECTURE.unknown;

  // ── ① Cover / document header ──────────────────────────────────────────────
  // Top classification bar
  doc.setFillColor(...C.red);
  doc.rect(0, 0, PW, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.white);
  doc.text('RESTRICTED — FOR OFFICIAL USE ONLY — NOT FOR PUBLIC RELEASE', PW / 2, 5, { align: 'center' });

  // Navy header band
  doc.setFillColor(...C.navy);
  doc.rect(0, 8, PW, 30, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...C.white);
  doc.text('MARITIME BOARDING OPERATIONS REPORT', PW / 2, 20, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...C.accent);
  doc.text('C3 Maritime Security Intelligence Platform', PW / 2, 27, { align: 'center' });

  // Reference block (right side)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.midgrey);
  doc.text(`REF: ${refNo}`, PW - 14, 14, { align: 'right' });
  doc.text(`GENERATED: ${generated}`, PW - 14, 19, { align: 'right' });
  doc.text(`PREPARED BY: C3 ASSISTANT`, PW - 14, 24, { align: 'right' });

  let y = 46;

  // Vessel name banner
  doc.setFillColor(...tColor);
  doc.rect(14, y, PW - 28, 12, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...C.white);
  doc.text(vessel.name, 20, y + 5);
  doc.setFontSize(9);
  doc.text(`${vessel.flag}  ·  ${vessel.type.toUpperCase()}  ·  IMO ${vessel.imo}  ·  MMSI ${vessel.mmsi}`, 20, y + 10);

  // Threat badge
  const tLabel = vessel.threatLevel.toUpperCase();
  const tScore = `THREAT SCORE: ${vessel.threatScore}/200`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`${tLabel}  ${tScore}`, PW - 18, y + 7.5, { align: 'right' });

  y += 18;

  // ── ② Vessel Identity ─────────────────────────────────────────────────────
  y = sectionHeader(doc, y, '1. Vessel Identity', PW);

  const idLeft = [
    ['IMO Number',      vessel.imo],
    ['MMSI',            vessel.mmsi],
    ['Callsign',        vessel.callsign],
    ['Flag State',      vessel.flag],
    ['Vessel Type',     vessel.type],
    ['Cargo Type',      vessel.cargoType],
  ];
  const idRight = [
    ['Gross Tonnage',   `${vessel.grossTonnage.toLocaleString()} GT`],
    ['Year Built',      String(vessel.yearBuilt)],
    ['Draught',         `${vessel.draught} m`],
    ['AIS Status',      vessel.aisStatus.toUpperCase()],
    ['Owner',           vessel.owner],
    ['Operator',        vessel.operator],
  ];

  idLeft.forEach(([l, v], i) => {
    labelValue(doc, y + i * 5.5, l, v, 14);
    labelValue(doc, y + i * 5.5, idRight[i][0], idRight[i][1], PW / 2 + 4);
  });
  y += idLeft.length * 5.5 + 4;

  if (company) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C.grey);
    doc.text('Owning / Operating Company', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...C.black);
    const compLine = `${company.name}  ·  ${company.country}  ·  Reg. ${company.registrationNumber}` +
      (company.sanctioned ? '  ⚠ SANCTIONED' : '');
    doc.text(compLine, 66, y);
    if (company.sanctioned) {
      doc.setTextColor(...C.red);
      doc.setFont('helvetica', 'bold');
    }
    y += 6;
  }

  // Manager / analyst note
  if (vessel.notes) {
    doc.setFillColor(255, 235, 235);
    doc.setDrawColor(...C.red);
    doc.roundedRect(14, y, PW - 28, 10, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...C.red);
    doc.text('ANALYST NOTE:', 17, y + 4);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 0, 0);
    const noteTrunc = vessel.notes.length > 200 ? vessel.notes.slice(0, 200) + '…' : vessel.notes;
    doc.text(noteTrunc, 48, y + 4, { maxWidth: PW - 65 });
    y += 14;
  }

  y += 2;

  // ── ③ Crew & Passenger Data ───────────────────────────────────────────────
  y = sectionHeader(doc, y, '2. Crew & Passenger Data', PW);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.grey);
  doc.text(`Declared crew count: ${vessel.crewCount}  ·  Nationalities: ${vessel.crewNationalities.join(', ')}`, 14, y);
  y += 5;

  if (crew.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Name', 'Rank', 'Nationality', 'Passport No.', "Seaman's Book", 'Risk', 'Flag']],
      body: crew.map(c => [
        c.name,
        c.rank,
        c.nationality,
        c.passportNumber,
        c.seamansBookNumber,
        c.riskLevel.toUpperCase(),
        c.flagged ? '⚠ ' + (c.flagReason ? c.flagReason.slice(0, 40) + (c.flagReason.length > 40 ? '…' : '') : 'Flagged') : '—',
      ]),
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: C.lightbg },
      columnStyles: {
        0: { cellWidth: 36 },
        1: { cellWidth: 30 },
        2: { cellWidth: 24 },
        3: { cellWidth: 24 },
        4: { cellWidth: 24 },
        5: { cellWidth: 14 },
        6: { cellWidth: 'auto' },
      },
      didParseCell: (data) => {
        if (data.column.index === 5 && data.section === 'body') {
          const v = data.cell.raw as string;
          if (v === 'HIGH')   data.cell.styles.textColor = C.red;
          if (v === 'MEDIUM') data.cell.styles.textColor = C.orange;
          if (v === 'LOW')    data.cell.styles.textColor = [30, 100, 160];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 6 && data.section === 'body') {
          const v = data.cell.raw as string;
          if (v !== '—') data.cell.styles.textColor = C.orange;
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...C.grey);
    doc.text('No crew records linked in VVOCC database. Verify against vessel\'s crew list at time of boarding.', 14, y);
    y += 8;
  }

  // ── ④ Cargo & Security Status ─────────────────────────────────────────────
  y = sectionHeader(doc, y, '3. Cargo & Security Status', PW);

  // ISPS Level
  const ispsLvl   = ispsLevel(vessel.threatLevel);
  const ispsClr   = ispsColor(vessel.threatLevel);
  doc.setFillColor(...ispsClr);
  doc.rect(14, y, PW - 28, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.white);
  doc.text(`ISPS SECURITY LEVEL: ${ispsLvl}`, PW / 2, y + 5.5, { align: 'center' });
  y += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C.grey);
  doc.text(`Declared cargo: ${vessel.cargo}`, 14, y);
  y += 5;

  if (cargo.length > 0) {
    const dangerousCargo = cargo.filter(c => c.hazardClass || c.flags.length > 0);
    if (dangerousCargo.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...C.red);
      doc.text(`⚠  DANGEROUS GOODS / COMPLIANCE FLAGS (${dangerousCargo.length} item${dangerousCargo.length > 1 ? 's' : ''})`, 14, y);
      y += 4;
      doc.setTextColor(...C.black);
    }

    autoTable(doc, {
      startY: y,
      head: [['Description', 'Type', 'Hazard Class', 'Quantity', 'Shipper', 'Consignee', 'Flags']],
      body: cargo.map(c => [
        c.description.split('—')[0].trim(),
        c.type,
        c.hazardClass || '—',
        c.weight > 0 ? `${c.weight.toLocaleString()} ${c.unit}` : 'Unknown',
        c.shipper,
        c.consignee,
        c.flags.length > 0 ? c.flags.join('; ').slice(0, 60) + (c.flags.join('; ').length > 60 ? '…' : '') : '—',
      ]),
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: C.lightbg },
      didParseCell: (data) => {
        if (data.column.index === 6 && data.section === 'body') {
          if ((data.cell.raw as string) !== '—') {
            data.cell.styles.textColor = C.red;
            data.cell.styles.fontStyle = 'bold';
          }
        }
        if (data.column.index === 2 && data.section === 'body') {
          if ((data.cell.raw as string) !== '—') {
            data.cell.styles.textColor = C.orange;
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...C.grey);
    doc.text('No cargo manifests found in VVOCC database. Request declaration from master at boarding.', 14, y);
    y += 8;
  }

  // ── ⑤ Voyage — Ports of Call ──────────────────────────────────────────────
  y = sectionHeader(doc, y, '4. Voyage Data — Ports of Call', PW);

  // Next port
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...C.grey);
  doc.text('NEXT PORT OF CALL:', 14, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...C.black);
  doc.text(vessel.destination || 'Not declared', 66, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...C.grey);
  doc.text(`ETA: ${vessel.eta ? new Date(vessel.eta).toLocaleDateString('en-GB') : 'Unknown'}`, 66 + 52, y);
  y += 7;

  const portRows = voyages.slice(0, 10).map((v, i) => [
    String(i + 1),
    v.origin,
    v.destination,
    new Date(v.departure).toLocaleDateString('en-GB'),
    v.arrival ? new Date(v.arrival).toLocaleDateString('en-GB') : 'In progress',
    v.status.toUpperCase(),
  ]);

  if (portRows.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['#', 'Departure Port', 'Arrival Port', 'Departure Date', 'Arrival Date', 'Status']],
      body: portRows,
      styles: { fontSize: 7.5, cellPadding: 2.5, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: C.lightbg },
      columnStyles: { 0: { cellWidth: 8, halign: 'center' } },
      didParseCell: (data) => {
        if (data.column.index === 5 && data.section === 'body') {
          const v = data.cell.raw as string;
          if (v === 'UNKNOWN')  { data.cell.styles.textColor = C.red;    data.cell.styles.fontStyle = 'bold'; }
          if (v === 'DIVERTED') { data.cell.styles.textColor = C.orange; data.cell.styles.fontStyle = 'bold'; }
          if (v === 'ACTIVE')   { data.cell.styles.textColor = C.green;  data.cell.styles.fontStyle = 'bold'; }
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    // If no voyage records, show current voyage as single row
    autoTable(doc, {
      startY: y,
      head: [['#', 'Departure Port', 'Arrival Port', 'Status', 'Speed', 'Course']],
      body: [['1', vessel.origin || '—', vessel.destination || '—', 'ACTIVE (CURRENT)', `${vessel.speed} kts`, `${Math.round(vessel.course)}°`]],
      styles: { fontSize: 7.5, cellPadding: 2.5, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  }

  // ── ⑥ Architectural Layout ────────────────────────────────────────────────
  // Check if we need a new page
  if (y > PH - 80) { doc.addPage(); y = 14; }

  y = sectionHeader(doc, y, '5. Vessel Architectural Layout', PW);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(...C.grey);
  doc.text(`Type: ${vessel.type}  ·  Cargo category: ${vessel.cargoType}  ·  GT: ${vessel.grossTonnage.toLocaleString()}  ·  Built: ${vessel.yearBuilt}`, 14, y);
  y += 5;

  layout.forEach(line => {
    if (y > PH - 20) { doc.addPage(); y = 14; }
    const colon = line.indexOf(':');
    if (colon > -1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...C.navy);
      doc.text(line.slice(0, colon + 1), 14, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...C.black);
      doc.text(line.slice(colon + 1).trim(), 14, y + 4.5, { maxWidth: PW - 28 });
      y += 10;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...C.black);
      doc.text(line, 14, y, { maxWidth: PW - 28 });
      y += 6;
    }
  });
  y += 2;

  // ── ⑦ Last Boarding Record ────────────────────────────────────────────────
  if (y > PH - 60) { doc.addPage(); y = 14; }

  y = sectionHeader(doc, y, '6. Last Boarding Record', PW);

  const outcomeColor =
    boarding['Outcome'] === 'DETAINED'            ? C.red :
    boarding['Outcome'] === 'DEFICIENCIES NOTED'  ? C.orange :
    C.green;

  // Outcome badge
  doc.setFillColor(...outcomeColor);
  doc.roundedRect(PW - 14 - 52, y - 1, 52, 8, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.white);
  doc.text(boarding['Outcome'], PW - 14 - 26, y + 4.5, { align: 'center' });

  Object.entries(boarding).filter(([k]) => k !== 'Outcome').forEach(([k, v]) => {
    if (y > PH - 20) { doc.addPage(); y = 14; }
    y = labelValue(doc, y, k, v as string);
  });
  y += 4;

  // ── ⑧ Last 10 Anomalies ───────────────────────────────────────────────────
  if (y > PH - 60) { doc.addPage(); y = 14; }

  y = sectionHeader(doc, y, '7. Recent Anomaly Events (Last 10)', PW);

  if (vesselAnomalies.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Timestamp', 'Rule', 'Severity', 'Details']],
      body: vesselAnomalies.map(e => [
        new Date(e.timestamp).toLocaleString('en-GB', { timeZone: 'UTC', hour12: false }).replace(',', ''),
        e.ruleName,
        e.severity.toUpperCase(),
        e.details.length > 90 ? e.details.slice(0, 90) + '…' : e.details,
      ]),
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: C.lightbg },
      columnStyles: {
        0: { cellWidth: 36 },
        1: { cellWidth: 48 },
        2: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 'auto' },
      },
      didParseCell: (data) => {
        if (data.column.index === 2 && data.section === 'body') {
          const v = data.cell.raw as string;
          if (v === 'CRITICAL') { data.cell.styles.textColor = C.red;    data.cell.styles.fontStyle = 'bold'; }
          if (v === 'HIGH')     { data.cell.styles.textColor = [180, 60, 0]; data.cell.styles.fontStyle = 'bold'; }
          if (v === 'MEDIUM')   { data.cell.styles.textColor = C.orange;  data.cell.styles.fontStyle = 'bold'; }
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    // Show active anomalies from vessel profile if no events in feed
    if (vessel.activeAnomalies.length > 0) {
      const ruleRows = vessel.activeAnomalies.map(ruleId => {
        const rule = anomalyRules.find(r => r.id === ruleId);
        return [rule?.name ?? ruleId, rule?.category ?? '—', String(rule?.weight ?? '—'), 'Active'];
      });
      autoTable(doc, {
        startY: y,
        head: [['Rule Name', 'Category', 'Weight', 'Status']],
        body: ruleRows,
        styles: { fontSize: 7.5, cellPadding: 2.5, lineColor: [220, 220, 220], lineWidth: 0.2 },
        headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold', fontSize: 7.5 },
        alternateRowStyles: { fillColor: C.lightbg },
        margin: { left: 14, right: 14 },
      });
      y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
    } else {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(...C.grey);
      doc.text('No anomaly events recorded for this vessel in the current monitoring period.', 14, y);
      y += 8;
    }
  }

  // ── ⑨ Threat Assessment ───────────────────────────────────────────────────
  if (y > PH - 70) { doc.addPage(); y = 14; }

  y = sectionHeader(doc, y, '8. Threat Assessment', PW);

  // Composite score bar (text-based)
  const scorePercent = Math.min(100, Math.round((vessel.threatScore / 200) * 100));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...tColor);
  doc.text(`Composite Threat Score: ${vessel.threatScore} / 200  (${scorePercent}%)  —  ${vessel.threatLevel.toUpperCase()}`, 14, y);
  y += 5;

  // Score bar
  doc.setFillColor(220, 220, 220);
  doc.roundedRect(14, y, PW - 28, 5, 1, 1, 'F');
  if (scorePercent > 0) {
    doc.setFillColor(...tColor);
    doc.roundedRect(14, y, ((PW - 28) * scorePercent) / 100, 5, 1, 1, 'F');
  }
  y += 9;

  // Active anomaly rules
  if (vessel.activeAnomalies.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C.grey);
    doc.text('Contributing rules:', 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...C.black);
    const ruleNames = vessel.activeAnomalies
      .map(id => anomalyRules.find(r => r.id === id)?.name ?? id)
      .join('  ·  ');
    doc.text(ruleNames, 50, y, { maxWidth: PW - 64 });
    y += 8;
  }

  // Scenario scores table
  const enabledScenarios = threatScenarios.filter(s => s.enabled);
  if (enabledScenarios.length > 0) {
    const scenarioRows = enabledScenarios.map(s => {
      const score = vessel.triggeredScenarios[s.id] ?? 0;
      const level =
        score >= s.thresholds.critical ? 'CRITICAL' :
        score >= s.thresholds.high     ? 'HIGH' :
        score >= s.thresholds.medium   ? 'MEDIUM' :
        score >= s.thresholds.low      ? 'LOW' : 'NONE';
      return [
        `${s.icon} ${s.name}`,
        String(score),
        String(s.thresholds.critical),
        level,
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [['Threat Scenario', 'Score', 'Critical Threshold', 'Level']],
      body: scenarioRows,
      styles: { fontSize: 8, cellPadding: 2.5, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: C.navy, textColor: C.white, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: C.lightbg },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 20, halign: 'center' },
        2: { cellWidth: 36, halign: 'center' },
        3: { cellWidth: 24, halign: 'center' },
      },
      didParseCell: (data) => {
        if (data.column.index === 3 && data.section === 'body') {
          const v = data.cell.raw as string;
          if (v === 'CRITICAL') { data.cell.styles.textColor = C.red;    data.cell.styles.fontStyle = 'bold'; }
          if (v === 'HIGH')     { data.cell.styles.textColor = [180, 60, 0]; data.cell.styles.fontStyle = 'bold'; }
          if (v === 'MEDIUM')   { data.cell.styles.textColor = C.orange;  data.cell.styles.fontStyle = 'bold'; }
          if (v === 'LOW')      { data.cell.styles.textColor = [30, 100, 160]; }
        }
      },
      margin: { left: 14, right: 14 },
    });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  }

  // ── Footer on every page ─────────────────────────────────────────────────
  const pageCount = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);

    // Bottom classification bar
    doc.setFillColor(...C.red);
    doc.rect(0, PH - 8, PW, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...C.white);
    doc.text('RESTRICTED — FOR OFFICIAL USE ONLY — NOT FOR PUBLIC RELEASE', PW / 2, PH - 3.5, { align: 'center' });

    // Page number
    doc.setFillColor(...C.navy);
    doc.rect(0, PH - 17, PW, 9, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...C.midgrey);
    doc.text(`${vessel.name}  ·  ${refNo}  ·  Generated by C3 Assistant  ·  ${generated}`, 14, PH - 11.5);
    doc.text(`Page ${p} of ${pageCount}`, PW - 14, PH - 11.5, { align: 'right' });
  }

  // Return a blob URL so the browser can download the file
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}
