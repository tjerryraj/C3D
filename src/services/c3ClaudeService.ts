import Anthropic from '@anthropic-ai/sdk';
import type { AppState, C3Message, C3ParsedResponse, RuleRecommendation } from '../types';

const RECOMMENDATION_BLOCK_RE = /```recommendation\s*([\s\S]*?)```/;

export function parseC3Response(rawText: string): C3ParsedResponse {
  const match = rawText.match(RECOMMENDATION_BLOCK_RE);
  if (!match) return { displayContent: rawText };

  try {
    const parsed = JSON.parse(match[1].trim()) as Partial<RuleRecommendation>;
    if (parsed.type && parsed.title && parsed.rationale && parsed.details) {
      const recommendation: RuleRecommendation = {
        type: parsed.type,
        title: parsed.title,
        rationale: parsed.rationale,
        details: parsed.details,
        status: 'pending',
        ...(parsed.ruleLogic ? { ruleLogic: parsed.ruleLogic } : {}),
      };
      return {
        displayContent: rawText.replace(RECOMMENDATION_BLOCK_RE, '').trim(),
        recommendation,
      };
    }
  } catch {
    // malformed JSON — ignore and return full text
  }
  return { displayContent: rawText };
}

export function getCannedC3Response(text: string, vesselCount: number): string {
  const lower = text.toLowerCase();
  if (lower.includes('piracy')) {
    return `Current piracy risk assessment: Gulf of Aden (elevated), Gulf of Guinea (moderate).\n\n**FV CORAL SEA** matches a potential piracy mother-ship profile — small vessel, crew nationality inconsistency, night-only high-speed runs near Singapore TSS. Recommend elevated monitoring.`;
  }
  if (lower.includes('shadow') || lower.includes('sanction')) {
    return `Shadow fleet analysis:\n\n**MT NORTHERN STAR** + **MT GHOST WIND** form a confirmed operational cluster.\n- AIS dark/spoofed\n- Sanctioned owners (OFAC)\n- Bandar Abbas origin\n- Prior STS contact confirmed\n\nThis matches OFAC sanctions listing patterns. Recommend alerting relevant maritime authorities.`;
  }
  if (lower.includes('cable') || lower.includes('infrastructure')) {
    return `Cable infrastructure threat analysis:\n\n**MV DEEP SURVEY** and **MT GHOST WIND** are both loitering over the APCN-2 submarine cable route. MV DEEP SURVEY has been AIS dark for 3.5 hours with no NOTAM filed.\n\nI recommend activating the **Hybrid Maritime Threat** scenario and alerting cable operators.`;
  }
  return `I am continuously monitoring all vessels in the area of interest. Currently tracking ${vesselCount} vessels.\n\nKey observations:\n- **MT GHOST WIND** remains the highest-priority vessel with confirmed AIS spoofing\n- **MT NORTHERN STAR** AIS dark period exceeds 6 hours\n\nDo you want me to run a specific analysis?`;
}

