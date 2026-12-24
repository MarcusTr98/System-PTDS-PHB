const dialog = document.querySelector('dialog');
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
