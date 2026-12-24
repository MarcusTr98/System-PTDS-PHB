<script setup>
import { display } from '../composables/useDisplay.js';
import { Search } from 'lucide-vue-next';
import CatalogFields from '../components/CatalogFields.vue';
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiTable from '../components/UiTable.vue';
import UiDialog from '../components/UiDialog.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { shallowRef, nextTick } from 'vue';
import { useStaff } from '../composables/useStaff.js';
import StaffActions from '../components/StaffActions.vue';
const { people, query, admin, organization } = useStaff();
const contact = shallowRef(null);
async function show(person) {
  contact.value = person;
  await nextTick();
  document.getElementById('person-info').showModal();
}
</script>
<template>
  <div data-view="staff" :hidden="display.page !== 'staff'">
    <div class="page-heading">
      <p class="eyebrow">DANH MỤC</p>
      <h1>Cán bộ và phân công</h1>
    </div>
    <section class="staff-controls">
      <div class="org-toolbar">
        <h2>Sơ đồ tổ chức</h2>
        <div class="directory-search">
          <Search :size="17" aria-hidden="true" />
          <UiInput
            id="staff-search"
            @input="query = $event.target.value"
            type="search"
            placeholder="Tìm tên, tổ, chức danh, số điện thoại"
            aria-label="Tìm cán bộ"
          />
        </div>
      </div>
      <p v-if="query.trim()" role="status" class="muted tabular-nums">
        {{ people.length }} hồ sơ phù hợp
      </p>
      <div id="org-tree">
        <UiButton
          v-for="p in organization.leaders"
          :key="p.id + '-' + p.role_code"
          class="person-link"
          @click="show(p)"
          ><small>{{ p.role_name }}</small
          >{{ p.name }}</UiButton
        >
        <template v-if="organization.branches.length">
          <strong class="org-root">{{ organization.branches.length }} tổ dân phố</strong>
          <div class="org-branches">
            <UiDropdown v-for="a in organization.branches" :key="a.code" :open="!!query.trim()"
              ><summary>
                TDP {{ a.name }}<small>{{ a.members.length }}</small>
              </summary>
              <UiButton
                v-for="p in a.members"
                :key="p.id + '-' + p.role_code"
                class="person-link"
                @click="show(p)"
                ><small>{{ p.role_name }}</small
                >{{ p.name }}</UiButton
              >
              <p v-if="!a.members.length">Chưa phân công</p></UiDropdown
            >
          </div></template
        >
      </div>
      <UiDropdown class="directory-list"
        ><summary>Danh sách cán bộ và thao tác</summary>
        <div id="staff-files" class="file-actions">
          <UiButton
            class="secondary"
            id="staff-upload"
            title="Dùng tệp xuất làm mẫu. Giữ ID để sửa, bỏ trống để thêm."
            >Nhập CSV cán bộ</UiButton
          ><UiButton class="secondary" id="staff-download">Xuất CSV cán bộ</UiButton>
        </div>
        <a href="#page/system">Xem nhật ký thao tác →</a>
        <p id="staff-feedback" role="status"></p>
        <div id="staff-list">
          <UiTable id="person-table">
            <thead>
              <tr>
                <th>Họ và tên</th>
                <th>Chức danh</th>
                <th>Địa bàn</th>
                <th>Điện thoại</th>
                <th>Hành động <UiButton id="add-person">+ Thêm</UiButton></th>
              </tr>
            </thead>
            <tbody id="staff">
              <tr v-for="p in people" :key="p.id + '-' + p.role_code">
                <td>
                  <UiButton class="person-link" @click="show(p)">{{ p.name }}</UiButton><small
                    v-if="!p.active || !p.enabled"
                    >{{ p.active ? 'Đã khóa' : 'Ngừng công tác' }}</small
                  >
                </td>
                <td>{{ p.role_name }}</td>
                <td>{{ p.area || 'Toàn phường' }}</td>
                <td>{{ p.phone || '—' }}</td>
                <td><StaffActions v-if="admin" :person="p" /><template v-else>Chỉ xem</template></td>
              </tr>
            </tbody>
          </UiTable>
        </div>
      </UiDropdown>
      <p id="staff-empty" :hidden="people.length > 0">Không tìm thấy cán bộ phù hợp.</p>
    </section>
    <UiDialog id="person-info" aria-labelledby="person-info-name"
      ><template #close
        ><UiButton
          id="info-close"
          @click="$event.currentTarget.closest('dialog').close()"
          class="secondary"
          aria-label="Đóng"
          >×</UiButton
        ></template
      >
      <p class="eyebrow">THÔNG TIN CÁN BỘ</p>
      <template v-if="contact"
        ><h2 id="person-info-name">{{ contact.name }}</h2>
        <p id="info-role">
          {{ contact.role_name }} · {{ contact.area ? 'TDP ' + contact.area : 'Ban chỉ huy phường' }}
        </p>
        <div id="info-phone">
          <a v-if="contact.phone" :href="'tel:' + contact.phone">{{ contact.phone }}</a><span v-else
            >—</span
          >
        </div></template
      ></UiDialog
    >
    <UiDialog id="staff-dialog" aria-labelledby="person-title"
      ><div class="panel-heading">
        <h2 id="person-title"></h2>
        <UiButton class="secondary" id="cancel-person">Hủy</UiButton>
      </div></UiDialog
    >
    <UiDropdown id="admin-directory" class="csv-panel" hidden>
      <summary>Danh mục khác · Điểm, tổ, đội và thông báo</summary>
      <div class="catalog-selects">
        <label
          >Danh mục<select id="edit-table">
            <option value="sites">Điểm trú ẩn</option>
            <option value="staff" hidden>Cán bộ</option>
            <option value="areas">Tổ dân phố</option>
            <option value="map_features">Ghim và đường</option>
            <option value="public_notices">Thông báo công khai</option>
            <option value="teams">Đội hỗ trợ</option>
            <option value="cabinets">Tủ cứu hộ</option>
          </select></label
        >
        <label>Bản ghi<select id="edit-record"></select></label>
      </div>
      <div class="data-exchange">
        <UiButton id="new-record" type="button">Thêm mới</UiButton>
        <UiButton id="delete-record" type="button" class="secondary">Xóa</UiButton>
        <UiButton id="export-records" type="button" class="secondary">Xuất CSV điểm trú ẩn</UiButton>
        <UiButton id="import-records" type="button" class="secondary">Nhập CSV điểm trú ẩn</UiButton>
        <UiInput type="file" id="catalog-file" accept=".csv" hidden />
      </div>
      <small>Dùng tệp xuất làm mẫu. Giữ ID khi cập nhật và bỏ ID khi thêm mới.</small>
      <form class="stack-form" id="edit-catalog"><CatalogFields /></form>
      <p id="edit-status" role="status"></p>
    </UiDropdown>
  </div>
</template>
