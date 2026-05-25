export type ThreatLevel = 'none' | 'low' | 'medium' | 'high' | 'critical';
export type AisStatus = 'active' | 'dark' | 'spoofed' | 'irregular';

export interface Position {
  lat: number;
  lon: number;
}

export interface Vessel {
  id: string;
  mmsi: string;
  imo: string;
  name: string;
  callsign: string;
  flag: string;
  type: string;
  grossTonnage: number;
  yearBuilt: number;
  position: Position;
  speed: number;
  course: number;
  heading: number;
  aisStatus: AisStatus;
  lastSeen: string;
  origin: string;
  destination: string;
  eta: string | null;
  cargo: string;
  cargoType: 'general' | 'bulk' | 'tanker' | 'container' | 'fishing' | 'survey' | 'unknown';
  draught: number;
  owner: string;
  operator: string;
  manager: string;
  crewCount: number;
  crewNationalities: string[];
  threatLevel: ThreatLevel;
  threatScore: number;
  activeAnomalies: string[];
  triggeredScenarios: Record<string, number>;
  history: VesselHistoryPoint[];
  notes: string;
  sankctioned: boolean;
  knownAssociates: string[];
  photoUrl?: string;
}

export interface VesselHistoryPoint {
  timestamp: string;
  position: Position;
  speed: number;
  aisStatus: AisStatus;
}

export interface RuleParameter {
  key: string;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
}

export interface AnomalyRule {
  id: string;
  name: string;
  description: string;
  category: 'movement' | 'identity' | 'operational' | 'cargo' | 'crew' | 'association' | 'infrastructure';
  weight: number;
  enabled: boolean;
  triggeredVessels: string[];
  lastTriggered: string | null;
  totalTriggers: number;
  thresholds?: Record<string, number>;
  parameters?: RuleParameter[];
  isNew?: boolean;
  recommendedBy?: 'user' | 'c3';
}

export interface ThreatScenario {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  ruleWeights: Record<string, number>;
  thresholds: { low: number; medium: number; high: number; critical: number };
  enabled: boolean;
  isNew?: boolean;
  recommendedBy?: 'user' | 'c3';
  lastModified: string;
}

export interface AnomalyEvent {
  id: string;
  vesselId: string;
  vesselName: string;
  ruleId: string;
  ruleName: string;
  timestamp: string;
  details: string;
  position: Position;
  severity: ThreatLevel;
  acknowledged: boolean;
}

export type IncidentType = 'cable_interference' | 'piracy' | 'explosion' | 'collision' | 'grounding' | 'armed_boarding';

export interface IncidentEvent {
  id: string;
  type: IncidentType;
  title: string;
  description: string;
  position: Position;
  timestamp: string;
  severity: ThreatLevel;
  relatedVesselIds: string[];
  acknowledged: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  excerpt: string;
  tags: string[];
  region: string;
  c3Summary: string;
  relevance: 'high' | 'medium' | 'low';
  relatedScenarios: string[];
  relatedVesselIds?: string[];
  read: boolean;
  breaking?: boolean;
}

export type C3MessageRole = 'user' | 'assistant';

export interface RuleRecommendation {
  type: 'new_rule' | 'modify_rule' | 'new_scenario' | 'modify_scenario' | 'rule_combination';
  title: string;
  rationale: string;
  ruleLogic?: string;
  details: Partial<AnomalyRule> | Partial<ThreatScenario> | Record<string, unknown>;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface C3ReportAttachment {
  vesselName: string;
  fileName: string;
  blobUrl: string;
}

export interface C3Message {
  id: string;
  role: C3MessageRole;
  content: string;
  timestamp: string;
  recommendation?: RuleRecommendation;
  triggerType?: 'news' | 'anomaly_cluster' | 'user';
  report?: C3ReportAttachment;
}

// ── Entity Intelligence Model ────────────────────────────────────────────────

export interface Company {
  id: string;
  name: string;
  country: string;
  registrationNumber: string;
  established: string;
  address: string;
  description: string;
  type: 'owner' | 'operator' | 'manager' | 'charterer' | 'broker';
  ownedVesselIds: string[];
  operatedVesselIds: string[];
  sanctioned: boolean;
  sanctionDetails?: string;
  linkedCompanyIds: string[];
  riskLevel: 'none' | 'low' | 'medium' | 'high';
}

export interface VoyageHistoryEntry {
  voyageId: string;
  vesselId: string;
  vesselName: string;
  role: string;
  from: string;
  to: string | null;
  origin: string;
  destination: string;
}

export interface CrewMember {
  id: string;
  name: string;
  rank: string;
  nationality: string;
  passportNumber: string;
  seamansBookNumber: string;
  dateOfBirth: string;
  voyageHistory: VoyageHistoryEntry[];
  flagged: boolean;
  flagReason?: string;
  currentVesselId: string | null;
  riskLevel: 'none' | 'low' | 'medium' | 'high';
}

export interface CargoManifest {
  id: string;
  description: string;
  type: string;
  hazardClass?: string;
  weight: number;
  unit: string;
  vesselId: string;
  voyageId: string;
  shipper: string;
  consignee: string;
  origin: string;
  destination: string;
  declarationDate: string;
  flags: string[];
}

export interface VoyageRecord {
  id: string;
  vesselId: string;
  vesselName: string;
  departure: string;
  arrival: string | null;
  origin: string;
  destination: string;
  crewIds: string[];
  cargoIds: string[];
  anomalyEventIds: string[];
  status: 'active' | 'completed' | 'diverted' | 'unknown';
  companyId: string;
}

export type EntityType = 'vessel' | 'company' | 'crew' | 'cargo' | 'voyage';

export interface C3StreamingState {
  messageId: string;
  partialContent: string;
  isStreaming: boolean;
}

export interface C3ParsedResponse {
  displayContent: string;
  recommendation?: RuleRecommendation;
}

export interface DemoStep {
  id: string;
  delayMs: number;
  type: 'vessel_update' | 'anomaly_event' | 'incident_event' | 'news_article' | 'c3_message' | 'threat_update' | 'breaking_news';
  payload: Record<string, unknown>;
  description: string;
}

export interface AppState {
  vessels: Vessel[];
  anomalyRules: AnomalyRule[];
  threatScenarios: ThreatScenario[];
  anomalyEvents: AnomalyEvent[];
  incidentEvents: IncidentEvent[];
  newsArticles: NewsArticle[];
  c3Messages: C3Message[];
  selectedVesselId: string | null;
  demoRunning: boolean;
  demoStep: number;
  darkMode: boolean;
  breakingNewsId: string | null;
  /** Maps alertId → c3MessageId for alerts that have been investigated */
  investigatedAlertIds: Record<string, string>;
  /** When set, the C3 chat opens and scrolls to this message ID */
  focusC3MessageId: string | null;
  /** When set, the map flies to this position then resets to null */
  mapFlyTo: { lat: number; lon: number; zoom?: number } | null;
  /** MMSI of the background vessel whose detail panel is open (mutually exclusive with selectedVesselId) */
  selectedBgVesselMmsi: string | null;
  /** Active map-level vessel filters */
  vesselFilters: { flags: string[] };
  /** Guided feature tour state */
  tourActive: boolean;
  tourStep: number;
}
