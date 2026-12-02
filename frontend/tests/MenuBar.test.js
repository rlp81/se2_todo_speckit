/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

const MenuHarness = {
  components: { MenuBar },
  template: "<v-app><MenuBar /></v-app>",
};

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const sessionUser = {
  userId: 1,
  fName: "Jane",
  lName: "Doe",
  username: "jdoe",
  email: "jdoe@example.com",
  role: "worker",
  token: "token",
};

function clickButton(text) {
  const overlays = [...document.querySelectorAll(".v-overlay--active")];
  const roots = overlays.length ? overlays : [document];
  const button = roots
    .flatMap((root) => [...root.querySelectorAll("button")])
    .find((element) => element.textContent.includes(text));

  if (!button) {
    throw new Error(`Missing button: ${text}`);
  }

  button.click();
}

async function setField(label, value) {
  const overlays = [...document.querySelectorAll(".v-overlay--active")];
  const root = overlays.at(-1) || document;
  const field = [...root.querySelectorAll(".v-field, .v-input")].find((element) =>
    element.textContent.includes(label)
  );
  const input = field?.querySelector("input");

  if (!input) {
    throw new Error(`Missing field: ${label}`);
  }

  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  let wrapper;
  let router;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Utils.setStore("user", sessionUser);
    userServices.getUser.mockResolvedValue({
      data: {
        id: 1,
        fName: "Jane",
        lName: "Doe",
        username: "jdoe",
        email: "jdoe@example.com",
        role: "worker",
      },
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    document.body.innerHTML = "";
  });

  async function mountBar() {
    const mounted = await mountWithPlugins(MenuHarness, { attachTo: document.body });
    wrapper = mounted.wrapper;
    router = mounted.router;
    await flushPromises();
  }

  async function openMenu() {
    document.querySelector("[aria-label='Profile']").click();
    await flushPromises();
  }

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      await mountBar();
      await openMenu();

      expect(document.body.textContent).toContain("Jane Doe");
      expect(document.body.textContent).toContain("jdoe");
      expect(document.body.textContent).toContain("jdoe@example.com");
      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.body.textContent).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();

      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.querySelector("input").value).toBe("Jane");
    });

    it("User cancels the edit profile dialog", async () => {
      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      await setField("First name", "Janet");
      clickButton("Cancel");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
    });

    it("User saves profile changes", async () => {
      userServices.updateUser.mockResolvedValue({
        data: {
          id: 1,
          fName: "Janet",
          lName: "Doe",
          username: "janet",
          email: "janet@example.com",
          role: "worker",
        },
      });

      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      await setField("First name", "Janet");
      await setField("Username", "janet");
      await setField("Email", "janet@example.com");
      clickButton("Save");
      await flushPromises();
      await openMenu();

      expect(userServices.updateUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toMatchObject({
        userId: 1,
        fName: "Janet",
        username: "janet",
        email: "janet@example.com",
        token: "token",
      });
      expect(document.body.textContent).toContain("Janet Doe");
    });

    it("User saves profile with invalid email format", async () => {
      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      await setField("Email", "notanemail");
      clickButton("Save");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Enter a valid email address.");
    });

    it("User saves profile with mismatched passwords", async () => {
      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      await setField("New password", "password123");
      await setField("Confirm password", "different1");
      clickButton("Save");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Passwords do not match.");
    });

    it("User saves profile with a password that is too short", async () => {
      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      await setField("New password", "short");
      await setField("Confirm password", "short");
      clickButton("Save");
      await flushPromises();

      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain("Password must be at least 8 characters.");
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: { status: 400, data: { message: "Username is already taken." } },
      });

      await mountBar();
      await openMenu();
      clickButton("Edit Profile");
      await flushPromises();
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Username is already taken.");
      expect(document.body.textContent).toContain("Edit Profile");
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });

      await mountBar();
      const push = vi.spyOn(router, "push");
      await openMenu();
      const logout = [...document.querySelectorAll(".v-list-item")].find((element) =>
        element.textContent.includes("Log out")
      );
      logout.click();
      await flushPromises();
      await router.isReady();

      expect(authServices.logoutUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
      expect(push).toHaveBeenCalledWith({ name: "login" });
      await push.mock.results[0].value;
      await router.isReady();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      await mountBar();

      const signOut = [...document.querySelectorAll("button")].find((element) =>
        element.textContent.trim() === "Sign out"
      );

      expect(signOut).toBeUndefined();
    });
  });
});
