import { addReveal, addDialogClose } from './form-controls.js';
import { ask } from './ui.js';
import { postRescue } from './api.js';
function element(tag, text, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function button(label, fn) {
  const b = element('button', label);
  b.type = 'button';
  b.className = 'secondary';
  b.dataset.tone = 'neutral';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      await ask(e.message, true);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
export async function changePin(person, initial = false) {
  if (person) {
    if (
      !(await ask([
        'Cấp mã kích hoạt mới cho ',
        person.name,
        '? PIN cũ và các phiên đăng nhập sẽ hết hiệu lực.',
      ]))
    )
      return;
    try {
      const { activationCode } = await postRescue('/api/admin/pin', { id: person.user_id });
      await ask(
        [
          'Mã kích hoạt của ',
          person.name,
          ' là ',
          activationCode,
          '. Chỉ hiển thị lần này. Giao riêng cho cán bộ, dùng một lần trong 15 phút. Sau khi đăng nhập, đổi PIN trong 5 phút.',
        ],
        true
      );
    } catch (err) {
      await ask(err.message, true);
    }
    return;
  }
  const dialog = element('dialog'),
    form = element('form'),
    msg = element('p');
  dialog.className = 'pin-dialog';
  form.className = 'stack-form';
  form.append(element('h2', initial ? 'Đổi PIN trước khi tiếp tục' : 'Đổi PIN cá nhân'));
  for (const [name, title] of [
    ['current', initial ? 'Nhập lại mã kích hoạt' : 'PIN hiện tại'],
    ['pin', 'PIN mới · 6 số'],
    ['repeat', 'Nhập lại PIN mới'],
  ]) {
    const label = element('label', title),
      input = element('input');
    Object.assign(input, {
      name,
      type: 'password',
      inputMode: 'numeric',
      pattern: '[0-9]{6}',
      maxLength: 6,
      required: true,
      autocomplete: name === 'current' ? 'current-password' : 'new-password',
    });
    label.append(input);
    addReveal(input);
    form.append(label);
  }

  if (initial)
    form.append(
      element('small', 'Hoàn tất trong 5 phút. Nếu hủy, hãy liên hệ quản trị viên để cấp lại mã.')
    );
  const save = element('button', 'Lưu PIN');
  save.dataset.action = 'save';
  form.append(
    element('small', 'Thay PIN sẽ đăng xuất các phiên của cán bộ và gỡ đăng ký thông báo nền.'),
    save,
    button('Hủy', () => dialog.close()),
    msg
  );
  msg.setAttribute('role', 'status');
  form.onsubmit = async (e) => {
    e.preventDefault();
    save.disabled = true;
    const { pin, repeat, current } = Object.fromEntries(new FormData(form));
    try {
      if (pin !== repeat) throw Error('PIN không khớp.');
      await postRescue('/api/admin/my-pin', { pin, current });
      dialog.close();
      location.hash = 'page/login';
      location.reload();
    } catch (err) {
      msg.textContent = err.message;
    } finally {
      save.disabled = false;
    }
  };
  dialog.append(form);
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  addDialogClose(dialog);
  dialog.showModal();
}
