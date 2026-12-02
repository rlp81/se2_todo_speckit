/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";
import Dashboard from "../src/views/Dashboard.vue";
import todoServices from "../src/services/todoServices.js";
import { formatDueDate } from "../src/config/validation.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

function clickButton(text) {
  const overlays = [...document.querySelectorAll(".v-overlay--active")];
  const root = overlays.at(-1) || document;
  const button = [...root.querySelectorAll("button")].find((element) =>
    element.textContent.includes(text)
  );

  if (!button) {
    throw new Error(`Missing button: ${text}`);
  }

  button.click();
}

async function setListName(value) {
  const input = [...document.querySelectorAll("input")].find((element) => element.labels?.[0]?.textContent === "List name" || element.closest(".v-field")?.textContent?.includes("List name"));
  const field = input || document.querySelector(".v-overlay--active input");

  if (!field) {
    throw new Error("Missing list name field");
  }

  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Feature 2 — Todo List Management", () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    todoServices.getLists.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    wrapper?.unmount();
    document.body.innerHTML = "";
  });

  async function mountDashboard() {
    const mounted = await mountWithPlugins(Dashboard, { attachTo: document.body });
    wrapper = mounted.wrapper;
    await flushPromises();
    return wrapper;
  }

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      todoServices.createList.mockResolvedValue({
        data: { id: 1, name: "Groceries", userId: 1 },
      });
      todoServices.getLists
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [{ id: 1, name: "Groceries", userId: 1 }] });

      await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      await setListName("Groceries");
      clickButton("Create");
      await flushPromises();

      expect(todoServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(document.body.textContent).toContain("Groceries");
      expect(document.querySelector(".v-overlay--active")).toBeNull();
    });

    it("User creates a list with an empty name", async () => {
      await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      clickButton("Create");
      await flushPromises();

      expect(todoServices.createList).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("List name is required.");
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      todoServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });

      await mountDashboard();

      expect(document.body.textContent).toContain("Personal");
      expect(document.body.textContent).toContain("Work");
      expect(document.querySelectorAll("[aria-label='Edit list']")).toHaveLength(2);
      expect(document.querySelectorAll("[aria-label='Delete list']")).toHaveLength(2);
    });

    it("User has no lists", async () => {
      await mountDashboard();

      expect(document.body.textContent).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      todoServices.getLists.mockResolvedValue({
        data: [{ id: 1, name: "Groceries", userId: 1 }],
      });

      await mountDashboard();

      expect(document.body.textContent).toContain("Groceries");
      expect(document.querySelector("[aria-label='Edit list']")).not.toBeNull();
      expect(document.querySelector("[aria-label='Delete list']")).not.toBeNull();
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      todoServices.getLists
        .mockResolvedValueOnce({ data: [{ id: 1, name: "Groceries", userId: 1 }] })
        .mockResolvedValueOnce({ data: [{ id: 1, name: "Shopping", userId: 1 }] });
      todoServices.updateList.mockResolvedValue({
        data: { id: 1, name: "Shopping", userId: 1 },
      });

      await mountDashboard();
      document.querySelector("[aria-label='Edit list']").click();
      await flushPromises();
      await setListName("Shopping");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateList).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(document.body.textContent).toContain("Shopping");
      expect(document.body.textContent).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      todoServices.getLists
        .mockResolvedValueOnce({ data: [{ id: 1, name: "Groceries", userId: 1 }] })
        .mockResolvedValueOnce({ data: [] });
      todoServices.deleteList.mockResolvedValue({ data: { id: 1, name: "Groceries" } });

      await mountDashboard();
      document.querySelector("[aria-label='Delete list']").click();
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(todoServices.deleteList).toHaveBeenCalledWith(1);
      expect(document.body.textContent).toContain("No lists yet. Create your first list.");
    });
  });
});

