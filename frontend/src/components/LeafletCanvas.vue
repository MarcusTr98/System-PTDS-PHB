<script setup>
import { ref, watch, onMounted, onUnmounted, shallowRef } from 'vue';
import { display } from '../composables/useDisplay.js';
import { getData } from '../services/api.js';
import { facility, openPhoneBook } from '../services/phoneBook.js';
import { contactPopup } from '../maps/contacts.js';
import { Phone } from 'lucide-vue-next';
const phoneControl = shallowRef(null);
import { map, mountMap, healthIcon, mapSymbol } from '../maps/leaflet.js';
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
      const book = L.control({ position: 'topleft' });
      book.onAdd = () => {
        const root = L.DomUtil.create('div');
        L.DomEvent.disableClickPropagation(root);
        L.DomEvent.disableScrollPropagation(root);
        phoneControl.value = root;
        return root;
      };
      book.addTo(map);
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
              const entry = facility(row);
              const point = entry.point;
              if (!point) continue;
              const approximate = row.approximate || row.details?.approximate;
              const title = [
                row.name,
                approximate && 'Vị trí gần đúng',
                row.details?.address || row.address,
              ]
                .filter(Boolean)
                .join(' · ');
              const icon = row.category === 'Y tế' ? healthIcon() : mapSymbol('facility', '#00766e');
              contactPopup(L.marker(point, { title, alt: title, icon }), {
                title: entry.paused ? title + ' · Tạm ngừng' : title,
                row: entry,
              }).addTo(medical);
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
        phoneControl.value = null;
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
  <p v-if="medicalError" role="alert">Chưa tải được các ghim cơ sở.</p>
  <Teleport v-if="phoneControl" :to="phoneControl"
    ><button
      class="map-contacts"
      aria-label="Danh bạ"
      title="Danh bạ"
      type="button"
      data-tone="navigate"
      @click="openPhoneBook()"
    >
      <Phone :size="18" aria-hidden="true" /></button
  ></Teleport>
  <Teleport v-if="overlay" :to="overlay"><MapLegend class="legend-overlay" /></Teleport>
</template>
