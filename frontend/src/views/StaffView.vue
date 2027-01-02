<script setup>
import { PhoneCall } from 'lucide-vue-next';
import { openPhoneBook } from '../services/phoneBook.js';
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import UiSearchInput from '../components/UiSearchInput.vue';
import { display } from '../composables/useDisplay.js';
const compact = shallowRef(false);

import UiButton from '../components/UiButton.vue';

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
      <UiButton
        v-if="display.command"
        type="button"
        data-tone="navigate"
        aria-haspopup="dialog"
        @click="openPhoneBook()"
        ><PhoneCall :size="18" aria-hidden="true" />Mở danh bạ điều phối</UiButton
      >
    </div>
    <section class="staff-controls">
      <div class="org-toolbar">
        <h2>Sơ đồ tổ chức</h2>
        <div class="directory-search">
          <label class="mobile-only" for="staff-search">Tìm cán bộ</label>

          <UiSearchInput
            id="staff-search"
            v-model="query"
            :placeholder="mobile ? 'Tìm tên, tổ, điện thoại' : 'Tìm tên, tổ, chức danh, số điện thoại'"
            aria-label="Tìm cán bộ"
          />
        </div>
      </div>
      <p v-if="query.trim()" role="status" class="muted tabular-nums">
        {{ people.length }} hồ sơ phù hợp
      </p>
      <UiButton
        v-if="mobile"
        type="button"
        data-tone="secondary"
        :aria-pressed="compact"
        @click="compact = !compact"
        >{{ compact ? 'Xem sơ đồ' : 'Xem danh sách gọn' }}</UiButton
      >
      <div id="org-tree" v-show="!mobile || !compact">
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
      <UiDropdown class="directory-list" :open="mobile && compact"
        ><summary>Danh sách cán bộ và thao tác</summary>
        <div id="staff-files" class="file-actions">
          <UiButton
            data-tone="secondary"
            class="secondary"
            id="staff-upload"
            title="Dùng tệp xuất làm mẫu. Giữ ID để sửa, bỏ trống để thêm."
            >Nhập CSV cán bộ</UiButton
          ><UiButton data-tone="export" class="secondary" id="staff-download">Xuất CSV cán bộ</UiButton>
        </div>
        <p id="staff-feedback" role="status"></p>
        <div id="staff-list">
          <UiTable id="person-table">
            <thead>
              <tr>
                <th>Họ và tên</th>
                <th>Chức danh</th>
                <th>Địa bàn</th>
                <th>Điện thoại</th>
                <th>Hành động <UiButton data-tone="primary" id="add-person">+ Thêm</UiButton></th>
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
                <td>
                  <strong class="data-value">{{ p.phone || '—' }}</strong>
                </td>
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
          data-tone="neutral"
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
          {{ contact.role_name }}<template v-if="contact.area"> · TDP {{ contact.area }}</template>
        </p>
        <div id="info-phone">
          <a v-if="contact.phone" :href="'tel:' + contact.phone"
            ><strong class="data-value">{{ contact.phone }}</strong></a
          ><span v-else>—</span>
        </div></template
      ></UiDialog
    >
    <UiDialog id="staff-dialog" aria-labelledby="person-title"
      ><div class="panel-heading">
        <h2 id="person-title"></h2>
      </div>
      <p class="muted">Kiểm tra thông tin đăng nhập, chức danh và địa bàn phụ trách trước khi lưu.</p>
      <UiButton data-tone="neutral" type="button" id="cancel-person">Hủy</UiButton></UiDialog
    >
  </div>
</template>
