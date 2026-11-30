// Shared plumbing for the cron report jobs (daily notify + weekly report).
// `_`-prefixed so Vercel does NOT treat this as a routable serverless function.

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getApps, initializeApp, cert } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import * as nodemailer from 'nodemailer'
import type { Deal, PipelineEvent } from '../../src/types/crm.js'
import type { Alert } from '../../src/lib/crmAlerts.js'
import { mergeMatrix, type RoleMatrix } from '../../src/lib/permissions.js'
import { BUILTIN_ROLE_IDS } from '../../src/lib/roles.js'

// ---- Firebase Admin ----

export function db(): Firestore {
  if (!getApps().length) {
    const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')
    initializeApp({ credential: cert(svc) })
  }
  return getFirestore()
}

// ---- Short-TTL read caching ----
//
// loadDeals/loadEventsSince/loadFunctionDocs each do a full-collection read. They're
// called per MCP tool call and per Telegram-bot chat turn, with no natural rate limit
// on either path (unlike the once-a-day/week cron jobs) — a chatty bot session or a
// burst of MCP tool calls each re-reading the whole collection is what blew through
// Firestore's free daily read quota (141K reads/day against the 50K cap). Caching per
// warm serverless instance absorbs that burst; it resets on cold start and is never
// shared across instances, so it's not a substitute for bounding query/result size,
// just cheap insurance against repeat reads within the same burst.
const READ_CACHE_TTL_MS = 15_000

let dealsCache: { promise: Promise<Deal[]>; expiresAt: number } | null = null

/** Load all deals, mapping Firestore Timestamps to JS Dates. */
export async function loadDeals(store: Firestore): Promise<Deal[]> {
  const now = Date.now()
  if (dealsCache && dealsCache.expiresAt > now) return dealsCache.promise
  const promise = store
    .collection('deals')
    .get()
    .then(snap =>
      snap.docs.map(d => {
        const data = d.data() as Record<string, any>
        return {
          id: d.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() ?? new Date(0),
          updatedAt: data.updatedAt?.toDate?.() ?? new Date(0)
        } as Deal
      })
    )
  dealsCache = { promise, expiresAt: now + READ_CACHE_TTL_MS }
  promise.catch(() => { dealsCache = null })
  return promise
}

/** Drop the cached deals list so the next loadDeals() re-reads — call after writing a deal. */
export function invalidateDealsCache(): void {
  dealsCache = null
}

const eventsCache = new Map<number, { promise: Promise<PipelineEvent[]>; expiresAt: number }>()
// Callers compute startMs as an offset from Date.now(), which differs on every call —
// rounding to the nearest minute lets nearby calls (same burst) share a cache entry.
const EVENTS_CACHE_BUCKET_MS = 60_000

/** Load pipeline events at/after `startMs` (the reliable won/lost/booked history). */
export async function loadEventsSince(store: Firestore, startMs: number): Promise<PipelineEvent[]> {
  const bucket = Math.floor(startMs / EVENTS_CACHE_BUCKET_MS)
  const now = Date.now()
  const hit = eventsCache.get(bucket)
  if (hit && hit.expiresAt > now) return hit.promise
  const promise = store
    .collection('pipelineEvents')
    .where('at', '>=', new Date(startMs))
    .get()
    .then(snap =>
      snap.docs.map(d => {
        const data = d.data() as Record<string, any>
        return { id: d.id, ...data, at: data.at?.toDate?.() ?? new Date(0) } as PipelineEvent
      })
    )
  // Prune expired buckets opportunistically, so a long-lived warm instance doesn't
  // accumulate one entry per distinct time window forever.
  for (const [key, entry] of eventsCache) if (entry.expiresAt <= now) eventsCache.delete(key)
  eventsCache.set(bucket, { promise, expiresAt: now + READ_CACHE_TTL_MS })
  promise.catch(() => { eventsCache.delete(bucket) })
  return promise
}

let functionDocsCache: { promise: Promise<Array<{ id: string; data: Record<string, any> }>>; expiresAt: number } | null = null

/** Load every Function Chart booking doc (raw — callers map to their own shape). */
export async function loadFunctionDocs(store: Firestore): Promise<Array<{ id: string; data: Record<string, any> }>> {
  const now = Date.now()
  if (functionDocsCache && functionDocsCache.expiresAt > now) return functionDocsCache.promise
  const promise = store
    .collection('functions')
    .get()
    .then(snap => snap.docs.map(d => ({ id: d.id, data: d.data() })))
  functionDocsCache = { promise, expiresAt: now + READ_CACHE_TTL_MS }
  promise.catch(() => { functionDocsCache = null })
  return promise
}

/** Drop the cached Function Chart bookings — call after writing a booking. */
export function invalidateFunctionDocsCache(): void {
  functionDocsCache = null
}

// ---- Roles & permissions (mirrors src/stores/permissions.ts + crmUtils.effectiveRole) ----

// Kept in sync with crmUtils.ADMIN_EMAILS — can't import crmUtils here (its `@/`
// alias chain breaks the api bundle). The admin email is always treated as `admin`.
const ADMIN_EMAILS = ['andikrisnatha@theanvayabali.com']

/** A user's effective role: admin-email → 'admin', else their stored role (default 'sales'). */
export function effectiveRole(u: { email?: string; role?: string }): string {
  if (u.email && ADMIN_EMAILS.includes(u.email)) return 'admin'
  return u.role || 'sales'
}

