import React, { createContext, useContext, useReducer, useCallback, useRef } from 'react';
import type {
  AppState, Vessel, AnomalyRule, ThreatScenario, AnomalyEvent,
  NewsArticle, C3Message, ThreatLevel, IncidentEvent,
} from '../types';
import { generateBoardingReportPdf } from '../utils/boardingReportPdf';
import { initialVessels } from '../data/mockVessels';
import { initialAnomalyRules } from '../data/anomalyRules';
import { initialThreatScenarios } from '../data/threatScenarios';
import { initialNewsArticles } from '../data/mockNews';
import { demoTimeline } from '../data/demoTimeline';

type Action =
  | { type: 'SET_DARK_MODE'; payload: boolean }
  | { type: 'UPDATE_VESSEL'; payload: { id: string; updates: Partial<Vessel> } }
  | { type: 'ADD_ANOMALY_EVENT'; payload: AnomalyEvent }
  | { type: 'ADD_INCIDENT_EVENT'; payload: IncidentEvent }
  | { type: 'ACKNOWLEDGE_INCIDENT'; payload: string }
  | { type: 'REMOVE_ANOMALY_EVENT'; payload: string }
  | { type: 'REMOVE_INCIDENT_EVENT'; payload: string }
  | { type: 'CLEAR_ALL_ALERTS' }
  | { type: 'ADD_ANOMALY_RULE'; payload: AnomalyRule }
  | { type: 'UPDATE_ANOMALY_RULE'; payload: { id: string; updates: Partial<AnomalyRule> } }
  | { type: 'ADD_THREAT_SCENARIO'; payload: ThreatScenario }
  | { type: 'UPDATE_THREAT_SCENARIO'; payload: { id: string; updates: Partial<ThreatScenario> } }
  | { type: 'ADD_NEWS_ARTICLE'; payload: NewsArticle }
  | { type: 'SET_BREAKING_NEWS'; payload: string | null }
  | { type: 'MARK_NEWS_READ'; payload: string }
  | { type: 'ADD_C3_MESSAGE'; payload: C3Message }
  | { type: 'SET_DEMO_RUNNING'; payload: boolean }
  | { type: 'SET_DEMO_STEP'; payload: number }
  | { type: 'SET_SELECTED_VESSEL'; payload: string | null }
  | { type: 'ACKNOWLEDGE_ANOMALY'; payload: string }
  | { type: 'SET_INVESTIGATED_ALERT'; payload: { alertId: string; messageId: string } }
  | { type: 'SET_FOCUS_C3_MESSAGE'; payload: string | null }
  | { type: 'SET_MAP_FLY_TO'; payload: { lat: number; lon: number; zoom?: number } | null }
  | { type: 'SET_SELECTED_BG_VESSEL'; payload: string | null }
  | { type: 'ADD_FLAG_FILTER'; payload: string }
  | { type: 'REMOVE_FLAG_FILTER'; payload: string }
  | { type: 'CLEAR_VESSEL_FILTERS' }
  | { type: 'SET_TOUR_ACTIVE'; payload: boolean }
  | { type: 'SET_TOUR_STEP'; payload: number };

