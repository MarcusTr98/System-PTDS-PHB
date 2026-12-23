<script setup>
defineProps({ label: { type: String, required: true } });
function navigate(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const links = Array.from(event.currentTarget.querySelectorAll('a[href]')).filter(
    (link) => link.getClientRects().length
  );
  const index = links.indexOf(event.target);
  if (index < 0) return;
  const next = { Home: 0, End: links.length - 1, ArrowRight: index + 1, ArrowLeft: index - 1 }[
    event.key
  ];
  if (typeof next !== 'number') return;
  event.preventDefault();
  links[(next + links.length) % links.length].focus();
}
</script>
<template>
  <div role="navigation" @keydown="navigate" :aria-label="label"><slot /></div>
</template>