describe("Feature 3 — Todo List Item Management", () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    todoServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    wrapper?.unmount();
    document.body.innerHTML = "";
  });

  async function mountDashboard() {
    const mounted = await mountWithPlugins(Dashboard, { attachTo: document.body });
    wrapper = mounted.wrapper;
    await flushPromises();
    return wrapper;
  }

  async function setTodoTitle(value) {
    const overlays = [...document.querySelectorAll(".v-overlay--active")];
    const root = overlays.at(-1) || document;
    const field = root.querySelector("input");
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await flushPromises();
  }

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: false, listId: 1, userId: 1 },
      });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, listId: 1, userId: 1 }],
        });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      clickButton("+ Add Item");
      await flushPromises();
      await setTodoTitle("Buy milk");
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk", dueDate: null });
      expect(document.body.textContent).toContain("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      clickButton("+ Add Item");
      await flushPromises();
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Todo title is required.");
    });

    it("Add item is only available inside the items dialog", async () => {
      await mountDashboard();
      const overlays = [...document.querySelectorAll(".v-overlay--active")];
      const add = overlays.some((overlay) => overlay.textContent.includes("+ Add Item"));

      expect(add).toBe(false);
      expect(document.querySelector("[aria-label='View items for Groceries']")).not.toBeNull();
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      todoServices.getLists.mockResolvedValue({
        data: [{ id: 2, name: "Personal", userId: 1 }],
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Personal']").click();
      await flushPromises();

      expect(document.body.textContent).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      todoServices.getLists.mockResolvedValue({
        data: [
          { id: 1, name: "Personal", userId: 1 },
          { id: 2, name: "Work", userId: 1 },
        ],
      });
      todoServices.getTodos.mockImplementation((listId) => {
        if (listId === 1) {
          return Promise.resolve({
            data: [{ id: 3, title: "Call mom", completed: false, listId: 1 }],
          });
        }

        return Promise.resolve({
          data: [
            { id: 1, title: "Email client", completed: false, listId: 2 },
            { id: 2, title: "Write report", completed: false, listId: 2 },
          ],
        });
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Personal']").click();
      await flushPromises();
      expect(document.body.textContent).toContain("Call mom");
      expect(document.body.textContent).not.toContain("Email client");

      clickButton("Close");
      await flushPromises();
      document.querySelector("[aria-label='View items for Work']").click();
      await flushPromises();

      expect(document.body.textContent).toContain("Email client");
      expect(document.body.textContent).toContain("Write report");
      expect(document.body.textContent).not.toContain("Call mom");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, listId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: true, listId: 1 }],
        });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: true, listId: 1 },
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("input[type='checkbox']").click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(document.querySelector(".todo-title").className).toContain("text-decoration-line-through");
    });

    it("User marks a completed todo as incomplete", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: true, listId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, listId: 1 }],
        });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: false, listId: 1 },
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("input[type='checkbox']").click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(document.querySelector(".todo-title").className).not.toContain("text-decoration-line-through");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, listId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy oat milk", completed: false, listId: 1 }],
        });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, title: "Buy oat milk", completed: false, listId: 1 },
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("[aria-label='Edit todo']").click();
      await flushPromises();
      await setTodoTitle("Buy oat milk");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy oat milk",
        dueDate: null,
      });
      expect(document.body.textContent).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, listId: 1 }],
        })
        .mockResolvedValueOnce({ data: [] });
      todoServices.deleteTodo.mockResolvedValue({ data: { id: 10 } });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("[aria-label='Delete todo']").click();
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(document.body.textContent).toContain("No todos in this list yet.");
    });
  });
});

describe("Feature 5 — Todo Due Date", () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    todoServices.getLists.mockResolvedValue({
      data: [{ id: 1, name: "Groceries", userId: 1 }],
    });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    wrapper?.unmount();
    document.body.innerHTML = "";
  });

  async function mountDashboard() {
    const mounted = await mountWithPlugins(Dashboard, { attachTo: document.body });
    wrapper = mounted.wrapper;
    await flushPromises();
  }

  async function setActiveField(label, value) {
    const overlays = [...document.querySelectorAll(".v-overlay--active")];
    const root = overlays.at(-1) || document;
    const field = [...root.querySelectorAll(".v-input")].find((element) =>
      element.textContent.includes(label)
    );
    const input = field?.querySelector("input");
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await flushPromises();
  }

  function yesterday() {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      todoServices.createTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: false, dueDate: "2026-07-15", listId: 1 },
      });
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, dueDate: "2026-07-15", listId: 1 }],
        });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      clickButton("+ Add Item");
      await flushPromises();
      await setActiveField("Todo title", "Buy milk");
      await setActiveField("Due date", "2026-07-15");
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(document.body.textContent).toContain(formatDueDate("2026-07-15"));
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, dueDate: null, listId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, dueDate: "2026-07-20", listId: 1 }],
        });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: false, dueDate: "2026-07-20" },
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("[aria-label='Edit todo']").click();
      await flushPromises();
      await setActiveField("Due date", "2026-07-20");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(document.body.textContent).toContain(formatDueDate("2026-07-20"));
    });

    it("User clears a due date when editing a todo", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, dueDate: "2026-07-20", listId: 1 }],
        })
        .mockResolvedValueOnce({
          data: [{ id: 10, title: "Buy milk", completed: false, dueDate: null, listId: 1 }],
        });
      todoServices.updateTodo.mockResolvedValue({
        data: { id: 10, title: "Buy milk", completed: false, dueDate: null },
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();
      document.querySelector("[aria-label='Edit todo']").click();
      await flushPromises();
      await setActiveField("Due date", "");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(document.querySelector(".todo-due")).toBeNull();
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const dueDate = yesterday();
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, title: "Buy milk", completed: false, dueDate, listId: 1 }],
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();

      expect(document.querySelector(".todo-due").className).toContain("text-error");
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const dueDate = yesterday();
      todoServices.getTodos.mockResolvedValue({
        data: [{ id: 10, title: "Buy milk", completed: true, dueDate, listId: 1 }],
      });

      await mountDashboard();
      document.querySelector("[aria-label='View items for Groceries']").click();
      await flushPromises();

      expect(document.querySelector(".todo-due").className).not.toContain("text-error");
    });
  });
});
