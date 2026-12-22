<template>
  <div class="min-h-screen bg-white dark:bg-sm-bg-dark">
    <div class="max-w-[1000px] mx-auto lg:mx-0 px-6 lg:px-12 pt-11 lg:pt-9 pb-32">
      <!-- Header -->
      <div class="flex items-end justify-between gap-4">
        <div>
          <span class="sm-eyebrow">{{ canViewAll ? "All reps' tactical offers & contracts" : 'Tactical offers & contracts' }}</span>
          <h1 class="sm-display text-display mt-2">{{ filteredRequests.length }} request{{ filteredRequests.length === 1 ? '' : 's' }}</h1>
        </div>
        <div class="hidden sm:flex gap-2.5 shrink-0">
          <router-link
            to="/tactical-offer"
            class="inline-flex items-center gap-1.5 rounded-xl border border-sm-line dark:border-white/15 px-4 py-2.5 text-sm font-bold text-sm-ink dark:text-white hover:bg-sm-surface dark:hover:bg-white/5 transition-colors"
          >
            <PlusIcon class="w-4 h-4" /> Tactical Offer
          </router-link>
          <router-link
            to="/contract"
            class="inline-flex items-center gap-1.5 rounded-xl bg-sm-ink px-4 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-sm-ink hover:bg-black dark:hover:bg-gray-100 transition-colors"
          >
            <PlusIcon class="w-4 h-4" /> Contract
          </router-link>
        </div>
      </div>

      <!-- Search -->
      <div
        v-if="requests.length > 0"
        class="relative mt-5 flex items-center gap-2 border-b border-sm-line dark:border-white/15 pb-2 focus-within:border-sm-ink dark:focus-within:border-white transition-colors"
      >
        <MagnifyingGlassIcon class="w-4 h-4 text-sm-muted shrink-0" />
        <input
          v-model="search"
          type="search"
          placeholder="Search company, name, email, market…"
          class="w-full bg-transparent border-0 p-0 text-sm text-sm-ink dark:text-white placeholder:text-sm-faint focus:outline-none focus:ring-0"
        />
      </div>

      <!-- Content -->
      <div class="mt-6">
        <div v-if="loading" class="flex justify-center py-16">
          <div class="animate-spin rounded-full h-7 w-7 border-b-2 border-sm-ink dark:border-white"></div>
        </div>

        <div v-else-if="error" class="py-8 text-center text-sm text-sm-bad">{{ error }}</div>

        <div v-else-if="requests.length === 0" class="flex flex-col items-center justify-center py-16 text-center">
          <p class="text-sm-muted mb-4">No tactical offers or contracts yet.</p>
          <div class="flex gap-2.5">
            <router-link to="/tactical-offer" class="rounded-xl border border-sm-line dark:border-white/15 px-5 py-2.5 text-sm font-bold text-sm-ink dark:text-white">
              New tactical offer
            </router-link>
            <router-link to="/contract" class="rounded-xl bg-sm-ink px-5 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-sm-ink">
              New contract
            </router-link>
          </div>
        </div>

        <div v-else-if="filteredRequests.length === 0" class="flex flex-col items-center justify-center py-16 text-center">
          <p class="text-sm-muted mb-4">No requests match "{{ search }}".</p>
          <button type="button" class="rounded-xl border border-sm-line dark:border-white/15 px-5 py-2.5 text-sm font-bold text-sm-ink dark:text-white" @click="search = ''">
            Clear search
          </button>
        </div>

        <template v-else>
          <!-- Desktop table header -->
          <div class="hidden sm:flex px-1 py-3 border-b border-sm-line dark:border-white/10 sm-eyebrow">
            <span class="flex-[1_1_90px]">Type</span>
            <span class="flex-[2.2]">Company</span>
            <span class="flex-[1.6]">Submitted</span>
            <span class="flex-[1.2]">Status</span>
            <span class="flex-[1.4] text-right">Actions</span>
          </div>

          <div
            v-for="r in filteredRequests"
            :key="r.kind + r.id"
            class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-1 py-4 border-b border-sm-hair dark:border-white/5"
          >
            <span class="flex-[1_1_90px] text-xs font-bold uppercase tracking-wide text-sm-muted">{{ r.kind === 'tactical' ? 'Tactical' : 'Contract' }}</span>
            <div class="flex-[2.2] min-w-0">
              <p class="text-smd font-bold text-sm-ink dark:text-white truncate">{{ r.company || 'Untitled' }}</p>
              <p class="text-xs text-sm-muted mt-0.5 truncate">
                {{ r.marketLabel }} · {{ r.title }} {{ r.fullName || '—' }}
                <span v-if="canViewAll"> · {{ r.submittedByName || r.submittedByEmail }}</span>
              </p>
            </div>
            <span class="flex-[1.6] text-sm text-sm-ink-soft dark:text-gray-300">{{ formatDate(r.createdAt) }}</span>
            <span class="flex-[1.2]">
              <span class="inline-flex items-center gap-1.5 text-xs font-bold" :class="statusStyle(r.status).text">
                <span class="w-1.5 h-1.5 rounded-full" :class="statusStyle(r.status).dot"></span>
                {{ statusStyle(r.status).label }}
              </span>
              <span v-if="r.status === 'rejected' && r.rejectedReason" class="block text-2xs text-sm-muted mt-0.5">{{ r.rejectedReason }}</span>
            </span>
            <div class="flex-[1.4] flex items-center gap-1 sm:justify-end">
              <a
                v-if="r.status === 'ready' && r.linkToPdf"
                :href="r.linkToPdf"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`Download ${r.company || 'request'}`"
                title="Download"
                class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm-primary hover:bg-sm-surface dark:hover:bg-white/10 transition-colors"
              >
                <ArrowDownTrayIcon class="w-4 h-4" />
              </a>
              <button
                type="button"
                :aria-label="`Resubmit ${r.company || 'request'}`"
                title="Resubmit"
                class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm-muted hover:text-sm-ink dark:hover:text-white hover:bg-sm-surface dark:hover:bg-white/10 transition-colors"
                @click="resubmit(r)"
              >
                <ArrowPathIcon class="w-4 h-4" />
              </button>
              <button
                v-if="canDelete(r)"
                type="button"
                :aria-label="`Delete ${r.company || 'request'}`"
                title="Delete"
                class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm-muted hover:text-sm-bad hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                @click="askDelete(r)"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>

    <ConfirmDialog
      :open="confirmDialog.open"
      :title="confirmDialog.title"
      :message="confirmDialog.message"
      :confirm-text="confirmDialog.confirmText"
      :danger="confirmDialog.danger"
      :loading="confirmDialog.loading"
      @confirm="acceptConfirm"
      @cancel="cancelConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { collection, query, where, getDocs, doc, deleteDoc } from 'firebase/firestore'
