/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";
import Register from "../src/views/Register.vue";
import authServices from "../src/services/authServices.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
    registerUser: vi.fn(),
    logoutUser: vi.fn(),
  },
}));

async function setByLabel(wrapper, label, value) {
  const field = wrapper
    .findAllComponents({ name: "VTextField" })
    .find((item) => item.props("label") === label);
  await field.find("input").setValue(value);
}

async function fillValid(wrapper, overrides = {}) {
  const values = {
    "First name": "Jane",
    "Last name": "Doe",
    Email: "jdoe@example.com",
    Username: "jdoe",
    Password: "password123",
    "Confirm password": "password123",
    ...overrides,
  };

  for (const [label, value] of Object.entries(values)) {
    await setByLabel(wrapper, label, value);
  }
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("US-1.1 — Register an account", () => {
    it("User submits registration with invalid email format", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await fillValid(wrapper, { Email: "notanemail" });
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Enter a valid email address.");
    });

    it("User submits registration with missing username", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await fillValid(wrapper, { Username: "" });
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User submits registration with password too short", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await fillValid(wrapper, { Password: "short", "Confirm password": "short" });
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
    });

    it("User submits registration with mismatched passwords", async () => {
      const { wrapper } = await mountWithPlugins(Register);
      await fillValid(wrapper, { "Confirm password": "different1" });
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.registerUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Passwords do not match.");
    });
  });
});
