// Tiny in-memory handoff for "Resubmit" on the My Requests page: stash a past
// request's form fields here, navigate to the original form, and have it consume
// (read + clear) the prefill on mount. Deliberately not persisted — it only needs
// to survive a single in-SPA navigation, not a page reload.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { TacticalOfferForm } from '@/types/tacticalOffer'
import type { ContractForm } from '@/types/contract'

export const useRequestPrefillStore = defineStore('requestPrefill', () => {
  const tacticalOffer = ref<Partial<TacticalOfferForm> | null>(null)
  const contract = ref<Partial<ContractForm> | null>(null)

  const setTacticalOffer = (form: Partial<TacticalOfferForm>) => {
    tacticalOffer.value = form
  }
  const setContract = (form: Partial<ContractForm>) => {
    contract.value = form
  }

  /** Read and clear in one step, so a later visit to the form doesn't re-apply it. */
  const consumeTacticalOffer = (): Partial<TacticalOfferForm> | null => {
    const value = tacticalOffer.value
    tacticalOffer.value = null
    return value
  }
  const consumeContract = (): Partial<ContractForm> | null => {
    const value = contract.value
    contract.value = null
    return value
  }

  return { setTacticalOffer, setContract, consumeTacticalOffer, consumeContract }
})
