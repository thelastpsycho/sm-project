import type { RequestMeta } from './request'

export type ContractForm = {
  market: string
  company: string
  title: string
  fullName: string
  designation: string
  addressLine1: string
  addressLine2: string
  email: string
  phone: string
  allotment: string[]
  notifyMe: string[]
  emailToNotify: string
}

export type ContractResponse = {
  market: string
  company: string
  title: string
  fullName: string
  designation: string
  addressLine1: string
  addressLine2: string
  email: string
  phone: string
  allotment: string[]
  notifyMe: string[]
  emailToNotifyWhenContractIsReady: string
  submittedAt: string
  formMode: string
}

/** A submitted contract request as stored in Firestore ('contracts' collection). */
export type ContractRecord = ContractForm & RequestMeta & { id: string }