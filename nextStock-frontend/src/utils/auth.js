export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function getDefaultRouteForRole(role) {
  if (role === "CUSTOMER") {
    return "/customer";
  }
  if (role === "ADMIN" || role === "INVENTORY_MANAGER") {
    return "/";
  }
  return "/login";
}
