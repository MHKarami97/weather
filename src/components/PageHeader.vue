<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  updatedAt: { type: [Number, String], default: null },
})
</script>

<template>
  <header class="page-head">
    <div class="page-head__text">
      <h1 class="page-head__title">{{ title }}</h1>
      <p v-if="subtitle" class="page-head__subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="page-head__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin: 16px 0 18px;
}
.page-head__title {
  margin: 0;
  font-size: clamp(1.25rem, 2.4vw, 1.6rem);
  font-weight: 800;
  letter-spacing: -0.01em;
}
.page-head__subtitle {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 0.84rem;
  line-height: 1.8;
  max-width: 72ch;
}
.page-head__actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
</style>
