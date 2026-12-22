// Callback endpoint for the n8n Tactical Offer / Contract approval flows
// (campaign-webhook, contract-webhook). This is the ONLY way a request record's
// status/linkToPdf change after creation — firestore.rules denies client-side
// update/delete on both collections, so a rep can't self-approve or forge a
// download link; only this Admin-SDK endpoint (gated by REQUESTS_WEBHOOK_SECRET)
// can advance them.

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { FieldValue } from 'firebase-admin/firestore'
import { db } from '../cron/_shared.js'
import { requestsAuthorized, REQUEST_COLLECTIONS, type RequestCollection } from './_shared.js'

const STATUSES = ['approved', 'rejected', 'ready'] as const

function isRequestCollection(value: unknown): value is RequestCollection {
  return REQUEST_COLLECTIONS.includes(value as RequestCollection)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!requestsAuthorized(req, res)) return

  const body = (req.body || {}) as Record<string, any>
  const { collection, id, status, linkToPdf, rejectedReason } = body

  if (!isRequestCollection(collection)) {
    return res.status(400).json({ error: `collection must be one of: ${REQUEST_COLLECTIONS.join(', ')}` })
  }
  if (!id || typeof id !== 'string') return res.status(400).json({ error: 'id required' })
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` })
  }

  const update: Record<string, any> = { status, updatedAt: FieldValue.serverTimestamp() }
  if (linkToPdf) update.linkToPdf = linkToPdf
  if (rejectedReason) update.rejectedReason = rejectedReason

  try {
    await db().collection(collection).doc(id).update(update)
    return res.status(200).json({ ok: true })
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Server error' })
  }
}
