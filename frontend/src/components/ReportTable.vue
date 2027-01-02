<script setup>
import UiTable from './UiTable.vue';
defineProps({ headers: { type: Array, required: true }, rows: { type: Array, required: true } });
</script>
<template>
  <UiTable class="report-grid">
    <thead>
      <tr>
        <th v-for="header in headers" :key="header" scope="col">{{ header }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, i) in rows" :key="i">
        <td v-for="(value, j) in row" :key="j" :data-title="headers[j]">
          <slot name="cell" :index="i" :column="j" :value="value">{{ value ?? '—' }}</slot>
        </td>
        <td v-if="$slots.action" :data-title="headers.at(-1)"><slot name="action" :row="row" /></td>
      </tr>
    </tbody>
  </UiTable>
</template>
<style>
#report-content .report-grid th {
  word-break: normal;
  overflow-wrap: normal;
  min-width: 5em;
}
@media (max-width: 1000px), (orientation: portrait) {
  #report-content .report-scroll {
    max-height: none;
    overflow: visible;
  }
  #report-content .report-grid,
  #report-content .report-grid tbody {
    display: block;
    min-width: 0;
    width: 100%;
  }
  #report-content .report-grid thead {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
    overflow: hidden;
  }
  #report-content .report-grid tr {
    display: block;
    border: 1px solid var(--line);
    border-radius: 12px;
    margin: 10px 0;
    background: white;
    overflow: hidden;
  }
  #report-content .report-grid td {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
    gap: 8px;
    white-space: normal;
    overflow-wrap: anywhere;
    text-align: right;
    padding: 9px 12px;
  }
  #report-content .report-grid td:before {
    content: attr(data-title);
    text-align: left;
    color: #466371;
    font-weight: 500;
  }
  #report-content .report-grid td:first-child {
    background: #e7f4f0;
    color: #115e59;
    font-weight: 700;
  }
  #report-content .report-grid td:last-child {
    border: 0;
  }
}
</style>
