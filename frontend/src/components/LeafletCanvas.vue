<script setup>
import { ref, watch, onMounted, onUnmounted, shallowRef } from 'vue';
import { display } from '../composables/useDisplay.js';
import { getData } from '../services/api.js';
import { pointOf } from '../services/coordination.js';
import { map, mountMap, healthIcon } from '../maps/leaflet.js';
import MapLegend from './MapLegend.vue';
const props = defineProps({ active: Boolean });
const host = ref(null),
  overlay = shallowRef(null);
const medicalError = ref(false);
let stop;
onUnmounted(() => stop?.());
onMounted(() => {
  stop = watch(
    () => props.active,
    (_, old, cleanup) => {
      if (!props.active || !host.value) return;
      const dispose = mountMap(host.value);
      const medical = L.layerGroup().addTo(map);
      const stopMedical = watch(
        () => display.group,
        async (group, _, invalidate) => {
          medicalError.value = false;
          medical.clearLayers();
          let active = true;
          invalidate(() => {
            active = false;
          });
          if (!group) return;
          try {
            const { rows } = await getData(
              group === 'public' ? '/api/public-partners' : '/api/partners'
            );
            if (!active) return;
            for (const row of rows) {
              if (row.category !== 'Y tế') continue;
              const point = row.point || pointOf(row.details);
              if (!point) continue;
              const approximate = row.approximate || row.details?.approximate;
              const title = [
                row.name,
                approximate && 'Vị trí gần đúng',
                row.details?.address || row.address,
              ]
                .filter(Boolean)
                .join(' · ');
              const label = document.createElement('strong');
              label.textContent = title;
              L.marker(point, { title, alt: title, icon: healthIcon() })
                .bindPopup(label)
                .addTo(medical);
            }
          } catch {
            if (active) medicalError.value = true;
          }
        },
        { immediate: true }
      );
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
        stopMedical();
        medicalError.value = false;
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
  <p v-if="medicalError" role="alert">Chưa tải được các ghim y tế.</p>
  <Teleport v-if="overlay" :to="overlay"><MapLegend class="legend-overlay" /></Teleport>
</template>
