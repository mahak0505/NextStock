import api from "./api";

/**
 * Extracts a clear, user-friendly error message from an Axios error response.
 */
export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (!err?.response) {
    return "Unable to reach the server. Please check your connection and try again.";
  }

  const { status, data } = err.response;

  if (typeof data === "string" && data.trim()) {
    return data;
  }

  if (data?.errors && typeof data.errors === "object") {
    const firstErrors = Object.values(data.errors).filter(Boolean);
    if (firstErrors.length > 0) {
      return firstErrors.join(", ");
    }
  }

  const serverMessage = data?.message || data?.detail || data?.error;
  if (serverMessage && serverMessage !== "An unexpected error occurred") {
    return serverMessage;
  }

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return "You do not have permission to perform this action.";
  }
  if (status === 404) {
    return "The requested resource could not be found.";
  }
  if (status === 409) {
    return "This conflicts with existing data. Please review and try again.";
  }
  if (status === 503) {
    return "The service is temporarily unavailable. Please try again shortly.";
  }

  return serverMessage || err?.message || fallback;
}

export const storeApi = {
  getProducts: () => api.get("/store/products").then((res) => res.data),
};
