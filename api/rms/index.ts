// Single dispatched entrypoint for the RMS analytics proxy — consolidates what were
// three separate serverless functions (pace, reports, room-types) into one, to stay
// under Vercel's Hobby-plan function-count cap. Routing is by `endpoint` query param;
// see _shared.ts for the actual proxy/auth/session logic shared across all three.
//
// - pace: daily rooms/revenue/pickup/stly/lyFinal rows for a date range + filter set.
//   RMS clamps out-of-range pickupDays here (unlike reports).
// - reports: aggregated production/marketTrend/behaviour views. Same filters as pace
//   plus dateBasis; RMS hard-400s pickupDays outside 1-90 here.
// - room-types: the lookup payload (companies, markets, nationalities, roomTypes,
//   labels) the Company Analytics page caches once on load.

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleRmsProxy } from './_shared.js'

const PACE_AND_REPORTS_PARAMS = [
  'start',
  'end',
  'companyIds',
  'roomType',
  'marketId',
  'nationalityIds',
  'channels',
  'group',
  'pickupDays',
  'comparison',
  'comparisonStart'
]

const ROUTES: Record<string, { path: string; params: string[] }> = {
  pace: { path: '/api/rms/pace', params: PACE_AND_REPORTS_PARAMS },
  reports: { path: '/api/rms/reports', params: [...PACE_AND_REPORTS_PARAMS, 'dateBasis'] },
  'room-types': { path: '/api/rms/room-types', params: [] }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const endpoint = req.query.endpoint
  const route = typeof endpoint === 'string' ? ROUTES[endpoint] : undefined
  if (!route) {
    res.status(400).json({ status: 'error', message: 'Unknown or missing endpoint' })
    return
  }
  return handleRmsProxy(req, res, route.path, route.params)
}
