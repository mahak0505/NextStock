import api from "./api";

export const cartService = {
  getCart: () => api.get("/cart").then((res) => res.data),

  addItem: (productId, quantity = 1) =>
    api.post("/cart/items", { productId, quantity }).then((res) => res.data),

  updateItem: (productId, quantity) =>
    api.put(`/cart/items/${productId}`, { quantity }).then((res) => res.data),

  removeItem: (productId) =>
    api.delete(`/cart/items/${productId}`).then((res) => res.data),

  clearCart: () => api.delete("/cart").then((res) => res.data),
};
