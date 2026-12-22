// Company/partner directory used for Tactical Offer / Contract autocomplete
// (see components/CompanyAutocomplete.vue). Backed by Firestore's PARTNERS
// collection — see firestore.rules for access and the de-dupe rationale.
import { collection, query, where, orderBy, limit, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db, COLLECTIONS } from '@/lib/firebase'
import type { PartnerRecord } from '@/types/partner'

/** 'All Star Bali Wisata' -> 'all-star-bali-wisata' — the doc id, so re-submitting for
 *  the same company (regardless of case/spacing) updates one record, not a duplicate. */
export function slugifyCompany(company: string): string {
  return company
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Prefix search over companyLower — a plain single-field range query, no composite index needed. */
export async function searchPartners(term: string, max = 8): Promise<PartnerRecord[]> {
  const q = term.trim().toLowerCase()
  if (!q) return []
  const snap = await getDocs(
    query(
      collection(db, COLLECTIONS.PARTNERS),
      orderBy('companyLower'),
      where('companyLower', '>=', q),
      where('companyLower', '<=', q + ''),
      limit(max)
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() }) as PartnerRecord)
}

export type PartnerContact = {
  company: string
  title?: string
  fullName?: string
  designation?: string
  email?: string
  phone?: string
  addressLine1?: string
  addressLine2?: string
}

/** Upsert the latest known contact for a company — called fire-and-forget after a
 *  successful submission so the directory self-improves without blocking the user. */
export async function upsertPartner(contact: PartnerContact): Promise<void> {
  const company = contact.company?.trim()
  const slug = company ? slugifyCompany(company) : ''
  if (!slug) return

  await setDoc(
    doc(db, COLLECTIONS.PARTNERS, slug),
    {
      company,
      companyLower: company.toLowerCase(),
      title: contact.title || '',
      fullName: contact.fullName || '',
      designation: contact.designation || '',
      email: contact.email || '',
      phone: contact.phone || '',
      addressLine1: contact.addressLine1 || '',
      addressLine2: contact.addressLine2 || '',
      updatedAt: serverTimestamp()
    },
    { merge: true }
  )
}
