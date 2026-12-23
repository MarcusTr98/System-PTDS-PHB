<script setup>
import UiInput from './UiInput.vue';
</script>
<template>
  <label
    >Mã xác thực từ Authenticator<UiInput
      name="otp"
      autocomplete="one-time-code"
      inputmode="numeric"
      pattern="[0-9]{6}"
      maxlength="6"
      required
      aria-describedby="login-ui-status"
      class="tabular-nums"
  /></label>
</template>
