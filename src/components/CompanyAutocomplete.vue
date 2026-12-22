<template>
  <div class="relative w-full">
    <input
      v-model="query"
      type="text"
      :placeholder="placeholder"
      autocomplete="off"
      class="to-field w-full"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="selectHighlighted"
      @keydown.esc="open = false"
    />
    <ul
      v-if="open && results.length"
      role="listbox"
      class="absolute z-20 mt-1 w-full max-h-64 overflow-auto rounded-xl border border-sm-line dark:border-white/15 bg-white dark:bg-sm-card-dark shadow-lg py-1"
    >
      <li
        v-for="(p, i) in results"
        :key="p.id"
        role="option"
        class="px-3 py-2 cursor-pointer"
        :class="i === highlighted ? 'bg-sm-surface dark:bg-white/10' : ''"
        @mousedown.prevent="choose(p)"
        @mouseenter="highlighted = i"
      >
        <p class="text-sm font-bold text-sm-ink dark:text-white truncate">{{ p.company }}</p>
        <p class="text-xs text-sm-muted truncate">
          {{ p.fullName || '—' }}<span v-if="p.email"> · {{ p.email }}</span>
        </p>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { searchPartners } from '@/lib/partners'
import type { PartnerRecord } from '@/types/partner'

const props = withDefaults(defineProps<{ modelValue: string; placeholder?: string }>(), {
  placeholder: ''
})
const emit = defineEmits<{ 'update:modelValue': [string]; select: [PartnerRecord] }>()

const query = ref(props.modelValue)
const results = ref<PartnerRecord[]>([])
const open = ref(false)
const highlighted = ref(0)
let debounceTimer: ReturnType<typeof setTimeout> | undefined

// Keep in sync if the parent resets the form (e.g. Reset button, resubmit prefill).
watch(
  () => props.modelValue,
  v => {
    if (v !== query.value) query.value = v
  }
)

const onInput = () => {
  emit('update:modelValue', query.value)
  clearTimeout(debounceTimer)
  const term = query.value.trim()
  if (term.length < 2) {
    results.value = []
    open.value = false
    return
  }
  debounceTimer = setTimeout(async () => {
    try {
      results.value = await searchPartners(term)
    } catch {
      results.value = []
    }
    open.value = results.value.length > 0
    highlighted.value = 0
  }, 200)
}

const onFocus = () => {
  if (results.value.length) open.value = true
}

// @mousedown.prevent on the option keeps focus on the input so this blur never
// races the click — this is just a safety net for clicking fully outside.
const onBlur = () => {
  setTimeout(() => {
    open.value = false
  }, 100)
}

const move = (delta: number) => {
  if (!open.value || !results.value.length) return
  highlighted.value = (highlighted.value + delta + results.value.length) % results.value.length
}

const selectHighlighted = () => {
  const picked = results.value[highlighted.value]
  if (open.value && picked) choose(picked)
}

const choose = (p: PartnerRecord) => {
  query.value = p.company
  emit('update:modelValue', p.company)
  emit('select', p)
  open.value = false
}
</script>

<style scoped>
/* Mirrors the .to-field style in TacticalOffer.vue / Contract.vue — scoped styles
   don't cross component boundaries, so this small block is duplicated here. */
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