import { db, auth, COLLECTIONS } from '@/lib/firebase'
import { useRequestPrefillStore } from '@/stores/requestPrefill'
import { useSessionStore } from '@/stores/session'
import { usePermissionsStore } from '@/stores/permissions'
import { isAdmin } from '@/lib/crmUtils'
import type { TacticalOfferRecord } from '@/types/tacticalOffer'
import type { ContractRecord } from '@/types/contract'
import { PlusIcon, ArrowDownTrayIcon, ArrowPathIcon, TrashIcon, MagnifyingGlassIcon } from '@heroicons/vue/24/outline'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useHead } from '@vueuse/head'
import { formatTimestampShort } from '@/lib/dateFormat'

useHead({
  title: 'My Requests',
  meta: [
    {
      name: 'description',
      content: 'Track your submitted Tactical Offer and Contract requests, download the finished document once ready, and resubmit past requests.'
    }
  ]
})

const router = useRouter()
const sessionStore = useSessionStore()
const permissionsStore = usePermissionsStore()
const formatDate = formatTimestampShort

const canViewAll = ref(false)

const TACTICAL_MARKETS: Record<string, string> = {
  WW: 'Worldwide',
  Europe: 'Europe',
  Domestic: 'Domestic',
  Australia: 'Australia',
  India: 'India',
  China: 'China',
  Korea: 'Korea',
  Japan: 'Japan',
  'Middle East': 'Middle East'
}

const STATUS_STYLE = {
  pending: { label: 'Pending approval', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  approved: { label: 'Approved · preparing', text: 'text-blue-600 dark:text-blue-400', dot: 'bg-blue-500' },
  ready: { label: 'Ready', text: 'text-sm-won', dot: 'bg-sm-won' },
  rejected: { label: 'Rejected', text: 'text-sm-bad', dot: 'bg-sm-bad' },
  failed: { label: 'Failed to send', text: 'text-sm-bad', dot: 'bg-sm-bad' }
}

type RequestStatus = keyof typeof STATUS_STYLE

type Row = {
  kind: 'tactical' | 'contract'
  id: string
  company: string
  title: string
  fullName: string
  marketLabel: string
  status: RequestStatus
  linkToPdf?: string
  rejectedReason?: string
  submittedByName?: string
  submittedByEmail?: string
  createdAt: { toDate?: () => Date } | string | number | null | undefined
  record: TacticalOfferRecord | ContractRecord
}

/** Falls back to the 'pending' look for any status value outside the known set. */
const statusStyle = (status: RequestStatus) => STATUS_STYLE[status] ?? STATUS_STYLE.pending

const requests = ref<Row[]>([])
const loading = ref(true)
const error = ref('')
const search = ref('')

const filteredRequests = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return requests.value
  return requests.value.filter(r =>
    [r.company, r.fullName, r.marketLabel, r.title, r.submittedByName, r.submittedByEmail, r.kind]
      .some(field => (field || '').toLowerCase().includes(q))
  )
})

const toMillis = (value: unknown): number => {
  if (value && typeof value === 'object' && typeof (value as any).toMillis === 'function') {
    return (value as any).toMillis()
  }
  return 0
}

