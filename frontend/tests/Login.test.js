/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import { vi } from "vitest";
import Login from "../src/views/Login.vue";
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

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: { data: { message: "Invalid username or password." }, status: 401 },
      });

      const { wrapper } = await mountWithPlugins(Login);
      await setByLabel(wrapper, "Username", "jdoe");
      await setByLabel(wrapper, "Password", "wrong-password");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.loginUser).toHaveBeenCalled();
      expect(wrapper.text()).toContain("Invalid username or password.");
      expect(wrapper.find(".v-alert").exists()).toBe(true);
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountWithPlugins(Login);
      await setByLabel(wrapper, "Password", "password123");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Username is required.");
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountWithPlugins(Login);
      await setByLabel(wrapper, "Username", "jdoe");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(authServices.loginUser).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Password is required.");
    });
  });
});