export function buildC3SystemPrompt(state: AppState): string {
  const lines: string[] = [];

  lines.push(
    `You are C3 Assistant, an AI maritime security analyst embedded in a real-time vessel tracking system.`,
    `Your role: detect threats, correlate intelligence, and recommend detection rule changes.`,
    `Always reason from the data provided below. Be concise and professional. Use markdown bold (**text**) for emphasis.`,
    `Do not hallucinate vessel names, positions, or events not listed in this prompt.`,
    ``,
    `When your analysis warrants a rule or scenario change, append exactly one fenced block tagged "recommendation" after your analysis:`,
    `\`\`\`recommendation`,
    `{`,
    `  "type": "new_rule" | "modify_rule" | "new_scenario" | "modify_scenario" | "rule_combination",`,
    `  "title": "Short action title (max 60 chars)",`,
    `  "rationale": "1-2 sentence explanation grounded in the data above",`,
    `  "details": {`,
    `    // modify_rule: { "id": "<existing rule id>", "parameters": [...RuleParameter objects] }`,
    `    // new_rule: { "id": "rule_c3_<slug>", "name": "...", "description": "...", "category": "movement|identity|operational|cargo|crew|association|infrastructure", "weight": 0-100 }`,
    `    // modify_scenario: { "id": "<existing scenario id>", "thresholds": {...}, "ruleWeights": {...} }`,
    `    // new_scenario: { "id": "scenario_c3_<slug>", "name": "...", "description": "...", "icon": "emoji", "color": "#hex", "ruleWeights": {...}, "thresholds": { "low": n, "medium": n, "high": n, "critical": n } }`,
    `  },`,
    `  "status": "pending"`,
    `}`,
    `\`\`\``,
    `Only emit a recommendation block when genuinely warranted. Do not emit empty or trivial ones.`,
    ``,
  );

  // === Vessels ===
  lines.push(`=== TRACKED VESSELS (${state.vessels.length}) ===`);
  for (const v of state.vessels) {
    const anomalies = v.activeAnomalies.length > 0 ? v.activeAnomalies.join(', ') : 'none';
    const sanctioned = v.sankctioned ? 'YES' : 'no';
    lines.push(
      `[${v.id}] ${v.name} | Type: ${v.type} | Flag: ${v.flag} | AIS: ${v.aisStatus} | Threat: ${v.threatLevel} (${v.threatScore}/200) | Pos: ${v.position.lat.toFixed(2)}°N ${v.position.lon.toFixed(2)}°E | Speed: ${v.speed}kn | ${v.origin} → ${v.destination} | Anomalies: ${anomalies} | Sanctioned: ${sanctioned}${v.notes ? ` | Notes: ${v.notes}` : ''}`
    );
  }
  lines.push('');

  // === Anomaly Events ===
  const recentAnomalies = state.anomalyEvents.slice(0, 20);
  lines.push(`=== ACTIVE ANOMALY EVENTS (${recentAnomalies.length}) ===`);
  if (recentAnomalies.length === 0) {
    lines.push('None');
  } else {
    for (const e of recentAnomalies) {
      lines.push(`[${e.id}] ${e.vesselName} — ${e.ruleName} — severity: ${e.severity.toUpperCase()} — ${e.timestamp}`);
      lines.push(`  Details: ${e.details}`);
    }
  }
  lines.push('');

  // === Incidents ===
  lines.push(`=== INCIDENT EVENTS (${state.incidentEvents.length}) ===`);
  if (state.incidentEvents.length === 0) {
    lines.push('None');
  } else {
    for (const inc of state.incidentEvents.slice(0, 10)) {
      const vessels = inc.relatedVesselIds.join(', ') || 'none';
      lines.push(`[${inc.id}] ${inc.title} — ${inc.severity.toUpperCase()} — ${inc.timestamp}`);
      lines.push(`  ${inc.description}`);
      lines.push(`  Related vessels: ${vessels}`);
    }
  }
  lines.push('');

  // === Intelligence Feed ===
  const sortedNews = [...state.newsArticles]
    .sort((a, b) => (a.relevance === 'high' ? -1 : b.relevance === 'high' ? 1 : 0))
    .slice(0, 5);
  lines.push(`=== INTELLIGENCE FEED (${sortedNews.length} most relevant articles) ===`);
  for (const article of sortedNews) {
    lines.push(`[${article.id}] ${article.title} [${article.relevance.toUpperCase()} relevance] [tags: ${article.tags.join(', ')}]`);
    lines.push(`  C3 Summary: ${article.c3Summary}`);
    if (article.relatedVesselIds?.length) {
      lines.push(`  Related vessels: ${article.relatedVesselIds.join(', ')}`);
    }
  }
  lines.push('');

  // === Enabled Rules ===
  const enabledRules = state.anomalyRules.filter(r => r.enabled);
  lines.push(`=== ANOMALY RULES (enabled: ${enabledRules.length}) ===`);
  for (const r of enabledRules) {
    const params = r.parameters?.map(p => `${p.key}: ${p.value}${p.unit}`).join(', ') ?? '';
    lines.push(`[${r.id}] ${r.name} | category: ${r.category} | weight: ${r.weight}${params ? ` | ${params}` : ''}`);
  }

  return lines.join('\n');
}

export async function streamC3Message(
  userText: string,
  state: AppState,
  conversationHistory: C3Message[],
  onDelta: (delta: string) => void,
  onComplete: (fullText: string) => void,
  onError: (err: Error) => void,
): Promise<void> {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;
  console.log('[C3 Claude] Key present:', !!apiKey, apiKey ? `(${apiKey.slice(0, 10)}...)` : 'MISSING');
  if (!apiKey) {
    onError(new Error('NO_API_KEY'));
    return;
  }

  const anthropic = new Anthropic({ apiKey, baseURL: 'https://zenmux.ai/api/anthropic', dangerouslyAllowBrowser: true });
  const systemPrompt = buildC3SystemPrompt(state);

  const messages = [
    ...conversationHistory.slice(-10).map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user' as const, content: userText },
  ];

  let accumulated = '';

  try {
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        accumulated += event.delta.text;
        onDelta(event.delta.text);
      }
    }

    onComplete(accumulated);
  } catch (err) {
    console.error('[C3 Claude] API error:', err);
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}
