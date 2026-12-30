const controls = 'input,textarea,select';
const forbidden = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const login = (form) => form?.matches('#phone-login,#login-ui');
const limits = {
  name: 150,
  code: 40,
  body: 3000,
  address: 300,
  manager: 500,
  approach: 500,
  photo: 500,
  facility: 1000,
  note: 2000,
  route: 200,
  geometry: 100000,
  symbol: 6,
};
function configure(field) {
  if (!field.matches('input,textarea')) return;
  const { type, name, form } = field;
  if (type === 'date') {
    field.min = '0001-01-01';
    field.max = '9999-12-31';
    return;
  }
  if (type === 'number') {
    if (field.step !== 'any') {
      if (!field.max) field.max = '2147483647';
      if (!field.min) field.min = ['life_jackets', 'buoys'].includes(name) ? '0' : '1';
    }
    return;
  }
  if (!['text', 'search', 'textarea', 'tel', 'url', 'password'].includes(type)) return;
  if (field.maxLength < 0) {
    const catalog = form?.id === 'edit-catalog';
    field.maxLength = catalog
      ? limits[name] || 200
      : type === 'search'
        ? 200
        : type === 'tel'
          ? 24
          : name === 'username'
            ? 100
            : type === 'password'
              ? field.autocomplete === 'new-password'
                ? 128
                : 1024
              : type === 'textarea'
                ? 10000
                : 200;
  }
  if (type === 'tel') field.inputMode = 'tel';
  if (field.id === 'location-name') field.required = true;
  if (form?.id === 'edit-catalog' && name === 'code') field.pattern = '[A-Za-z0-9_\\-]+';
}
function configureTree(root) {
  if (root.matches?.(controls)) configure(root);
  root.querySelectorAll?.(controls).forEach(configure);
}
function message(field) {
  const { value: v, type, name, validity: state, form } = field;
  if (state.badInput)
    return type === 'number' ? 'Nhập một số hợp lệ.' : 'Kiểm tra lại định dạng dữ liệu.';
  if (state.valueMissing)
    return field.matches('select') || ['radio', 'checkbox'].includes(type)
      ? 'Vui lòng chọn một giá trị.'
      : 'Vui lòng điền thông tin bắt buộc.';
  if (!v || ['radio', 'checkbox', 'file'].includes(type)) return '';
  if (!v.replace(/[\s\u200b-\u200d\ufeff]/gu, '')) return 'Không dùng toàn khoảng trắng hoặc ký tự ẩn.';
  if (forbidden.test(v)) return 'Vui lòng bỏ ký tự điều khiển không hợp lệ.';
  if (field.maxLength >= 0 && v.length > field.maxLength)
    return 'Nhập tối đa ' + field.maxLength + ' ký tự.';
  if (field.minLength > 0 && v.length < field.minLength)
    return 'Nhập ít nhất ' + field.minLength + ' ký tự.';
  if (field.id === 'citizen-callback')
    return state.patternMismatch ? 'Nhập số liền nhau, bắt đầu bằng 0 hoặc +84.' : '';
  if (type === 'tel' && !/^0\d{9}$/.test(v.replace(/[ .-]/g, '').replace(/^\+84/, '0')))
    return 'Nhập số điện thoại 10 chữ số bắt đầu bằng 0 hoặc dùng đầu số +84.';
  if (type === 'url') {
    try {
      const url = new URL(v);
      if (!/^https:\/\/[^\s]+$/i.test(v) || url.username || url.password) throw Error();
    } catch {
      return 'Nhập liên kết HTTPS hợp lệ, không chứa thông tin đăng nhập.';
    }
  }
  if (state.rangeUnderflow) return 'Giá trị tối thiểu là ' + field.min + '.';
  if (state.rangeOverflow) return 'Giá trị tối đa là ' + field.max + '.';
  if (state.stepMismatch) return 'Nhập số nguyên trong khoảng cho phép.';
  if (state.patternMismatch) {
    if (type === 'tel') return 'Nhập đúng 10 chữ số bắt đầu bằng 0.';
    return field.inputMode === 'numeric'
      ? 'Nhập đủ 6 chữ số.'
      : 'Mã chỉ gồm chữ cái không dấu, chữ số, dấu gạch ngang hoặc gạch dưới.';
  }
  if (name === 'code' && field.maxLength === 36 && !uuid.test(v.trim()))
    return 'Mã tra cứu phải có 36 ký tự, gồm 5 nhóm cách nhau bằng dấu gạch ngang.';
  if (name === 'next' && (v !== v.trim() || !/[0-9]/.test(v) || !/[\p{L}]/u.test(v)))
    return 'Mật khẩu cần cả chữ và số, không có khoảng trắng ở hai đầu.';
  const current = form?.elements.namedItem('current');
  if (name === 'pin' && current && v === '000000') return 'PIN mới không được là 000000.';
  if (['next', 'pin'].includes(name) && v === current?.value) return 'Hãy chọn mã mới khác mã hiện tại.';
  if (
    name === 'repeat' &&
    v !== (form.elements.namedItem('next') || form.elements.namedItem('pin'))?.value
  )
    return 'Hai lần nhập không khớp.';
  if (form?.id === 'edit-catalog') {
    if (name === 'symbol' && !['pin', 'flag', 'person', 'flood', 'slide', 'tree'].includes(v))
      return 'Chọn pin, flag, person, flood, slide hoặc tree.';
    if (name === 'geometry') {
      try {
        JSON.parse(v);
      } catch {
        return 'GeoJSON không đúng cú pháp.';
      }
    }
  }
  return state.valid ? '' : field.validationMessage;
}
function related(form) {
  const get = (name) => form.elements.namedItem(name);
  for (const [lat, lng] of [
    ['latitude', 'longitude'],
    ['site-lat', 'site-lng'],
    ['feature-lat', 'feature-lng'],
  ]) {
    const a = get(lat),
      b = get(lng);
    if (a?.willValidate && b?.willValidate && !!a.value !== !!b.value)
      return [a.value ? b : a, 'Nhập cả vĩ độ và kinh độ hoặc để trống cả hai.'];
  }
  const range = ['low', 'high', 'upperLow', 'upperHigh'].map(get);
  if (range.every((f) => f?.willValidate) && range.some((f) => f.value)) {
    const missing = range.find((f) => !f.value);
    if (missing) return [missing, 'Nhập đủ bốn giới hạn sức chứa hoặc để trống cả bốn.'];
    for (const [a, b] of [
      [0, 1],
      [2, 3],
      [2, 0],
      [3, 1],
    ])
      if (+range[a].value > +range[b].value)
        return [
          range[a],
          a === 0 || (a === 2 && b === 3)
            ? 'Giới hạn dưới phải nhỏ hơn hoặc bằng giới hạn trên.'
            : 'Sức chứa tầng 2 trở lên không được vượt tổng sức chứa.',
        ];
  }
}
export function initValidation(ask) {
  let showing = false;
  async function warn(field, text) {
    if (showing) return;
    showing = true;
    field.classList.add('invalid-field');
    field.setAttribute('aria-invalid', 'true');
    const label =
      field.getAttribute('aria-label') ||
      field.labels?.[0]?.firstChild?.textContent?.trim() ||
      field.placeholder;
    await ask(
      (label && label.length < 80 ? label + '\n' : '') + text,
      true,
      login(field.form) ? 'Không thể đăng nhập' : 'Kiểm tra dữ liệu'
    );
    showing = false;
    if (field.isConnected) {
      const details = field.closest('details');
      if (details) details.open = true;
      field.focus();
    }
  }
  configureTree(document);
  new MutationObserver((entries) => {
    for (const entry of entries)
      for (const node of entry.addedNodes) if (node.nodeType === 1) configureTree(node);
  }).observe(document.body, { subtree: true, childList: true });
  document.addEventListener(
    'invalid',
    (e) => {
      if (!e.target.matches(controls)) return;
      e.preventDefault();
      void warn(e.target, message(e.target) || 'Kiểm tra lại giá trị đã nhập.');
    },
    true
  );
  document.addEventListener(
    'change',
    ({ target }) => {
      if (target.matches('input[type=date]') && !target.validity.valid)
        void warn(target, 'Chọn một ngày hợp lệ.');
    },
    true
  );
  document.addEventListener('reset', ({ target }) => {
    for (const field of target.querySelectorAll('.invalid-field')) {
      field.classList.remove('invalid-field');
      field.removeAttribute('aria-invalid');
    }
  });
  document.addEventListener('input', ({ target }) => {
    target.classList.remove('invalid-field');
    target.removeAttribute('aria-invalid');
    if (target.matches('input[type=search]') && forbidden.test(target.value)) {
      target.value = [...target.value].filter((c) => !forbidden.test(c)).join('');
    }
  });
  document.addEventListener(
    'submit',
    (e) => {
      const form = e.target;
      if (form.method === 'dialog') return;
      for (const field of form.elements) {
        if (!field.matches(controls) || !field.willValidate) continue;
        const error = message(field);
        if (error) {
          e.preventDefault();
          e.stopImmediatePropagation();
          void warn(field, error);
          return;
        }
      }
      const error = related(form);
      if (error) {
        e.preventDefault();
        e.stopImmediatePropagation();
        void warn(...error);
      }
    },
    true
  );
  // Some data entry rows have an action button instead of a form.
  document.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('button');
      if (!button || button.form || button.classList.contains('info-tip')) return;
      if (button.id === 'share-location') {
        const field = document.getElementById('location-name');
        const error = message(field);
        if (error) {
          e.preventDefault();
          e.stopImmediatePropagation();
          void warn(field, error);
        }
        return;
      }
      const row = button.closest('.site-entry,.recipient') || button.parentElement;
      if (
        !row.matches('.site-entry,.recipient') &&
        !button.previousElementSibling?.matches('textarea[required]')
      )
        return;
      for (const field of row.querySelectorAll(
        ':scope > input[required],:scope > textarea[required],:scope > label > input[required]'
      )) {
        if (!field.willValidate || field.form) continue;
        const error = message(field);
        if (error) {
          e.preventDefault();
          e.stopImmediatePropagation();
          void warn(field, error);
          return;
        }
      }
    },
    true
  );
}
