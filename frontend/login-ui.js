document.getElementById('login-ui').addEventListener('submit', event => {
  event.preventDefault();
  document.getElementById('login-ui-status').textContent =
    'Giao diện chưa kết nối hệ thống đăng nhập.';
});
