<script setup>
import { onMounted, ref } from "vue";
import todoServices from "../services/todoServices.js";

const lists = ref([]);
const loading = ref(true);
const error = ref("");
const addOpen = ref(false);
const editOpen = ref(false);
const deleteOpen = ref(false);
const saving = ref(false);
const newName = ref("");
const editName = ref("");
const selected = ref(null);
const addForm = ref(null);
const editForm = ref(null);
const formError = ref("");

const nameRules = [(value) => !!value?.trim() || "List name is required."];

async function loadLists() {
  loading.value = true;
  error.value = "";

  try {
    const response = await todoServices.getLists();
    lists.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load lists.";
  } finally {
    loading.value = false;
  }
}

function openAdd() {
  newName.value = "";
  formError.value = "";
  addOpen.value = true;
}

async function createList() {
  formError.value = "";
  const { valid } = await addForm.value.validate();

  if (!valid) {
    return;
  }

  saving.value = true;

  try {
    await todoServices.createList({ name: newName.value.trim() });
    addOpen.value = false;
    await loadLists();
  } catch (err) {
    formError.value = err.response?.data?.message || "Could not create list.";
  } finally {
    saving.value = false;
  }
}

function openEdit(list) {
  selected.value = list;
  editName.value = list.name;
  formError.value = "";
  editOpen.value = true;
}

async function saveEdit() {
  formError.value = "";
  const { valid } = await editForm.value.validate();

  if (!valid) {
    return;
  }

  saving.value = true;

  try {
    await todoServices.updateList(selected.value.id, { name: editName.value.trim() });
    editOpen.value = false;
    await loadLists();
  } catch (err) {
    formError.value = err.response?.data?.message || "Could not update list.";
  } finally {
    saving.value = false;
  }
}

function openDelete(list) {
  selected.value = list;
  deleteOpen.value = true;
}

async function confirmDelete() {
  saving.value = true;
  error.value = "";

  try {
    await todoServices.deleteList(selected.value.id);
    deleteOpen.value = false;
    await loadLists();
  } catch (err) {
    error.value = err.response?.data?.message || "Could not delete list.";
  } finally {
    saving.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8">
    <v-card-item class="px-0">
      <v-card-title class="text-h4 pa-0">My Lists</v-card-title>
      <template #append>
        <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAdd">+ New List</v-btn>
      </template>
    </v-card-item>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <p v-else-if="lists.length === 0" class="text-body-1">No lists yet. Create your first list.</p>

    <v-list v-else bg-color="surface" rounded="lg" class="elevation-1">
      <v-list-item v-for="list in lists" :key="list.id" :title="list.name">
        <template #append>
          <v-btn
            icon
            size="small"
            variant="text"
            aria-label="Edit list"
            @click="openEdit(list)"
          >
            <v-icon>mdi-pencil</v-icon>
          </v-btn>
          <v-btn
            icon
            size="small"
            variant="text"
            aria-label="Delete list"
            @click="openDelete(list)"
          >
            <v-icon>mdi-delete</v-icon>
          </v-btn>
        </template>
      </v-list-item>
    </v-list>

    <v-dialog v-model="addOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">New list</v-card-title>
        <v-alert v-if="formError && addOpen" type="error" class="mb-4">{{ formError }}</v-alert>
        <v-form ref="addForm" @submit.prevent="createList">
          <v-text-field v-model="newName" label="List name" :rules="nameRules" />
          <v-card-actions class="px-0">
            <v-spacer />
            <v-btn variant="text" color="secondary" @click="addOpen = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
              Create
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">Rename list</v-card-title>
        <v-alert v-if="formError && editOpen" type="error" class="mb-4">{{ formError }}</v-alert>
        <v-form ref="editForm" @submit.prevent="saveEdit">
          <v-text-field v-model="editName" label="List name" :rules="nameRules" />
          <v-card-actions class="px-0">
            <v-spacer />
            <v-btn variant="text" color="secondary" @click="editOpen = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
              Save
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">Delete list</v-card-title>
        <p class="mb-4">Delete {{ selected?.name }}?</p>
        <v-card-actions class="px-0">
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="deleteOpen = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="confirmDelete">
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
