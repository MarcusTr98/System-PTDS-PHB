<script setup>
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import { CalendarDays, PhoneCall } from 'lucide-vue-next';
import LocalClock from './LocalClock.vue';
import UiSearchInput from './UiSearchInput.vue';
import { display } from '../composables/useDisplay.js';
import { portalSearch, goToSection } from '../services/portal.js';
</script>
<template>
  <div class="portal-tools">
    <div><CalendarDays :size="18" aria-hidden="true" /><LocalClock /></div>
    <a
      v-if="display.dutyPhone"
      id="duty-call"
      :aria-label="'Trực ban phường ' + display.dutyPhone"
      :href="'tel:' + display.dutyPhone"
      ><PhoneCall :size="18" aria-hidden="true" /><span>Trực ban phường:</span>
      <strong class="data-value">{{ display.dutyPhone }}</strong></a
    >
    <Teleport v-if="display.page === 'public'" defer to="#news-search" :disabled="!mobile"
      ><form class="news-search-form" role="search" @submit.prevent="goToSection('news-index')">
        <UiSearchInput
          v-model="portalSearch"
          maxlength="120"
          aria-label="Tìm tin bài trên cổng thông tin"
          placeholder="Tìm tin bài…"
        /></form
    ></Teleport>
  </div>
</template>
