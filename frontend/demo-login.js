// Shared with the standalone demo gate, which loads before the Vue bundle.
export function addReveal(input, row) {
  if (!row) {
    row = document.createElement('span');
    input.replaceWith(row);
    row.append(input);
  }
  row.classList.add('credential-row');
  input.spellcheck = false;
  input.autocapitalize = 'none';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'reveal-secret';
  button.innerHTML =
    '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/></svg>';
  function show(visible) {
    input.type = visible ? 'text' : 'password';
    if (input.inputMode === 'numeric') input.dispatchEvent(new Event('pin-visibility'));
    button.setAttribute('aria-pressed', String(visible));
    const pin = input.inputMode === 'numeric' || input.closest('label')?.textContent.includes('PIN');
    button.setAttribute('aria-label', (visible ? 'Ẩn ' : 'Hiện ') + (pin ? 'mã PIN' : 'mật khẩu'));
  }
  button.onclick = () => show(input.type === 'password');
  button.addEventListener('mask', () => show(false));
  row.append(button);
  show(false);
}

function maskAll(root = document) {
  root
    .querySelectorAll('.credential-row button')
    .forEach((button) => button.dispatchEvent(new Event('mask')));
}
for (const event of ['blur', 'pagehide', 'hashchange']) window.addEventListener(event, () => maskAll());
for (const event of ['submit', 'reset', 'close', 'toggle'])
  document.addEventListener(event, (e) => maskAll(e.target), true);

if (document.querySelector('form[action="/demo"]')) {
  const dialog = document.querySelector('dialog');
  addDialogClose(dialog);
  const reason = document.getElementById('reason');
  const password = document.querySelector('input[name=password]');
  dialog.onclose = () => {
    password.focus();
    password.select();
  };
  if (reason.textContent) dialog.showModal();
  password.addEventListener('invalid', (event) => {
    event.preventDefault();
    reason.textContent = 'Vui lòng nhập mật khẩu bản demo.';
    dialog.showModal();
  });
  password.pattern = '\\S+';
  addReveal(password);
}

export function addDialogClose(dialog) {
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'dialog-close';
  close.setAttribute('aria-label', 'Đóng hộp thoại');
  close.textContent = '×';
  close.onclick = () => dialog.close('no');
  dialog.append(close);
}
