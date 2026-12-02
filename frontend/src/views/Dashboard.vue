<script setup>
import { onMounted, ref } from "vue";
import todoServices from "../services/todoServices.js";
import { formatDueDate, isTodoOverdue, optionalDueDateRules, toDateInputValue } from "../config/validation.js";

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
const itemsOpen = ref(false);
const activeList = ref(null);
const todos = ref([]);
const todosLoading = ref(false);
const todosError = ref("");
const addItemOpen = ref(false);
const editItemOpen = ref(false);
const deleteItemOpen = ref(false);
const itemTitle = ref("");
const editItemTitle = ref("");
const dueDate = ref("");
const editDueDate = ref("");
const selectedTodo = ref(null);
const addItemForm = ref(null);
const editItemForm = ref(null);
const itemError = ref("");

const nameRules = [(value) => !!value?.trim() || "List name is required."];
const titleRules = [(value) => !!value?.trim() || "Todo title is required."];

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

async function loadTodos() {
  if (!activeList.value) {
    return;
  }

  todosLoading.value = true;
  todosError.value = "";

  try {
    const response = await todoServices.getTodos(activeList.value.id);
    todos.value = response.data;
  } catch (err) {
    todosError.value = err.response?.data?.message || "Could not load todos.";
  } finally {
    todosLoading.value = false;
  }
}

async function openItems(list) {
  activeList.value = list;
  itemsOpen.value = true;
  addItemOpen.value = false;
  await loadTodos();
}

function openAddItem() {
  itemTitle.value = "";
  dueDate.value = "";
  itemError.value = "";
  addItemOpen.value = true;
}

async function createTodo() {
  itemError.value = "";
  const { valid } = await addItemForm.value.validate();

  if (!valid) {
    return;
  }

  saving.value = true;

  try {
    await todoServices.createTodo(activeList.value.id, {
      title: itemTitle.value.trim(),
      dueDate: dueDate.value || null,
    });
    addItemOpen.value = false;
    await loadTodos();
  } catch (err) {
    itemError.value = err.response?.data?.message || "Could not create todo.";
  } finally {
    saving.value = false;
  }
}

function openEditItem(todo) {
  selectedTodo.value = todo;
  editItemTitle.value = todo.title;
  editDueDate.value = toDateInputValue(todo.dueDate);
  itemError.value = "";
  editItemOpen.value = true;
}

async function saveTodo() {
  itemError.value = "";
  const { valid } = await editItemForm.value.validate();

  if (!valid) {
    return;
  }

  saving.value = true;

  try {
    await todoServices.updateTodo(selectedTodo.value.id, {
      title: editItemTitle.value.trim(),
      dueDate: editDueDate.value || null,
    });
    editItemOpen.value = false;
    await loadTodos();
  } catch (err) {
    itemError.value = err.response?.data?.message || "Could not update todo.";
  } finally {
    saving.value = false;
  }
}

async function toggleTodo(todo, completed) {
  todosError.value = "";

  try {
    await todoServices.updateTodo(todo.id, { completed });
    await loadTodos();
  } catch (err) {
    todosError.value = err.response?.data?.message || "Could not update todo.";
  }
}

function openDeleteItem(todo) {
  selectedTodo.value = todo;
  deleteItemOpen.value = true;
}

async function confirmDeleteItem() {
  saving.value = true;
  todosError.value = "";

  try {
    await todoServices.deleteTodo(selectedTodo.value.id);
    deleteItemOpen.value = false;
    await loadTodos();
  } catch (err) {
    todosError.value = err.response?.data?.message || "Could not delete todo.";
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
            :aria-label="`View items for ${list.name}`"
            @click="openItems(list)"
          >
            <v-icon>mdi-format-list-checks</v-icon>
          </v-btn>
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

    <v-dialog v-model="itemsOpen" max-width="640">
      <v-card class="pa-4">
        <v-card-item class="px-0">
          <v-card-title class="pa-0">{{ activeList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAddItem">
              + Add Item
            </v-btn>
          </template>
        </v-card-item>
        <v-alert v-if="todosError" type="error" class="mb-4">{{ todosError }}</v-alert>
        <v-progress-linear v-if="todosLoading" indeterminate color="primary" class="mb-4" />
        <p v-else-if="todos.length === 0">No todos in this list yet.</p>
        <v-list v-else>
          <v-list-item v-for="todo in todos" :key="todo.id">
            <template #prepend>
              <v-checkbox-btn
                :model-value="todo.completed"
                hide-details
                @update:model-value="toggleTodo(todo, $event)"
              />
            </template>
            <v-list-item-title
              class="todo-title"
              :class="{ 'text-decoration-line-through text-medium-emphasis': todo.completed }"
            >
              {{ todo.title }}
            </v-list-item-title>
            <span
              v-if="todo.dueDate"
              class="todo-due text-body-2 ml-4"
              :class="{ 'text-error': isTodoOverdue(todo) }"
            >
              {{ formatDueDate(todo.dueDate) }}
            </span>
            <template #append>
              <v-btn icon size="small" variant="text" aria-label="Edit todo" @click="openEditItem(todo)">
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" variant="text" aria-label="Delete todo" @click="openDeleteItem(todo)">
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-list-item>
        </v-list>
        <v-card-actions class="px-0">
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="itemsOpen = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addItemOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">Add item</v-card-title>
        <v-alert v-if="itemError && addItemOpen" type="error" class="mb-4">{{ itemError }}</v-alert>
        <v-form ref="addItemForm" @submit.prevent="createTodo">
          <v-text-field v-model="itemTitle" label="Todo title" :rules="titleRules" />
          <v-text-field
            v-model="dueDate"
            label="Due date"
            type="date"
            :rules="optionalDueDateRules"
          />
          <v-card-actions class="px-0">
            <v-spacer />
            <v-btn variant="text" color="secondary" @click="addItemOpen = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
              Add
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editItemOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">Edit item</v-card-title>
        <v-alert v-if="itemError && editItemOpen" type="error" class="mb-4">{{ itemError }}</v-alert>
        <v-form ref="editItemForm" @submit.prevent="saveTodo">
          <v-text-field v-model="editItemTitle" label="Todo title" :rules="titleRules" />
          <v-text-field
            v-model="editDueDate"
            label="Due date"
            type="date"
            :rules="optionalDueDateRules"
          />
          <v-card-actions class="px-0">
            <v-spacer />
            <v-btn variant="text" color="secondary" @click="editItemOpen = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
              Save
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteItemOpen" max-width="480">
      <v-card class="pa-4">
        <v-card-title class="px-0">Delete item</v-card-title>
        <p class="mb-4">Delete {{ selectedTodo?.title }}?</p>
        <v-card-actions class="px-0">
          <v-spacer />
          <v-btn variant="text" color="secondary" @click="deleteItemOpen = false">Cancel</v-btn>
          <v-btn color="primary" variant="elevated" class="oc-cta" :loading="saving" @click="confirmDeleteItem">
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
