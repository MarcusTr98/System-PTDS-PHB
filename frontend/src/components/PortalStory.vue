<script setup>
import { ArrowUpRight } from 'lucide-vue-next';
defineProps({ item: { type: Object, required: true }, lead: Boolean });
const emit = defineEmits(['read']);
</script>
<template>
  <article class="story" :class="{ lead }">
    <component
      :is="item.url ? 'a' : 'button'"
      :type="item.url ? undefined : 'button'"
      :href="item.url"
      :target="item.url ? '_blank' : undefined"
      :rel="item.url ? 'noopener' : undefined"
      @click="!item.url && emit('read', item)"
    >
      <img
        :key="item.image"
        :src="item.image"
        alt=""
        :loading="lead ? 'eager' : 'lazy'"
        :fetchpriority="lead ? 'high' : 'auto'"
        @error="$event.target.hidden = true"
      />
      <span class="story-copy">
        <small
          ><b>{{ item.tag }}</b> · {{ item.date }}</small
        >
        <strong>{{ item.title }} <ArrowUpRight v-if="item.url" :size="16" aria-hidden="true" /></strong>
        <span v-if="lead" class="excerpt">{{ item.summary }}</span>
      </span>
    </component>
  </article>
</template>
