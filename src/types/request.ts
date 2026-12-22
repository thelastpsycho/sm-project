// Shared metadata for Tactical Offer / Contract request records stored in Firestore
// (collections TACTICAL_OFFERS / CONTRACTS). The form fields themselves stay in
// tacticalOffer.ts / contract.ts — this is just the status/ownership envelope that
// wraps either form, written at submit time and advanced only by api/requests/update.ts.

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'ready' | 'failed'

export type RequestMeta = {
  status: RequestStatus
  submittedByUid: string
  submittedByEmail: string
  submittedByName: string
  linkToPdf?: string
  rejectedReason?: string
  errorMessage?: string
  // Firestore Timestamps once read back; serverTimestamp() sentinels on write.
  createdAt?: unknown
  updatedAt?: unknown
}
