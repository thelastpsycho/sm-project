<template>
  <div class="pb-24 bg-white dark:bg-sm-bg-dark min-h-screen text-sm-ink dark:text-white">
    <!-- Header -->
    <header class="px-5 lg:px-8 py-5 lg:py-6 border-b border-sm-line dark:border-white/10 sticky top-0 z-30 safe-area-top bg-white/90 dark:bg-sm-bg-dark/90 backdrop-blur">
      <div class="max-w-[1200px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="sm-display text-[30px] leading-tight font-extrabold">Contract</h1>
          <p class="text-sm text-sm-muted mt-1">{{ form.company || 'New contract' }} · goes to Revenue for approval, then prepared for the partner</p>
        </div>
        <div class="hidden lg:flex gap-2.5">
          <button
            type="button"
            class="h-11 px-[18px] rounded-xl border border-sm-line dark:border-white/15 bg-white dark:bg-transparent text-sm font-bold hover:bg-sm-surface dark:hover:bg-white/5 transition-colors"
            @click="resetForm"
          >Reset</button>
          <button
            type="submit"
            form="contract-form"
            :disabled="isSubmitting || !isFormValid"
            class="h-11 px-5 rounded-xl bg-sm-ink dark:bg-white text-white dark:text-sm-ink text-sm font-extrabold disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <span v-if="isSubmitting" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true"></span>
            {{ isSubmitting ? 'Submitting…' : 'Submit for approval' }}
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-[1200px] px-5 lg:px-8 pt-7 pb-12 flex flex-wrap gap-10 items-start">
      <!-- Form -->
      <form
        id="contract-form"
        class="flex-[999_1_560px] min-w-0 flex flex-col gap-8"
        novalidate
        @submit.prevent="handleSubmit"
      >
        <!-- Market -->
        <section class="flex flex-col gap-3">
          <h2 class="sm-eyebrow">Market</h2>
          <div role="radiogroup" aria-label="Market" class="flex flex-wrap gap-2">
            <button
              v-for="opt in marketOptions"
              :key="opt.value"
              type="button"
              role="radio"
              :aria-checked="form.market === opt.value"
              class="h-[38px] px-3.5 rounded-full border text-sm font-bold transition-colors"
              :class="form.market === opt.value
                ? 'bg-sm-ink border-sm-ink text-white dark:bg-white dark:border-white dark:text-sm-ink'
                : 'bg-white dark:bg-transparent border-[#D1D1D6] dark:border-white/20 hover:border-sm-ink dark:hover:border-white'"
              @click="form.market = opt.value"
            >{{ opt.label }}</button>
          </div>
        </section>

        <!-- Partner -->
        <section class="flex flex-col gap-4">
          <h2 class="sm-eyebrow">Partner</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            <label class="flex flex-col gap-1.5 sm:col-span-2">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Company</span>
              <CompanyAutocomplete v-model="form.company" placeholder="e.g. Go Vacation" @select="onCompanySelect" />
            </label>

            <div class="flex flex-col gap-1.5">
              <span id="co-title-label" class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Title</span>
              <div role="radiogroup" aria-labelledby="co-title-label" class="self-start flex gap-1 bg-[#F2F2F7] dark:bg-white/10 rounded-[10px] p-[3px]">
                <button
                  v-for="t in titleOptions"
                  :key="t.value"
                  type="button"
                  role="radio"
                  :aria-checked="form.title === t.value"
                  class="h-9 px-3 rounded-lg text-[13px] font-bold transition-colors"
                  :class="form.title === t.value ? 'bg-white dark:bg-white/20 shadow-sm' : 'text-sm-ink-soft dark:text-gray-300'"
                  @click="form.title = t.value"
                >{{ t.label }}</button>
              </div>
            </div>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Full name</span>
              <input v-model="form.fullName" type="text" autocomplete="off" placeholder="John Doe" class="to-field" />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Designation</span>
              <input v-model="form.designation" type="text" placeholder="Manager" class="to-field" />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Email</span>
              <input v-model="form.email" type="email" autocomplete="off" placeholder="user@example.com" class="to-field" />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Phone</span>
              <input v-model="form.phone" type="tel" placeholder="+62 …" class="to-field" />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Address</span>
              <input v-model="form.addressLine1" type="text" placeholder="Street address" class="to-field" />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Address line 2 <span class="font-normal text-sm-muted">(optional)</span></span>
              <input v-model="form.addressLine2" type="text" placeholder="Apt, suite, city" class="to-field" />
            </label>
          </div>
        </section>

        <!-- Options -->
        <section class="flex flex-col gap-3">
          <h2 class="sm-eyebrow">Options</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              role="switch"
              :aria-checked="form.allotment.includes('add')"
              class="flex items-center justify-between gap-3 px-4 py-3.5 rounded-[14px] border border-sm-line dark:border-white/15 bg-white dark:bg-transparent text-left hover:border-sm-ink dark:hover:border-white transition-colors"
              @click="toggleAllotment"
            >
              <span class="flex flex-col gap-1">
                <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Request allotment</span>
                <span class="text-base font-bold">{{ form.allotment.includes('add') ? 'Added to request' : 'Not requested' }}</span>
              </span>
              <span
                class="relative h-7 w-12 rounded-full transition-colors shrink-0"
                :class="form.allotment.includes('add') ? 'bg-sm-ink dark:bg-white' : 'bg-[#E5E5EA] dark:bg-white/15'"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white dark:bg-sm-bg-dark shadow transition-transform"
                  :class="form.allotment.includes('add') ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </span>
            </button>

            <button
              type="button"
              role="switch"
              :aria-checked="form.notifyMe.includes('yes')"
              class="flex items-center justify-between gap-3 px-4 py-3.5 rounded-[14px] border border-sm-line dark:border-white/15 bg-white dark:bg-transparent text-left hover:border-sm-ink dark:hover:border-white transition-colors"
              @click="toggleNotify"
            >
              <span class="flex flex-col gap-1">
                <span class="text-[13px] font-bold text-sm-ink-soft dark:text-gray-300">Email notifications</span>
                <span class="text-base font-bold">{{ form.notifyMe.includes('yes') ? 'On' : 'Off' }}</span>
              </span>
              <span
                class="relative h-7 w-12 rounded-full transition-colors shrink-0"
                :class="form.notifyMe.includes('yes') ? 'bg-sm-ink dark:bg-white' : 'bg-[#E5E5EA] dark:bg-white/15'"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white dark:bg-sm-bg-dark shadow transition-transform"
                  :class="form.notifyMe.includes('yes') ? 'translate-x-5' : 'translate-x-0'"
                ></span>
              </span>
            </button>
          </div>
        </section>

        <!-- Error Message -->
        <div v-if="errorMessage" class="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3" role="alert">
          <p class="text-sm font-medium text-red-700 dark:text-red-400">{{ errorMessage }}</p>
        </div>

        <!-- Mobile actions -->
        <div class="lg:hidden flex flex-col gap-2.5">
          <p v-if="missingFields.length" class="text-[13px] text-sm-muted text-center">
            Still needed: {{ missingFields.join(', ') }}
          </p>
          <div class="flex gap-2.5">
            <button
              type="button"
              class="h-[52px] px-5 rounded-[14px] border border-sm-line dark:border-white/15 text-[15px] font-bold"
              @click="resetForm"
            >Reset</button>
            <button
              type="submit"
              :disabled="isSubmitting || !isFormValid"
              class="flex-1 h-[52px] rounded-[14px] bg-sm-ink dark:bg-white text-white dark:text-sm-ink text-[15px] font-extrabold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span v-if="isSubmitting" class="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true"></span>
              {{ isSubmitting ? 'Submitting…' : 'Submit for approval' }}
            </button>
          </div>
        </div>
      </form>

      <!-- Live preview -->
      <aside aria-label="Contract preview" class="flex-[1_1_380px] min-w-0 flex flex-col gap-3.5 lg:sticky lg:top-32">
        <p class="sm-eyebrow">What the partner receives</p>
        <div class="rounded-[20px] border border-sm-line dark:border-white/10 bg-sm-surface dark:bg-white/5 p-7 flex flex-col gap-[18px]">
          <img src="/logo-theanvaya.svg" alt="The Anvaya Beach Resort Bali" width="1558" height="410" class="h-[26px] w-auto self-start aspect-[1558/410] dark:invert dark:brightness-200" />
          <div>
            <p class="text-[22px] font-extrabold tracking-tight">{{ form.company || '[Company]' }}</p>
            <p class="text-sm text-sm-muted">{{ marketLabel }} market</p>
          </div>
          <div class="border-t border-sm-line dark:border-white/10 pt-4">
            <p class="text-[13px] text-sm-muted">Prepared for</p>
            <p class="text-base font-bold">
              {{ form.title }} {{ form.fullName || '[Full name]' }}
            </p>
            <p class="text-sm text-sm-ink-soft dark:text-gray-300">
              {{ form.designation || '[Designation]' }}, {{ form.company || '[Company]' }}
            </p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl border border-sm-line dark:border-white/10 bg-white dark:bg-transparent p-3">
              <p class="text-xs text-sm-muted">Allotment</p>
              <p class="mt-1 text-sm font-bold">{{ form.allotment.includes('add') ? 'Requested' : 'Not requested' }}</p>
            </div>
            <div class="rounded-xl border border-sm-line dark:border-white/10 bg-white dark:bg-transparent p-3">
              <p class="text-xs text-sm-muted">Notifications</p>
              <p class="mt-1 text-sm font-bold">{{ form.notifyMe.includes('yes') ? 'On' : 'Off' }}</p>
            </div>
          </div>
          <p class="text-[13px] leading-relaxed text-sm-muted">Rates, allotment and contract wording are finalized by Revenue when approved.</p>
        </div>

        <ol class="mt-1 flex flex-col gap-2.5">
          <li class="flex items-center gap-2.5 text-sm font-bold">
            <span class="w-[22px] h-[22px] rounded-full bg-sm-ink dark:bg-white text-white dark:text-sm-ink flex items-center justify-center text-xs">1</span>
            You submit the request
          </li>
          <li class="flex items-center gap-2.5 text-sm text-sm-ink-soft dark:text-gray-300">
            <span class="w-[22px] h-[22px] rounded-full border border-[#8E8E93] flex items-center justify-center text-xs">2</span>
            Revenue approves and finalizes the contract
          </li>
          <li class="flex items-center gap-2.5 text-sm text-sm-ink-soft dark:text-gray-300">
            <span class="w-[22px] h-[22px] rounded-full border border-[#8E8E93] flex items-center justify-center text-xs shrink-0">3</span>
            <span v-if="form.notifyMe.includes('yes')">You're emailed at <strong class="text-sm-ink dark:text-white">{{ notifyEmail || 'your login email' }}</strong> when it's ready</span>
            <span v-else>Notifications are off — check with Revenue for status</span>
          </li>
        </ol>
      </aside>
    </main>

    <!-- Success Modal -->
    <div v-if="isApprovalModalOpen" class="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-sm-ink/40 backdrop-blur-md" @click="closeModal"></div>

      <div role="dialog" aria-modal="true" aria-labelledby="co-success-title" class="relative bg-white dark:bg-sm-card-dark w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden animate-fade-in-up">
        <div class="p-8 text-center">
          <div class="w-[72px] h-[72px] rounded-full bg-sm-surface dark:bg-white/10 flex items-center justify-center mx-auto mb-5">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <h2 id="co-success-title" class="text-2xl font-extrabold mb-2">Sent for approval</h2>
          <p class="text-sm text-sm-muted mb-7">Revenue will review your contract request. We'll email you when it's ready.</p>
          <button
            class="w-full h-[52px] rounded-[14px] bg-sm-ink dark:bg-white text-white dark:text-sm-ink font-extrabold"
            @click="closeModal"
          >Done</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { addDoc, collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { postContract } from '@/utils/api'
import { useSession } from '@/composables/useSession'
import { useSessionStore } from '@/stores/session'
import { useRequestPrefillStore } from '@/stores/requestPrefill'
import { db, auth, COLLECTIONS } from '@/lib/firebase'
import { upsertPartner } from '@/lib/partners'
import type { ContractForm } from '@/types/contract'
import type { PartnerRecord } from '@/types/partner'
import { useHead } from '@vueuse/head'
import CompanyAutocomplete from '@/components/CompanyAutocomplete.vue'

useHead({
  title: 'Submit Contract',
  meta: [
    {
      name: 'description',
      content: 'Submit new contract requests with client details, contact information, and allotment options for The Anvaya Beach Resort Bali.'
    }
  ]
})

const { ensureSession } = useSession()
const sessionStore = useSessionStore()
const notifyEmail = computed(() => sessionStore.currentUser?.email ?? '')

const marketOptions = [
  { value: 'WW', label: 'Worldwide' },
  { value: 'Europe', label: 'Europe' },
  { value: 'Domestic', label: 'Domestic' }
]

const titleOptions = [
  { value: 'Mr.', label: 'Mr.' },
  { value: 'Ms.', label: 'Ms.' },
  { value: 'Bapak', label: 'Bapak' },
  { value: 'Ibu', label: 'Ibu' }
]

const form = ref<ContractForm>({
  market: 'WW',
  company: '',
  title: 'Mr.',
  fullName: '',
  designation: '',
  addressLine1: '',
  addressLine2: '',
  email: '',
  phone: '',
  allotment: [],
  notifyMe: ['yes'],
  emailToNotify: ''
})

const isSubmitting = ref(false)
const errorMessage = ref('')
const isApprovalModalOpen = ref(false)

// Resubmitting a past request (from My Requests) prefills the partner fields but
// keeps notify-email locked to the current session, same as a fresh form.
onMounted(() => {
  const prefill = useRequestPrefillStore().consumeContract()
  if (!prefill) return
  const { notifyMe: _notifyMe, emailToNotify: _emailToNotify, ...rest } = prefill
  Object.assign(form.value, rest)
})

// Picking a known company from the autocomplete prefills its last-known contact
// details — market is left alone since that varies per contract, not per company.
const onCompanySelect = (p: PartnerRecord) => {
  form.value.title = p.title || form.value.title
  form.value.fullName = p.fullName
  form.value.designation = p.designation
  form.value.email = p.email
  form.value.phone = p.phone
  form.value.addressLine1 = p.addressLine1
  form.value.addressLine2 = p.addressLine2
}

// Simple validation
const isFormValid = computed(() => {
  return form.value.company && form.value.fullName && form.value.email
})

const marketLabel = computed(() => marketOptions.find(o => o.value === form.value.market)?.label || form.value.market)

const missingFields = computed(() => {
  const f = form.value
  const missing: string[] = []
  if (!f.company) missing.push('Company')
  if (!f.fullName) missing.push('Full name')
  if (!f.email) missing.push('Email')
  return missing
})

const toggleAllotment = () => {
  form.value.allotment = form.value.allotment.includes('add') ? [] : ['add']
}

const toggleNotify = () => {
  form.value.notifyMe = form.value.notifyMe.includes('yes') ? [] : ['yes']
}

const handleSubmit = async () => {
  if (!isFormValid.value) return

  isSubmitting.value = true
  errorMessage.value = ''

  // Record the request in Firestore first so it shows up in "My Requests" even if
  // the n8n call below fails midway — the doc's status is updated to 'failed' in
  // that case rather than left to look identical to a request still in flight.
  let requestId = ''

  try {
    const sessionId = ensureSession()

    const requestDoc = await addDoc(collection(db, COLLECTIONS.CONTRACTS), {
      ...form.value,
      emailToNotify: notifyEmail.value,
      status: 'pending',
      submittedByUid: auth.currentUser?.uid || '',
      submittedByEmail: notifyEmail.value,
      submittedByName: sessionStore.currentUser?.name ?? '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
    requestId = requestDoc.id

    await postContract({
      ...form.value,
      emailToNotify: notifyEmail.value,
      submittedByName: sessionStore.currentUser?.name ?? '',
      submittedByEmail: notifyEmail.value,
      sessionId,
      requestId
    })
    isApprovalModalOpen.value = true
    // Fire-and-forget: keep the company directory fresh without blocking the UI
    // on it or failing the submission if it errors.
    upsertPartner({
      company: form.value.company,
      title: form.value.title,
      fullName: form.value.fullName,
      designation: form.value.designation,
      email: form.value.email,
      phone: form.value.phone,
      addressLine1: form.value.addressLine1,
      addressLine2: form.value.addressLine2
    }).catch(() => {})
  } catch (e: any) {
    errorMessage.value = e.message || 'Failed to submit'
    if (requestId) {
      await updateDoc(doc(db, COLLECTIONS.CONTRACTS, requestId), {
        status: 'failed',
        errorMessage: errorMessage.value,
        updatedAt: serverTimestamp()
      }).catch(() => {})
    }
  } finally {
    isSubmitting.value = false
  }
}

const closeModal = () => {
  isApprovalModalOpen.value = false
  resetForm()
}

const resetForm = () => {
  form.value = {
    market: 'WW',
    company: '',
    title: 'Mr.',
    fullName: '',
    designation: '',
    addressLine1: '',
    addressLine2: '',
    email: '',
    phone: '',
    allotment: [],
    notifyMe: ['yes'],
    emailToNotify: ''
  }
}
</script>

<style scoped>
.to-field {
  height: 44px;
  border: 0;
  border-bottom: 1px solid #D1D1D6;
  background: transparent;
  font-size: 16px;
  font-weight: 600;
  padding: 0;
  border-radius: 0;
  transition: border-color 0.2s;
}
.to-field::placeholder { color: #A1A1A6; font-weight: 400; }
.to-field:focus { outline: none; box-shadow: none; border-bottom-color: #1C1C1E; }
:global(.dark) .to-field { border-bottom-color: rgb(255 255 255 / 0.2); color: #fff; }
:global(.dark) .to-field:focus { border-bottom-color: #fff; }
</style>
