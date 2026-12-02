import apiClient from "./services.js";

const authServices = {
  registerUser(payload) {
    return apiClient.post("register", payload);
  },

  loginUser(payload) {
    return apiClient.post("login", payload);
  },

  logoutUser() {
    return apiClient.post("logout");
  },
};

export default authServices;
