import api from "./api";

export const orderService = {
  checkout: (checkoutData) =>
    api.post("/orders/checkout", checkoutData).then((res) => res.data),

  getMyOrders: () => api.get("/orders/my-orders").then((res) => res.data),

  getOrderDetails: (orderId) =>
    api.get(`/orders/${orderId}`).then((res) => res.data),
};
