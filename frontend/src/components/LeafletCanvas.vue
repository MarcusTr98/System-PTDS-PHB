<script setup>
import { ref, watch, onMounted, onUnmounted, shallowRef } from 'vue';
import { map, mountMap } from '../maps/leaflet.js';
import MapLegend from './MapLegend.vue';
const props = defineProps({ active: Boolean });
const host = ref(null),
  overlay = shallowRef(null);
let stop;
onUnmounted(() => stop?.());
onMounted(() => {
  stop = watch(
    () => props.active,
    (_, old, cleanup) => {
      if (!props.active || !host.value) return;
      const dispose = mountMap(host.value);
      const legend = L.control({ position: 'bottomleft' });
      legend.onAdd = () => {
        const box = L.DomUtil.create('div');
        L.DomEvent.disableClickPropagation(box);
        L.DomEvent.disableScrollPropagation(box);
        overlay.value = box;
        return box;
      };
      legend.addTo(map);
      let frame;
      const observer =
        window.ResizeObserver &&
        new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => map?.invalidateSize({ pan: false }));
        });
      observer?.observe(host.value);
      cleanup(() => {
        observer?.disconnect();
        cancelAnimationFrame(frame);
        overlay.value = null;
        dispose();
      });
    },
    { immediate: true, flush: 'post' }
  );
});
</script>
<template>
  <div id="map" ref="host" aria-label="Bản đồ địa bàn"></div>
  <Teleport v-if="overlay" :to="overlay"><MapLegend class="legend-overlay" /></Teleport>
</template>
