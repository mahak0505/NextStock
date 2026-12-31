import api from "./api";

export const customerService = {
  getProfile: () => api.get("/customers/me").then((res) => res.data),

  updateProfile: (profileData) =>
    api.put("/customers/me", profileData).then((res) => res.data),
};
