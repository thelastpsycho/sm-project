<template>
  <div class="min-h-screen bg-white dark:bg-sm-bg-dark">
    <div class="max-w-[640px] mx-auto px-6 lg:px-0 pt-10 lg:pt-9 pb-32">
      <!-- Header -->
      <div>
        <span class="sm-eyebrow">Account</span>
        <h1 class="sm-display text-display mt-2">Profile</h1>
      </div>

      <!-- Identity -->
      <SmCard class="mt-6" padding="lg">
        <template #header>
          <h2 class="text-smd font-bold text-sm-ink dark:text-white">Your details</h2>
        </template>
        <dl class="space-y-4">
          <div>
            <dt class="sm-eyebrow mb-1">Name</dt>
            <dd class="text-sm text-sm-ink dark:text-white">{{ user?.name || '—' }}</dd>
          </div>
          <div>
            <dt class="sm-eyebrow mb-1">Position</dt>
            <dd class="text-sm text-sm-ink dark:text-white">{{ user?.position || '—' }}</dd>
          </div>
          <div>
            <dt class="sm-eyebrow mb-1">Email</dt>
            <dd class="text-sm text-sm-ink dark:text-white">{{ user?.email || '—' }}</dd>
          </div>
          <div>
            <dt class="sm-eyebrow mb-1">Phone</dt>
            <dd class="text-sm text-sm-ink dark:text-white">{{ user?.phone || '—' }}</dd>
          </div>
        </dl>
      </SmCard>

      <!-- Change password -->
      <SmCard class="mt-6" padding="lg">
        <template #header>
          <h2 class="text-smd font-bold text-sm-ink dark:text-white">Change password</h2>
        </template>
        <form class="space-y-5" @submit.prevent="onChangePassword">
          <SmInput
            v-model="currentPassword"
            type="password"
            label="Current password"
            name="currentPassword"
            size="md"
            :disabled="changing"
            required
          />
          <SmInput
            v-model="newPassword"
            type="password"
            label="New password"
            name="newPassword"
            size="md"
            :disabled="changing"
            required
          />
          <SmInput
            v-model="confirmPassword"
            type="password"
            label="Confirm new password"
            name="confirmPassword"
            size="md"
            :disabled="changing"
            required
          />

          <p v-if="changeError" class="text-sm-bad text-xsm font-semibold">{{ changeError }}</p>
          <p v-if="changeSuccess" class="text-sm-won text-xsm font-semibold">Password updated.</p>

          <SmButton type="submit" size="md" :loading="changing">Update password</SmButton>
        </form>
      </SmCard>

      <!-- Reset via email -->
      <SmCard class="mt-6" padding="lg">
        <template #header>
          <h2 class="text-smd font-bold text-sm-ink dark:text-white">Forgot your current password?</h2>
        </template>
        <p class="text-sm text-sm-muted">
          Send a password reset link to <span class="font-semibold text-sm-ink dark:text-white">{{ user?.email }}</span>.
        </p>
        <p v-if="resetError" class="mt-3 text-sm-bad text-xsm font-semibold">{{ resetError }}</p>
        <p v-if="resetSent" class="mt-3 text-sm-won text-xsm font-semibold">
          Reset link sent — check your email.
        </p>
        <SmButton class="mt-4" type="button" size="md" variant="secondary" :loading="resetting" @click="onSendReset">
          Send reset email
        </SmButton>
      </SmCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useHead } from '@vueuse/head'
import { useSessionStore } from '@/stores/session'
import SmCard from '@/components/ui/SmCard.vue'
import SmInput from '@/components/ui/SmInput.vue'
import SmButton from '@/components/ui/SmButton.vue'

useHead({
  title: 'Profile',
  meta: [
    {
      name: 'description',
      content: 'Manage your account and password for The Anvaya sales management app.'
    }
  ]
})

const sessionStore = useSessionStore()
const user = computed(() => sessionStore.currentUser)

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const changing = ref(false)
const changeError = ref('')
const changeSuccess = ref(false)

const friendlyAuthError = (err: any, fallback: string): string => {
  const code = err?.code ?? ''
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
    return 'Current password is incorrect.'
  }
  if (code === 'auth/weak-password') return 'New password should be at least 6 characters.'
  if (code === 'auth/too-many-requests') return 'Too many attempts. Please try again later.'
  return fallback
}

const onChangePassword = async () => {
  changeError.value = ''
  changeSuccess.value = false
  if (newPassword.value.length < 6) {
    changeError.value = 'New password should be at least 6 characters.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    changeError.value = 'New password and confirmation do not match.'
    return
  }
  changing.value = true
  try {
    await sessionStore.changePassword(currentPassword.value, newPassword.value)
    changeSuccess.value = true
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
  } catch (err) {
    changeError.value = friendlyAuthError(err, 'Could not update password. Please try again.')
  } finally {
    changing.value = false
  }
}

const resetting = ref(false)
const resetSent = ref(false)
const resetError = ref('')

const onSendReset = async () => {
  resetError.value = ''
  resetSent.value = false
  if (!user.value?.email) return
  resetting.value = true
  try {
    await sessionStore.sendPasswordReset(user.value.email)
    resetSent.value = true
  } catch {
    resetError.value = 'Could not send reset email. Please try again.'
  } finally {
    resetting.value = false
  }
}
</script>
