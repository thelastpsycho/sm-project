// Shared plumbing for the request-tracking callback (api/requests/update.ts),
// called back by the n8n Tactical Offer / Contract approval flows.

import type { VercelRequest, VercelResponse } from '@vercel/node'

/** Guard against public access — n8n calls this with the shared secret. */
export function requestsAuthorized(req: VercelRequest, res: VercelResponse): boolean {
  const secret = process.env.REQUESTS_WEBHOOK_SECRET
  if (!secret || req.headers['authorization'] !== `Bearer ${secret}`) {
    res.status(401).json({ error: 'Unauthorized' })
    return false
  }
  return true
}

// Keep in sync with src/lib/firebase.ts COLLECTIONS.TACTICAL_OFFERS / CONTRACTS.
export const REQUEST_COLLECTIONS = ['tacticalOffers', 'contracts'] as const
export type RequestCollection = (typeof REQUEST_COLLECTIONS)[number]
