import assert from 'node:assert/strict';
export async function checkCatalog(page) {
  const first = await page.locator('#staff .person-link').first().innerText();
  await page.fill('#staff-search', first);
  await page.locator('.staff-controls [role=status]').filter({ hasText: 'hồ sơ phù hợp' }).waitFor();
  assert.ok((await page.locator('#staff tr').count()) > 0);
  await page.fill('#staff-search', '');
  await page.click('#add-person');
  const dialog = page.locator('#staff-dialog[open]');
  await dialog.waitFor();
  const form = dialog.locator('#edit-catalog');
  const input = (name) => form.locator('[name="' + name + '"]');
  assert.equal(await input('name').evaluate((el) => el === document.activeElement), true);
  await input('login_phone').fill('0123456789');
  await input('active').uncheck();
  assert.equal(await form.locator('#catalog-assigned-area-query').evaluate((el) => el.required), false);
  await input('active').check();
  assert.equal(await form.locator('#catalog-assigned-area-query').evaluate((el) => el.required), true);
  assert.equal(await input('login_phone').inputValue(), '0123456789');
  assert.equal(await input('role').locator('option[value=THU_KY]').count(), 0);
  await input('role').selectOption('CHI_HUY_PHO');
  assert.equal(await input('area').isDisabled(), true);
  assert.equal(await input('area').inputValue(), '');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#admin-directory #edit-catalog', { state: 'attached' });
  await page.click('#add-person');
  await input('active').uncheck();
  await input('name').fill('Hồ sơ kiểm thử P2');
  await form.locator('[data-action=create]').click();
  await dialog.waitFor({ state: 'hidden' });
  const person = page.locator('#staff tr').filter({ hasText: 'Hồ sơ kiểm thử P2' });
  await person.locator('[data-op=edit]').click();
  assert.equal(await input('active').isChecked(), false);
  await input('name').fill('Hồ sơ đã sửa P2');
  await form.locator('[data-action=save]').click();
  await dialog.waitFor({ state: 'hidden' });
  const edited = page.locator('#staff tr').filter({ hasText: 'Hồ sơ đã sửa P2' });
  await edited.locator('[data-op=delete]').click();
  await page.click('dialog.question-box button[value=yes]');
  await edited.waitFor({ state: 'detached' });
  console.log('Tạo, đọc, sửa và xóa hồ sơ cán bộ đạt');
  assert.equal(await page.locator('#admin-directory').isVisible(), false);
  const paths = {
    sites: 'areas/sites',
    areas: 'areas',
    cabinets: 'areas/cabinets',
    map_features: 'map',
    public_notices: 'warnings',
  };
  for (const [table, fields] of Object.entries({
    sites:
      'code name latitude longitude address manager_id manager approach photo capacity facility low high upperLow upperHigh note',
    areas: 'code name latitude longitude',
    cabinets: 'code name latitude longitude route buoys life_jackets note',
    map_features: 'name geometry symbol published',
    public_notices: 'name body',
  })) {
    await page.goto(new URL('/#page/' + paths[table], page.url()).href);
    await page.waitForFunction((key) => document.querySelector('#edit-table').value === key, table);
    await page.locator('.browse-records:visible').first().click();
    await page.click('#new-record');
    await page.waitForSelector('#edit-catalog [data-action=create]');
    assert.deepEqual(
      await page.locator('#edit-catalog [name]').evaluateAll((nodes) => nodes.map((n) => n.name)),
      fields.split(' '),
      table
    );
    if (fields.includes('latitude')) {
      await page.locator('#edit-catalog .leaflet-container').click();
      await page.locator('#edit-catalog .map-symbol svg').waitFor();
      for (const key of ['latitude', 'longitude'])
        assert.ok(await page.inputValue('#edit-catalog [name=' + key + ']'));
    }
    assert.equal(await page.isDisabled('#delete-record'), true);
    const values = {
      sites: { code: 'P2-S', capacity: '25', low: '15', high: '30', upperLow: '10', upperHigh: '20' },
      areas: { code: 'P2-A' },
      cabinets: { code: 'P2-C', buoys: '2', life_jackets: '3' },
      map_features: { geometry: JSON.stringify({ type: 'Point', coordinates: [106.68, 20.86] }) },
      public_notices: { body: 'Kiểm tra thông báo' },
    };
    for (const [key, value] of Object.entries(values[table] || {}))
      await page.fill('#edit-catalog [name=' + key + ']', value);
    const name = page.locator('#edit-catalog input[name=name]');
    const save = async (method, label) => {
      await name.fill(label);
      const [response] = await Promise.all([
        page.waitForResponse(
          (r) => r.url().endsWith('/api/admin/catalog') && r.request().method() === method
        ),
        page.click('#edit-catalog button'),
      ]);
      assert.ok(response.ok(), method);
      const { id } = await response.json();
      await page.waitForFunction(
        ({ id, label }) => {
          const list = document.querySelector('#edit-record');
          return list.value === id && list.selectedOptions[0]?.textContent.includes(label);
        },
        { id, label }
      );
      return id;
    };
    const id = await save('POST', 'Kiểm tra ' + table);
    assert.equal(await save('PATCH', 'Cập nhật ' + table), id);
    await page.click('#delete-record');
    await page.click('dialog.question-box .dialog-close');
    assert.equal(await page.inputValue('#edit-record'), id);
    await page.click('#delete-record');
    await page.click('dialog.question-box button[value=yes]');
    await page.waitForFunction(
      (id) => ![...document.querySelector('#edit-record').options].some((o) => o.value === id),
      id
    );
    console.log('Tạo, đọc, sửa, hủy xóa và xóa đạt', table);
  }
  await page.click('#admin-directory .dialog-close');
  console.log('Sáu biểu mẫu danh mục, điều kiện chức danh và bàn phím đạt');
}
