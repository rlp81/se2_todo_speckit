<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import Utils from "../config/utils.js";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const menu = ref(false);
const editOpen = ref(false);
const loading = ref(false);
const loggingOut = ref(false);
const error = ref("");
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const nameRules = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => !value || value.length >= 8 || "Password must be at least 8 characters.",
];
const confirmRules = [
  (value) => value === password.value || "Passwords do not match.",
];

function refreshUser() {
  user.value = Utils.getStore("user");
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});

async function openEdit() {
  error.value = "";
  password.value = "";
  confirmPassword.value = "";
  editOpen.value = true;

  try {
    const response = await userServices.getUser(user.value.userId);
    fName.value = response.data.fName;
    lName.value = response.data.lName;
    email.value = response.data.email;
    username.value = response.data.username;
  } catch (err) {
    fName.value = user.value?.fName || "";
    lName.value = user.value?.lName || "";
    email.value = user.value?.email || "";
    username.value = user.value?.username || "";
    error.value = err.response?.data?.message || "Could not load profile.";
  }
}

function cancelEdit() {
  editOpen.value = false;
  error.value = "";
}

async function saveProfile() {
  error.value = "";
  const { valid } = await form.value.validate();

  if (!valid) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };

  if (password.value) {
    payload.password = password.value;
  }

  loading.value = true;

  try {
    const response = await userServices.updateUser(user.value.userId, payload);
    const stored = Utils.getStore("user") || {};
    const next = {
      ...stored,
      userId: response.data.id,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role,
    };
    Utils.setStore("user", next);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    refreshUser();
    editOpen.value = false;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not update profile.";
  } finally {
    loading.value = false;
  }
}

async function logOut() {
  loggingOut.value = true;

  try {
    await authServices.logoutUser();
  } catch {
    // Clear the local session even if the token is already invalid.
  } finally {
    Utils.removeItem("user");
    user.value = null;
    loggingOut.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="surface" elevation="1">
    <v-app-bar-title>Todo</v-app-bar-title>
    <v-spacer />
    <v-menu v-model="menu">
      <template #activator="{ props }">
        <v-btn icon v-bind="props" aria-label="Profile">
          <v-icon>mdi-account-circle</v-icon>
        </v-btn>
      </template>
      <v-card min-width="280" class="pa-2">
        <v-list-item>
          <v-list-item-title>{{ user?.fName }} {{ user?.lName }}</v-list-item-title>
          <v-list-item-subtitle>{{ user?.username }}</v-list-item-subtitle>
          <v-list-item-subtitle>{{ user?.email }}</v-list-item-subtitle>
        </v-list-item>
        <v-card-actions>
          <v-btn color="primary" variant="elevated" class="oc-cta" @click="openEdit">
            Edit Profile
          </v-btn>
        </v-card-actions>
        <v-list-item title="Log out" :disabled="loggingOut" @click="logOut" />
      </v-card>
    </v-menu>
  </v-app-bar>

  <v-dialog v-model="editOpen" max-width="520">
    <v-card class="pa-4">
      <v-card-title class="px-0">Edit Profile</v-card-title>
      <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
      <v-form ref="form" @submit.prevent="saveProfile">
        <v-text-field v-model="fName" label="First name" :rules="nameRules('First name')" />
        <v-text-field v-model="lName" label="Last name" :rules="nameRules('Last name')" />
        <v-text-field v-model="email" label="Email" :rules="emailRules" />
        <v-text-field v-model="username" label="Username" :rules="usernameRules" />
        <v-text-field
          v-model="password"
          label="New password"
          type="password"
          :rules="passwordRules"
        />
        <v-text-field
          v-model="confirmPassword"
          label="Confirm password"
          type="password"
          :rules="confirmRules"
        />
        <v-card-actions class="px-0">
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="cancelEdit">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="loading">
            Save
          </v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>
