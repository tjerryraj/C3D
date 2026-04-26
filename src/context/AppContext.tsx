import React, { createContext, useContext, useReducer, useCallback, useRef } from 'react';
import type {
  AppState, Vessel, AnomalyRule, ThreatScenario, AnomalyEvent,
  NewsArticle, C3Message, ThreatLevel, IncidentEvent,
} from '../types';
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
  | { type: 'ACKNOWLEDGE_ANOMALY'; payload: string };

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
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_DARK_MODE': return { ...state, darkMode: action.payload };
    case 'SET_SELECTED_VESSEL': return { ...state, selectedVesselId: action.payload };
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
    <AppContext.Provider value={{ state, dispatch, startDemo, stopDemo, sendC3Message, acceptRecommendation, rejectRecommendation }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
