/** The crew portraits in `public/illustrations/agents`, cut by the brand kit from its crew sheet. */
export const AGENT_PORTRAITS = ['reader', 'writer', 'researcher', 'planner', 'builder', 'support'] as const;

export type AgentPortrait = (typeof AGENT_PORTRAITS)[number];

/**
 * A stable portrait per agent: the same id always draws the same rook, so an
 * agent keeps its face across pages and reloads without storing a choice.
 */
export function portraitFor(agentId: string): AgentPortrait {
  let hash = 0;
  for (const char of agentId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AGENT_PORTRAITS[hash % AGENT_PORTRAITS.length] ?? AGENT_PORTRAITS[0];
}

export function portraitUrl(agentId: string): string {
  return '/illustrations/agents/' + portraitFor(agentId) + '.webp';
}
