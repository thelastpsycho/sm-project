// A known company/partner contact, built from Tactical Offer / Contract submissions
// (see src/lib/partners.ts). Doc id is a slug of the company name, so re-submitting
// for the same company naturally updates one record instead of creating a duplicate.
export type PartnerRecord = {
  id: string
  company: string
  companyLower: string
  title: string
  fullName: string
  designation: string
  email: string
  phone: string
  addressLine1: string
  addressLine2: string
  updatedAt?: unknown
}