/**
 * Load the role → permission-keys matrix from Firestore, merged onto the built-in
 * defaults (same logic the app's permissions store uses), including custom roles.
 */
export async function loadRoleMatrix(store: Firestore): Promise<RoleMatrix> {
  const [rolesSnap, matrixSnap] = await Promise.all([
    store.collection('settings').doc('roles').get(),
    store.collection('settings').doc('rolePermissions').get()
  ])
  const customList = rolesSnap.exists ? (rolesSnap.data() as any)?.list : null
  const customIds = Array.isArray(customList)
    ? customList
        .map((r: any) => String(r?.id ?? ''))
        .filter((id: string) => id && !BUILTIN_ROLE_IDS.includes(id))
    : []
  const roleIds = [...BUILTIN_ROLE_IDS, ...customIds]
  return mergeMatrix(matrixSnap.exists ? (matrixSnap.data() as any) : null, roleIds)
}

/** Whether a user's role grants a permission key. Admin always does. */
export function roleGrants(matrix: RoleMatrix, u: { email?: string; role?: string }, key: string): boolean {
  const role = effectiveRole(u)
  if (role === 'admin') return true
  return (matrix[role] ?? []).includes(key)
}

// ---- Cron auth ----

/** Guard against public access. Returns true if authorized; writes 401 and returns false if not. */
export function authorized(req: VercelRequest, res: VercelResponse): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers['authorization'] !== `Bearer ${secret}`) {
    res.status(401).json({ error: 'Unauthorized' })
    return false
  }
  return true
}

// ---- Email (Gmail SMTP) ----

// Absolute base for links inside emails (email clients can't resolve relative paths).
export const APP_URL = (
  process.env.APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
).replace(/\/$/, '')

let cachedTransport: nodemailer.Transporter | null | undefined
/** Cached Gmail transport, or null when credentials aren't configured (jobs still run). */
export function mailer(): nodemailer.Transporter | null {
  if (cachedTransport !== undefined) return cachedTransport
  const user = process.env.GMAIL_USER
  const pass = process.env.GMAIL_APP_PASSWORD
  cachedTransport =
    user && pass
      ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass } })
      : null
  return cachedTransport
}

export async function sendMail(
  transport: nodemailer.Transporter,
  to: string,
  subject: string,
  html: string,
  text: string
): Promise<void> {
  await transport.sendMail({ from: `Pipeline <${process.env.GMAIL_USER}>`, to, subject, html, text })
}

// ---- HTML primitives (shared look across daily + weekly reports) ----

export const SEVERITY_COLOR: Record<'danger' | 'warning' | 'info', string> = {
  danger: '#dc2626',
  warning: '#d97706',
  info: '#2563eb'
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  )
}

/** Wrap section/body HTML in the standard centered email container. */
export function shell(heading: string, intro: string, bodyHtml: string): string {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#111">
    <h2 style="margin:0 0 4px">${escapeHtml(heading)}</h2>
    <p style="color:#555;margin:0 0 20px">${escapeHtml(intro)}</p>
    ${bodyHtml}
    ${APP_URL ? button(`${APP_URL}/crm`, 'Open your pipeline') : ''}
    <p style="color:#999;font-size:12px;margin-top:24px">You're receiving this because you have active deals in the pipeline.</p>
  </div>`
}

/** A titled section block. */
export function section(title: string, innerHtml: string): string {
  return `<div style="margin:0 0 20px">
    <h3 style="margin:0 0 8px;font-size:15px;color:#111">${escapeHtml(title)}</h3>
    ${innerHtml}
  </div>`
}

/** A row of stat tiles, e.g. [{label:'Won', value:'3'}, …]. */
export function statRow(stats: Array<{ label: string; value: string }>): string {
  const cells = stats
    .map(
      s => `<td style="padding:10px 12px;border:1px solid #eee;border-radius:8px;text-align:center">
        <div style="font-size:18px;font-weight:700;color:#111">${escapeHtml(s.value)}</div>
        <div style="font-size:11px;color:#777;text-transform:uppercase;letter-spacing:.03em;margin-top:2px">${escapeHtml(s.label)}</div>
      </td>`
    )
    .join('<td style="width:8px"></td>')
  return `<table style="width:100%;border-collapse:separate;border-spacing:0"><tr>${cells}</tr></table>`
}

export function button(href: string, label: string): string {
  return `<p style="margin:20px 0"><a href="${href}" style="background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-size:14px">${escapeHtml(label)}</a></p>`
}

/** A table of alerts (severity dot + linked company + message), or an all-clear line. */
export function alertTable(alerts: Alert[]): string {
  if (!alerts.length) {
    return `<p style="color:#16a34a;font-size:14px;margin:0">✅ Nothing needs attention.</p>`
  }
  const rows = alerts
    .map(a => {
      const href = APP_URL ? `${APP_URL}/crm?deal=${a.dealId}` : '#'
      return `<tr>
        <td style="padding:10px 12px;border-bottom:1px solid #eee;vertical-align:top">
          <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${SEVERITY_COLOR[a.severity]};margin-right:8px"></span>
          <a href="${href}" style="color:#111;text-decoration:none;font-weight:600">${escapeHtml(a.company)}</a>
          <div style="color:#555;font-size:13px;margin-top:2px">${escapeHtml(a.message)}</div>
        </td>
      </tr>`
    })
    .join('')
  return `<table style="width:100%;border-collapse:collapse;border:1px solid #eee;border-radius:8px;overflow:hidden">${rows}</table>`
}
