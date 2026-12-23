<script setup>
import UiTable from './UiTable.vue';
defineProps({ headers: { type: Array, required: true }, rows: { type: Array, required: true } });
</script>
<template>
  <UiTable>
    <thead>
      <tr>
        <th v-for="header in headers" :key="header" scope="col">{{ header }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, i) in rows" :key="i">
        <td v-for="(value, j) in row" :key="j">{{ value ?? '—' }}</td>
        <td v-if="$slots.action"><slot name="action" :row="row" /></td>
      </tr>
    </tbody>
  </UiTable>
</template>
