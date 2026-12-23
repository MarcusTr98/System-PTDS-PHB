import { shallowRef } from 'vue';
const current = shallowRef(null);
const queue = [];
export function confirmAction(message, notice = false, title) {
  return new Promise((resolve) => {
    const request = { message, notice, title, resolve };
    if (current.value) queue.push(request);
    else current.value = request;
  });
}
export function useConfirm() {
  function close(accepted) {
    current.value?.resolve(accepted);
    current.value = queue.shift() ?? null;
  }
  return { current, close };
}
