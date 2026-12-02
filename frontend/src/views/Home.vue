<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import Utils from "../config/utils.js";
import authServices from "../services/authServices.js";

const router = useRouter();
const user = Utils.getStore("user");
const loading = ref(false);

async function signOut() {
  loading.value = true;

  try {
    await authServices.logoutUser();
  } catch {
    // Still clear the local session if the token is already invalid.
  } finally {
    Utils.removeItem("user");
    loading.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-container class="py-10">
    <h1 class="text-h4 mb-6">Welcome, {{ user?.fName }}</h1>
    <v-btn
      color="primary"
      variant="elevated"
      class="oc-cta"
      :loading="loading"
      @click="signOut"
    >
      Sign out
    </v-btn>
  </v-container>
</template>
