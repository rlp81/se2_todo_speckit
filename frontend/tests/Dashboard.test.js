/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";
import Dashboard from "../src/views/Dashboard.vue";
import todoServices from "../src/services/todoServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

function clickButton(text) {
  const button = [...document.querySelectorAll("button")].find((element) =>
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