const _now = Date.now();
const initialC3Messages: C3Message[] = [
  {
    id: 'c3_init_r1',
    role: 'assistant',
    content: `**Pattern detected — AIS Dark Period threshold review**\n\nAnalysis of recent Singapore Strait transits shows vessels successfully evading detection by maintaining AIS dark periods of **1.5–3 hours** — below the current 4-hour trigger. I recommend lowering the minimum dark duration to **2 hours** to close this gap. At current traffic density, modelled false positive rate increases by approximately 8%, which I assess as acceptable given the detection uplift.`,
    timestamp: new Date(_now - 1000 * 60 * 18).toISOString(),
    recommendation: {
      type: 'modify_rule',
      title: 'Tighten AIS Dark Period — 4 h → 2 h',
      rationale: 'Recent Singapore Strait AIS gap events involve dark periods of 1.5–3 h, below the current 4 h trigger. Lowering the threshold captures these short evasion windows with manageable false-positive impact (~8% increase at current traffic density).',
      details: {
        id: 'rule_ais_dark',
        parameters: [
          { key: 'minHours', label: 'Minimum Dark Duration', value: 2, unit: 'hours', min: 1, max: 24, step: 1 },
        ],
      },
      status: 'pending',
    },
  },
  {
    id: 'c3_init_r2',
    role: 'assistant',
    content: `**Cable corridor detection gap identified**\n\nReview of BOLTARIS and DA YANG YI HAO tracks shows both vessels approached within **1.8 nm** of the APCN-2 route before the current 1.5 nm threshold activated. The 2-hour dwell requirement also delayed alerts by approximately 47 minutes on both tracks.\n\nI recommend expanding the proximity radius to **2.0 nm** and reducing the minimum dwell time to **1 hour**. This would have triggered alerts 47 minutes earlier on both vessels.`,
    timestamp: new Date(_now - 1000 * 60 * 7).toISOString(),
    recommendation: {
      type: 'modify_rule',
      title: 'Expand Cable Corridor Detection Envelope',
      rationale: 'BOLTARIS and DA YANG YI HAO both approached within 1.8 nm of APCN-2 before the 1.5 nm threshold activated. The 2-hour dwell requirement delayed alerts by ~47 minutes. Expanding proximity to 2 nm and reducing dwell to 1 h closes both gaps.',
      details: {
        id: 'rule_cable_proximity',
        parameters: [
          { key: 'proximityNm', label: 'Cable Proximity Radius', value: 2.0, unit: 'nm', min: 0.5, max: 5, step: 0.5 },
          { key: 'minHours', label: 'Minimum Dwell Duration', value: 1, unit: 'hours', min: 1, max: 8, step: 1 },
          { key: 'maxSpeedKnots', label: 'Speed Threshold', value: 2.0, unit: 'knots', min: 0.5, max: 5.0, step: 0.5 },
        ],
      },
      status: 'pending',
    },
  },
];

const initialState: AppState = {
  vessels: initialVessels,
  anomalyRules: initialAnomalyRules,
  threatScenarios: initialThreatScenarios,
  anomalyEvents: [],
  incidentEvents: [],
  newsArticles: initialNewsArticles,
  c3Messages: initialC3Messages,
  selectedVesselId: null,
  demoRunning: false,
  demoStep: 0,
  darkMode: true,
  breakingNewsId: null,
  investigatedAlertIds: {},
  focusC3MessageId: null,
  mapFlyTo: null,
  selectedBgVesselMmsi: null,
  vesselFilters: { flags: [] },
  tourActive: false,
  tourStep: 0,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_DARK_MODE': return { ...state, darkMode: action.payload };
    case 'SET_SELECTED_VESSEL': return { ...state, selectedVesselId: action.payload, selectedBgVesselMmsi: null };
    case 'SET_BREAKING_NEWS': return { ...state, breakingNewsId: action.payload };

    case 'UPDATE_VESSEL':
      return {
        ...state,
        vessels: state.vessels.map(v =>
          v.id === action.payload.id ? { ...v, ...action.payload.updates } : v
        ),
      };

    case 'ADD_ANOMALY_EVENT':
      return { ...state, anomalyEvents: [action.payload, ...state.anomalyEvents].slice(0, 100) };

    case 'ADD_INCIDENT_EVENT':
      return { ...state, incidentEvents: [action.payload, ...state.incidentEvents] };

    case 'ACKNOWLEDGE_INCIDENT':
      return {
        ...state,
        incidentEvents: state.incidentEvents.map(e =>
          e.id === action.payload ? { ...e, acknowledged: true } : e
        ),
      };

    case 'ADD_ANOMALY_RULE': return { ...state, anomalyRules: [...state.anomalyRules, action.payload] };

    case 'UPDATE_ANOMALY_RULE':
      return {
        ...state,
        anomalyRules: state.anomalyRules.map(r =>
          r.id === action.payload.id ? { ...r, ...action.payload.updates } : r
        ),
      };

    case 'ADD_THREAT_SCENARIO': return { ...state, threatScenarios: [...state.threatScenarios, action.payload] };

    case 'UPDATE_THREAT_SCENARIO':
      return {
        ...state,
        threatScenarios: state.threatScenarios.map(s =>
          s.id === action.payload.id ? { ...s, ...action.payload.updates } : s
        ),
      };

    case 'ADD_NEWS_ARTICLE': return { ...state, newsArticles: [action.payload, ...state.newsArticles] };

    case 'MARK_NEWS_READ':
      return { ...state, newsArticles: state.newsArticles.map(a => a.id === action.payload ? { ...a, read: true } : a) };

    case 'ADD_C3_MESSAGE': return { ...state, c3Messages: [...state.c3Messages, action.payload] };

    case 'SET_DEMO_RUNNING': return { ...state, demoRunning: action.payload };
    case 'SET_DEMO_STEP': return { ...state, demoStep: action.payload };

    case 'ACKNOWLEDGE_ANOMALY':
      return {
        ...state,
        anomalyEvents: state.anomalyEvents.map(e =>
          e.id === action.payload ? { ...e, acknowledged: true } : e
        ),
      };

    case 'REMOVE_ANOMALY_EVENT':
      return { ...state, anomalyEvents: state.anomalyEvents.filter(e => e.id !== action.payload) };

    case 'REMOVE_INCIDENT_EVENT':
      return { ...state, incidentEvents: state.incidentEvents.filter(e => e.id !== action.payload) };

    case 'CLEAR_ALL_ALERTS':
      return { ...state, anomalyEvents: [], incidentEvents: [] };

    case 'SET_INVESTIGATED_ALERT':
      return {
        ...state,
        investigatedAlertIds: {
          ...state.investigatedAlertIds,
          [action.payload.alertId]: action.payload.messageId,
        },
      };

    case 'SET_FOCUS_C3_MESSAGE':
      return { ...state, focusC3MessageId: action.payload };

    case 'SET_MAP_FLY_TO':
      return { ...state, mapFlyTo: action.payload };

    case 'SET_SELECTED_BG_VESSEL':
      return { ...state, selectedBgVesselMmsi: action.payload, selectedVesselId: null };

    case 'ADD_FLAG_FILTER':
      if (state.vesselFilters.flags.includes(action.payload)) return state;
      return { ...state, vesselFilters: { ...state.vesselFilters, flags: [...state.vesselFilters.flags, action.payload] } };

    case 'REMOVE_FLAG_FILTER':
      return { ...state, vesselFilters: { ...state.vesselFilters, flags: state.vesselFilters.flags.filter(f => f !== action.payload) } };

    case 'CLEAR_VESSEL_FILTERS':
      return { ...state, vesselFilters: { flags: [] } };

    case 'SET_TOUR_ACTIVE':
      return { ...state, tourActive: action.payload, tourStep: action.payload ? 0 : state.tourStep };

    case 'SET_TOUR_STEP':
      return { ...state, tourStep: action.payload };

    default: return state;
  }
}

interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  startDemo: () => void;
  stopDemo: () => void;
  sendC3Message: (text: string) => void;
  acceptRecommendation: (messageId: string, recommendation: C3Message['recommendation']) => void;
  rejectRecommendation: (messageId: string) => void;
  generateBoardingReport: (vesselId: string) => void;
  investigateAlert: (alertId: string, kind: 'anomaly' | 'incident') => void;
  focusInvestigation: (alertId: string) => void;
  navigateToVessel: (vesselId: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const demoTimerRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stopDemo = useCallback(() => {
    demoTimerRef.current.forEach(t => clearTimeout(t));
    demoTimerRef.current = [];
    dispatch({ type: 'SET_DEMO_RUNNING', payload: false });
    dispatch({ type: 'SET_DEMO_STEP', payload: 0 });
    dispatch({ type: 'SET_BREAKING_NEWS', payload: null });
  }, []);

  const startDemo = useCallback(() => {
    demoTimerRef.current.forEach(t => clearTimeout(t));
    demoTimerRef.current = [];
    dispatch({ type: 'SET_DEMO_RUNNING', payload: true });
    dispatch({ type: 'SET_DEMO_STEP', payload: 0 });

    demoTimeline.forEach((step, idx) => {
      const timer = setTimeout(() => {
        dispatch({ type: 'SET_DEMO_STEP', payload: idx + 1 });

        if (step.type === 'vessel_update') {
          const { vesselId, updates, newAnomaly, anomalyDetails } = step.payload as {
            vesselId: string; updates: Partial<Vessel>; newAnomaly?: string; anomalyDetails?: string;
          };
          const vessel = initialVessels.find(v => v.id === vesselId);
          dispatch({ type: 'UPDATE_VESSEL', payload: { id: vesselId, updates } });

          if (newAnomaly) {
            const rule = initialAnomalyRules.find(r => r.id === newAnomaly);
            dispatch({
              type: 'ADD_ANOMALY_EVENT',
              payload: {
                id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                vesselId,
                vesselName: vessel?.name ?? vesselId,
                ruleId: newAnomaly,
                ruleName: rule?.name ?? newAnomaly,
                timestamp: new Date().toISOString(),
                details: anomalyDetails ?? '',
                position: (updates.position ?? vessel?.position) as { lat: number; lon: number },
                severity: 'high',
                acknowledged: false,
              },
            });
            // Update vessel active anomalies
            const current = vessel?.activeAnomalies ?? [];
            dispatch({
              type: 'UPDATE_VESSEL',
              payload: {
                id: vesselId,
                updates: {
                  activeAnomalies: [...current, newAnomaly].filter((v, i, a) => a.indexOf(v) === i),
                  lastSeen: new Date().toISOString(),
                },
              },
            });
          }
        }

        if (step.type === 'anomaly_event') {
          const { vesselId, ruleId, details } = step.payload as { vesselId: string; ruleId: string; details: string };
          const vessel = initialVessels.find(v => v.id === vesselId);
          const rule = initialAnomalyRules.find(r => r.id === ruleId);
          dispatch({
            type: 'ADD_ANOMALY_EVENT',
            payload: {
              id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              vesselId,
              vesselName: vessel?.name ?? vesselId,
              ruleId,
              ruleName: rule?.name ?? ruleId,
              timestamp: new Date().toISOString(),
              details,
              position: vessel?.position ?? { lat: 0, lon: 0 },
              severity: 'medium',
              acknowledged: false,
            },
          });
        }

        if (step.type === 'incident_event') {
          const { id, type, title, description, position, severity, relatedVesselIds } = step.payload as {
            id: string; type: IncidentEvent['type']; title: string; description: string;
            position: { lat: number; lon: number }; severity: ThreatLevel; relatedVesselIds: string[];
          };
          dispatch({
            type: 'ADD_INCIDENT_EVENT',
            payload: { id, type, title, description, position, severity, relatedVesselIds, timestamp: new Date().toISOString(), acknowledged: false },
          });
        }

        if (step.type === 'breaking_news') {
          const { articleId } = step.payload as { articleId: string };
          dispatch({ type: 'SET_BREAKING_NEWS', payload: articleId });
          dispatch({ type: 'MARK_NEWS_READ', payload: '' }); // keep unread for breaking
        }

        if (step.type === 'threat_update') {
          const { vesselId, threatLevel, threatScore, triggeredScenarios } = step.payload as {
            vesselId: string; threatLevel: ThreatLevel; threatScore: number; triggeredScenarios: Record<string, number>;
          };
          dispatch({ type: 'UPDATE_VESSEL', payload: { id: vesselId, updates: { threatLevel, threatScore, triggeredScenarios } } });
        }

        if (step.type === 'c3_message') {
          const { content, recommendation } = step.payload as { content: string; recommendation?: C3Message['recommendation'] };
          dispatch({
            type: 'ADD_C3_MESSAGE',
            payload: {
              id: `c3_${Date.now()}`,
              role: 'assistant',
              content,
              timestamp: new Date().toISOString(),
              recommendation,
            },
          });
        }
      }, step.delayMs);

      demoTimerRef.current.push(timer);
    });

    const finalTimer = setTimeout(() => {
      dispatch({ type: 'SET_DEMO_RUNNING', payload: false });
    }, demoTimeline[demoTimeline.length - 1].delayMs + 3000);
    demoTimerRef.current.push(finalTimer);
  }, []);

  const acceptRecommendation = useCallback((messageId: string, recommendation: C3Message['recommendation']) => {
    void messageId;
    const userMsg: C3Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: 'Accept — please apply this to the active detection framework.',
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_C3_MESSAGE', payload: userMsg });

    if (recommendation?.type === 'modify_rule') {
      const d = recommendation.details as { id?: string } & Record<string, unknown>;
      if (d.id) {
        dispatch({
          type: 'UPDATE_ANOMALY_RULE',
          payload: {
            id: d.id as string,
            updates: {
              ...(Array.isArray(d.parameters) && { parameters: d.parameters as AnomalyRule['parameters'] }),
            },
          },
        });
      }
    }

    if (recommendation?.type === 'new_rule') {
      const d = recommendation.details as Partial<AnomalyRule>;
      dispatch({
        type: 'ADD_ANOMALY_RULE',
        payload: {
          id: d.id ?? `rule_c3_${Date.now()}`,
          name: d.name ?? recommendation.title,
          description: d.description ?? recommendation.rationale,
          category: d.category ?? 'operational',
          weight: d.weight ?? 80,
          enabled: true,
          triggeredVessels: [],
          lastTriggered: null,
          totalTriggers: 0,
          isNew: true,
          recommendedBy: 'c3',
        },
      });
    }

    if (recommendation?.type === 'modify_scenario') {
      const d = recommendation.details as Partial<ThreatScenario>;
      if (d.id) {
        dispatch({
          type: 'UPDATE_THREAT_SCENARIO',
          payload: {
            id: d.id,
            updates: {
              ...(d.thresholds && { thresholds: d.thresholds }),
              ...(d.ruleWeights && { ruleWeights: d.ruleWeights }),
              lastModified: new Date().toISOString(),
            },
          },
        });
      }
    }

    const confirmMsg: C3Message = {
      id: `c3_confirm_${Date.now()}`,
      role: 'assistant',
      content: 'Confirmed. Changes applied to the active detection framework. Threat assessments will recalculate on the next cycle. I will continue monitoring for corroborating patterns and escalate if conditions worsen.',
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_C3_MESSAGE', payload: confirmMsg });
  }, []);

  const sendC3Message = useCallback((text: string) => {
    const userMsg: C3Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_C3_MESSAGE', payload: userMsg });

    setTimeout(() => {
      const lower = text.toLowerCase();
      let content = `I am continuously monitoring all vessels in the area of interest. Currently tracking ${initialVessels.length} vessels.\n\nKey observations:\n- **MT GHOST WIND** remains the highest-priority vessel with confirmed AIS spoofing\n- **MT NORTHERN STAR** AIS dark period exceeds 6 hours\n\nDo you want me to run a specific analysis?`;
      if (lower.includes('piracy')) content = `Current piracy risk assessment: Gulf of Aden (elevated), Gulf of Guinea (moderate).\n\n**FV CORAL SEA** matches a potential piracy mother-ship profile — small vessel, crew nationality inconsistency, night-only high-speed runs near Singapore TSS. Recommend elevated monitoring.`;
      else if (lower.includes('shadow') || lower.includes('sanction')) content = `Shadow fleet analysis:\n\n**MT NORTHERN STAR** + **MT GHOST WIND** form a confirmed operational cluster.\n- AIS dark/spoofed\n- Sanctioned owners (OFAC)\n- Bandar Abbas origin\n- Prior STS contact confirmed\n\nThis matches OFAC sanctions listing patterns. Recommend alerting relevant maritime authorities.`;
      else if (lower.includes('cable') || lower.includes('infrastructure')) content = `Cable infrastructure threat analysis:\n\n**MV DEEP SURVEY** and **MT GHOST WIND** are both loitering over the APCN-2 submarine cable route. MV DEEP SURVEY has been AIS dark for 3.5 hours with no NOTAM filed.\n\nI recommend activating the **Hybrid Maritime Threat** scenario and alerting cable operators.`;

      dispatch({
        type: 'ADD_C3_MESSAGE',
        payload: { id: `c3_${Date.now()}`, role: 'assistant', content, timestamp: new Date().toISOString() },
      });
    }, 1200);
  }, []);

  const generateBoardingReport = useCallback((vesselId: string) => {
    const vessel = state.vessels.find(v => v.id === vesselId);
    if (!vessel) return;

    // User request message
    dispatch({
      type: 'ADD_C3_MESSAGE',
      payload: {
        id: `user_${Date.now()}`,
        role: 'user',
        content: `Generate a boarding operations report for ${vessel.name} (IMO ${vessel.imo}).`,
        timestamp: new Date().toISOString(),
      },
    });

    // Generate PDF (synchronous) and produce a blob URL
    const blobUrl  = generateBoardingReportPdf(
      vessel,
      state.anomalyEvents,
      state.threatScenarios,
      state.anomalyRules,
    );
    const fileName = `Boarding_Report_${vessel.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;

    // C3 Assistant response with the report attachment
    const threatSummary =
      vessel.threatLevel === 'none' ? 'no significant threat indicators' :
      vessel.threatLevel === 'low'  ? 'low-level indicators only' :
      vessel.threatLevel === 'medium' ? `medium threat — ${vessel.activeAnomalies.length} active anomal${vessel.activeAnomalies.length === 1 ? 'y' : 'ies'}` :
      vessel.threatLevel === 'high' ? `elevated threat (score ${vessel.threatScore}/200) — recommend heightened vigilance` :
      `CRITICAL threat (score ${vessel.threatScore}/200) — full PPE and armed escort recommended`;

    dispatch({
      type: 'ADD_C3_MESSAGE',
      payload: {
        id: `c3_report_${Date.now()}`,
        role: 'assistant',
        content: `**Boarding Operations Report — ${vessel.name}**\n\nReport compiled. The document includes vessel identity, crew manifest (${vessel.crewCount} persons), cargo and ISPS security status, last 10 ports of call, vessel architectural layout, last boarding record, recent anomaly events, and full threat assessment.\n\n**Threat summary:** ${threatSummary}.\n\nClick the link below to download the PDF.`,
        timestamp: new Date().toISOString(),
        report: { vesselName: vessel.name, fileName, blobUrl },
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.vessels, state.anomalyEvents, state.threatScenarios, state.anomalyRules]);

  const focusInvestigation = useCallback((alertId: string) => {
    const msgId = state.investigatedAlertIds[alertId];
    if (msgId) dispatch({ type: 'SET_FOCUS_C3_MESSAGE', payload: msgId });
  }, [state.investigatedAlertIds]);

  const navigateToVessel = useCallback((vesselId: string) => {
    const vessel = state.vessels.find(v => v.id === vesselId);
    if (!vessel) return;
    dispatch({ type: 'SET_SELECTED_VESSEL', payload: vesselId });
    dispatch({ type: 'SET_MAP_FLY_TO', payload: { lat: vessel.position.lat, lon: vessel.position.lon, zoom: 9 } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.vessels]);

  const investigateAlert = useCallback((alertId: string, kind: 'anomaly' | 'incident') => {
    const anomalyEvent  = kind === 'anomaly'   ? state.anomalyEvents.find(e => e.id === alertId)   : undefined;
    const incidentEvent = kind === 'incident'  ? state.incidentEvents.find(e => e.id === alertId)  : undefined;

    if (!anomalyEvent && !incidentEvent) return;

    // Pre-generate the c3 message ID so we can store the mapping immediately
    const c3MsgId = `c3_inv_${Date.now()}`;
    dispatch({ type: 'SET_INVESTIGATED_ALERT', payload: { alertId, messageId: c3MsgId } });

    // ── User message ──────────────────────────────────────────────────────
    const subject = anomalyEvent
      ? `${anomalyEvent.ruleName} alert on ${anomalyEvent.vesselName}`
      : incidentEvent!.title;
    dispatch({
      type: 'ADD_C3_MESSAGE',
      payload: {
        id: `user_inv_${Date.now()}`,
        role: 'user',
        content: `Investigate: ${subject}`,
        timestamp: new Date().toISOString(),
      },
    });

    // ── Generate contextual analysis ──────────────────────────────────────
    setTimeout(() => {
      let content = '';

      if (anomalyEvent) {
        const vessel = state.vessels.find(v => v.id === anomalyEvent.vesselId);
        const rule   = state.anomalyRules.find(r => r.id === anomalyEvent.ruleId);
        const cat    = rule?.category ?? 'operational';
        const sev    = anomalyEvent.severity;
        const ts     = new Date(anomalyEvent.timestamp).toLocaleTimeString('en-GB', { hour12: false });

        // Lead paragraph
        const threatContext = vessel
          ? `**${vessel.name}** (IMO ${vessel.imo} · ${vessel.flag}) currently carries a threat score of **${vessel.threatScore}/200** (${vessel.threatLevel.toUpperCase()}).`
          : `Vessel record not found in current tracking database.`;

        // Category-specific analysis
        const catAnalysis: Record<string, string> = {
          identity: `This is an identity-layer anomaly — the most reliable indicator of deliberate deception. AIS manipulation or identity mismatches are routinely used by sanctioned operators to conceal vessel movements. Cross-referencing IMO registry against declared MMSI and flag state is the immediate priority.`,
          movement: `Movement anomalies at this severity level often indicate covert rendezvous operations, ship-to-ship transfers, or deliberate concealment of a vessel's position. The loitering or dark period should be correlated against nearby vessel traffic to identify potential counterparts.`,
          operational: `Operational anomalies indicate non-standard conduct inconsistent with declared voyage purpose. This warrants a review of the vessel's port state control history, recent cargo declarations, and operator ownership chain for sanctioned entity linkage.`,
          cargo:  `Cargo anomalies carry proliferation and smuggling risk. HAZMAT declarations should be verified against shipper/consignee databases. I recommend requesting the full Dangerous Goods Manifest and cross-referencing consignee against OFAC and EU consolidated lists.`,
          crew:   `Crew anomalies can indicate document fraud, sanctions linkage through crew nationality, or a compromised master. Priority actions: verify crew list against IMO crew certification database, run nationalities against travel ban registers, and confirm seamen's book validity.`,
          association: `Association-layer detections carry the highest confidence for sanctions evasion. Sanctioned entity links are rarely incidental. This vessel should be escalated to the relevant financial intelligence unit and flag state authority for immediate review.`,
          infrastructure: `Infrastructure proximity events near submarine cable routes or port approaches require immediate attention. The combination of low speed, AIS gaps, and cable proximity is a known pre-positioning pattern. Coordinate with cable operators and relevant naval assets.`,
        };

        const actionsByCategory: Record<string, string[]> = {
          identity:      ['Cross-check IMO against Lloyd\'s Register and flag state registry', 'Verify MMSI assignment against ITU database', 'Check for prior name changes or flag-hopping history'],
          movement:      ['Correlate dark period against nearby vessel AIS tracks', 'Request satellite imagery for the affected area and time window', 'Check for STS transfer evidence using radar/optical assets'],
          operational:   ['Request Port State Control inspection at next port of call', 'Pull full voyage history and compare against declared route', 'Verify owner/operator against OFAC SDN and EU consolidated lists'],
          cargo:         ['Request full Dangerous Goods Manifest from master', 'Cross-check shipper/consignee against sanctions databases', 'Consider requesting physical inspection at next anchorage'],
          crew:          ['Verify crew list against IMO STCW database', 'Run all nationalities against travel ban and watch-list registers', 'Confirm seamen\'s book validity with issuing flag state'],
          association:   ['Escalate to financial intelligence unit', 'Notify flag state authority and request detention review', 'Cross-reference beneficial owner network for additional linked vessels'],
          infrastructure:['Alert submarine cable operator(s) in affected corridor', 'Request naval asset repositioning for overwatch', 'Initiate contact with vessel via VHF Ch.16 and request intentions'],
        };

        const actions = actionsByCategory[cat] ?? actionsByCategory.operational;

        content = `**Investigation: ${anomalyEvent.ruleName}**\n` +
          `Triggered at ${ts} · Severity: ${sev.toUpperCase()}\n\n` +
          `${threatContext}\n\n` +
          `**Alert detail:** ${anomalyEvent.details}\n\n` +
          `**Assessment:** ${catAnalysis[cat] ?? catAnalysis.operational}\n\n` +
          (vessel?.activeAnomalies && vessel.activeAnomalies.length > 1
            ? `**Concurrent anomalies on this vessel:** ${vessel.activeAnomalies.length - 1} other rule${vessel.activeAnomalies.length > 2 ? 's' : ''} active — ${sev === 'high' || sev === 'critical' ? 'this pattern is consistent with coordinated evasion activity' : 'cross-correlate for pattern confirmation'}.\n\n`
            : '') +
          `**Recommended actions:**\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`;
      }

      if (incidentEvent) {
        const relatedVessels = incidentEvent.relatedVesselIds
          .map(id => state.vessels.find(v => v.id === id))
          .filter(Boolean);

        const incidentAnalysis: Record<string, string> = {
          piracy:              `Piracy incidents in this region typically involve fast-attack skiffs operating from a mother vessel within 50–80 nm. The attack profile should be compared against small vessel tracks in the 12 hours preceding the incident. Immediate safety-of-life notifications to vessels within 50 nm are the priority.`,
          armed_boarding:      `Armed boarding represents a direct threat to crew safety and vessel integrity. This escalation level indicates a coordinated and pre-planned operation. All vessels within 100 nm should be notified immediately. Flag state and naval authority coordination is required within the hour.`,
          cable_interference:  `Submarine cable interference events may be opportunistic (anchor drag, fishing gear) or deliberate (grey-zone sabotage). Given current threat levels in this AOR, deliberate action cannot be excluded. I recommend correlating the incident time and position against all vessels that transited within 2 nm of the cable route in the preceding 24 hours.`,
          explosion:           `Maritime explosion events require immediate mass-casualty and pollution response coordination. Simultaneously, the cause must be investigated — accident, structural failure, or deliberate attack. Vessels in the vicinity should be directed to standby for rescue operations while the scene is secured.`,
          collision:           `Collision events carry both safety-of-life and potential environmental risk. Beyond immediate SAR response, the circumstances of the collision — speeds, courses, visibility — should be investigated for gross negligence or deliberate ramming. AIS track reconstruction is the first analytical step.`,
          grounding:           `Grounding incidents may indicate navigation errors, chart discrepancies, or deliberate beaching. For vessels with elevated threat profiles, deliberate grounding to avoid boarding or inspection is a known tactic. Review the vessel's course changes in the 2 hours preceding the incident.`,
        };

        const incidentActions: Record<string, string[]> = {
          piracy:             ['Issue Maritime Safety Information (MSI) broadcast to all vessels within 50 nm', 'Alert regional naval coordination centre', 'Request RHIB / helicopter dispatch if assets available'],
          armed_boarding:     ['Declare MAYDAY on behalf of vessel if comms lost', 'Notify flag state, nearest coastal state, and naval authority immediately', 'Activate hostage negotiation and response protocol'],
          cable_interference: ['Notify cable operator(s) for affected route segment', 'Deploy maritime patrol asset to investigate and establish security perimeter', 'Initiate retroactive AIS analysis for all vessels within 2 nm in preceding 24 h'],
          explosion:          ['Coordinate SAR with nearest MRCC', 'Deploy HAZMAT response if pollution risk confirmed', 'Preserve evidence chain for post-incident investigation'],
          collision:          ['Direct all vessels in vicinity to standby for SAR', 'Notify nearest port authority and MRCC', 'Request AIS track and VDR data from both vessels'],
          grounding:          ['Alert Lloyd\'s and P&I Club for pollution liability assessment', 'Request salvage tug standby', 'Notify coastal state authority for environmental protection response'],
        };

        const iType = incidentEvent.type;
        const analysis = incidentAnalysis[iType] ?? incidentAnalysis.piracy;
        const actions  = incidentActions[iType] ?? incidentActions.piracy;
        const ts       = new Date(incidentEvent.timestamp).toLocaleTimeString('en-GB', { hour12: false });
        const vesselContext = relatedVessels.length > 0
          ? `**Related vessels:** ${relatedVessels.map(v => `${v!.name} (${v!.threatLevel.toUpperCase()}, score ${v!.threatScore})`).join(', ')}.`
          : 'No tracked vessels directly linked to this incident in current database.';

        content = `**Investigation: ${incidentEvent.title}**\n` +
          `Reported at ${ts} · Severity: ${incidentEvent.severity.toUpperCase()}\n\n` +
          `${incidentEvent.description}\n\n` +
          `${vesselContext}\n\n` +
          `**Assessment:** ${analysis}\n\n` +
          `**Recommended actions:**\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`;
      }

      dispatch({
        type: 'ADD_C3_MESSAGE',
        payload: {
          id: c3MsgId,
          role: 'assistant',
          content,
          timestamp: new Date().toISOString(),
          triggerType: 'anomaly_cluster',
        },
      });
      // Open chat and scroll to the new message
      dispatch({ type: 'SET_FOCUS_C3_MESSAGE', payload: c3MsgId });
    }, 900);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.anomalyEvents, state.incidentEvents, state.vessels, state.anomalyRules]);

  const rejectRecommendation = useCallback((messageId: string) => {
    void messageId;
    dispatch({
      type: 'ADD_C3_MESSAGE',
      payload: {
        id: `user_${Date.now()}`,
        role: 'user',
        content: 'Reject — do not apply this change.',
        timestamp: new Date().toISOString(),
      },
    });
    dispatch({
      type: 'ADD_C3_MESSAGE',
      payload: {
        id: `c3_reject_${Date.now()}`,
        role: 'assistant',
        content: 'Understood. The recommendation has been logged for analyst review. I will continue monitoring and flag if additional evidence strengthens the case. Is there a modified version of this rule or threshold you would prefer to apply instead?',
        timestamp: new Date().toISOString(),
      },
    });
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch, startDemo, stopDemo, sendC3Message, acceptRecommendation, rejectRecommendation, generateBoardingReport, investigateAlert, focusInvestigation, navigateToVessel }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
