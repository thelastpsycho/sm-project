// Shared plumbing for CRM/pipeline logic reused across api/ entrypoints. Originally
// backed the Telegram chat bot endpoints (bot-summary/bot-company/bot-venue), now
// retired in favor of the MCP server's crm_* tools (api/mcp/_tools/crmTools.ts),
// which still imports `outcome` from here.

import type { Deal, DealStage } from '../../src/types/crm.js'

/** Derived outcome from the single stage axis. Confirmed → won, Lost → lost, else open. */
export function outcome(d: Pick<Deal, 'stage'>): 'open' | 'won' | 'lost' {
  const stage = (d.stage ?? 'New') as DealStage
  if (stage === 'Confirmed') return 'won'
  if (stage === 'Lost') return 'lost'
  return 'open'
}