const fetchRequests = async () => {
  const email = auth.currentUser?.email
  if (!email) {
    loading.value = false
    return
  }

  try {
    loading.value = true

    await permissionsStore.load()
    canViewAll.value = permissionsStore.has(sessionStore.currentUser, 'requests:view-all')

    // With requests:view-all, drop the owner filter entirely rather than fetching
    // everyone's docs and discarding most of them — firestore.rules grants the
    // broader read via the viewAllRequests claim, so an unfiltered query is allowed.
    const tacticalQuery = canViewAll.value
      ? collection(db, COLLECTIONS.TACTICAL_OFFERS)
      : query(collection(db, COLLECTIONS.TACTICAL_OFFERS), where('submittedByEmail', '==', email))
    const contractQuery = canViewAll.value
      ? collection(db, COLLECTIONS.CONTRACTS)
      : query(collection(db, COLLECTIONS.CONTRACTS), where('submittedByEmail', '==', email))

    const [tacticalSnap, contractSnap] = await Promise.all([getDocs(tacticalQuery), getDocs(contractQuery)])

    const tactical: Row[] = tacticalSnap.docs.map(d => {
      const data = d.data() as TacticalOfferRecord
      return {
        kind: 'tactical',
        id: d.id,
        company: data.company,
        title: data.title,
        fullName: data.fullName,
        marketLabel: TACTICAL_MARKETS[data.market] || data.market,
        status: (data.status || 'pending') as Row['status'],
        linkToPdf: data.linkToPdf,
        rejectedReason: data.rejectedReason,
        submittedByName: data.submittedByName,
        submittedByEmail: data.submittedByEmail,
        createdAt: data.createdAt as Row["createdAt"],
        record: { ...data, id: d.id }
      }
    })

    const contracts: Row[] = contractSnap.docs.map(d => {
      const data = d.data() as ContractRecord
      return {
        kind: 'contract',
        id: d.id,
        company: data.company,
        title: data.title,
        fullName: data.fullName,
        marketLabel: TACTICAL_MARKETS[data.market] || data.market,
        status: (data.status || 'pending') as Row['status'],
        linkToPdf: data.linkToPdf,
        rejectedReason: data.rejectedReason,
        submittedByName: data.submittedByName,
        submittedByEmail: data.submittedByEmail,
        createdAt: data.createdAt as Row["createdAt"],
        record: { ...data, id: d.id }
      }
    })

    requests.value = [...tactical, ...contracts].sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
  } catch (e: any) {
    console.error(e)
    error.value = 'Failed to load your requests'
  } finally {
    loading.value = false
  }
}

const resubmit = (r: Row) => {
  const prefillStore = useRequestPrefillStore()
  // Strip the status/ownership envelope — only the original form fields carry over.
  const {
    id: _id, status: _status, submittedByUid: _uid, submittedByEmail: _email, submittedByName: _name,
    linkToPdf: _link, rejectedReason: _reason, errorMessage: _err, createdAt: _created, updatedAt: _updated,
    ...formFields
  } = r.record as any

  if (r.kind === 'tactical') {
    prefillStore.setTacticalOffer(formFields)
    router.push('/tactical-offer')
  } else {
    prefillStore.setContract(formFields)
    router.push('/contract')
  }
}

// Own record, or admin (mirrors the firestore.rules delete condition) — a rep with
// requests:view-all can see everyone's requests but not delete them.
const canDelete = (r: Row) => isAdmin(sessionStore.currentUser) || r.submittedByEmail === auth.currentUser?.email

const collectionFor = (kind: Row['kind']) => (kind === 'tactical' ? COLLECTIONS.TACTICAL_OFFERS : COLLECTIONS.CONTRACTS)

// ---- Confirmation dialog (same pattern as CRM.vue's delete-lead confirm) ----
const confirmDialog = reactive({
  open: false,
  title: '',
  message: '',
  confirmText: 'Confirm',
  danger: false,
  loading: false,
  action: null as null | (() => Promise<void>)
})

function cancelConfirm() {
  if (confirmDialog.loading) return
  confirmDialog.open = false
  confirmDialog.action = null
}

async function acceptConfirm() {
  if (!confirmDialog.action) return
  confirmDialog.loading = true
  try {
    await confirmDialog.action()
    confirmDialog.open = false
    confirmDialog.action = null
  } finally {
    confirmDialog.loading = false
  }
}

const askDelete = (r: Row) => {
  confirmDialog.title = `Delete this ${r.kind === 'tactical' ? 'tactical offer' : 'contract'}?`
  confirmDialog.message = `"${r.company || 'Untitled'}" will be removed from My Requests. This only removes your tracking record — it doesn't cancel an in-flight approval or undo a document already generated.`
  confirmDialog.confirmText = 'Delete'
  confirmDialog.danger = true
  confirmDialog.action = async () => {
    await deleteDoc(doc(db, collectionFor(r.kind), r.id))
    requests.value = requests.value.filter(x => !(x.kind === r.kind && x.id === r.id))
  }
  confirmDialog.open = true
}

onMounted(() => {
  fetchRequests()
})
</script>
