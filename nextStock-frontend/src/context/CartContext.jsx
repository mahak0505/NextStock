import { useCallback, useEffect, useMemo, useState } from "react";
import { cartService } from "../services/cartService";
import { getApiErrorMessage } from "../services/storeService";
import { CartContext } from "./useCart";

const EMPTY_CART = {
  cartId: null,
  items: [],
  totalItems: 0,
  subtotal: 0,
};

function normalizeCart(data) {
  return {
    cartId: data?.cartId ?? null,
    items: Array.isArray(data?.items) ? data.items : [],
    totalItems: data?.totalItems ?? 0,
    subtotal: data?.subtotal ?? 0,
  };
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState(null);
  const [error, setError] = useState("");

  const refreshCart = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    setLoading(true);
    setError("");
    try {
      const data = await cartService.getCart();
      const normalized = normalizeCart(data);
      setCart(normalized);
      return normalized;
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your cart."));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let active = true;
    cartService
      .getCart()
      .then((data) => {
        if (active) {
          setCart(normalizeCart(data));
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to load your cart."));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const addToCart = useCallback(async (productId, quantity = 1) => {
    setUpdatingProductId(productId);
    setError("");
    try {
      const data = await cartService.addItem(productId, quantity);
      setCart(normalizeCart(data));
      return { ok: true, data };
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not add item to cart.");
      setError(message);
      return { ok: false, message };
    } finally {
      setUpdatingProductId(null);
    }
  }, []);

  const updateItemQuantity = useCallback(async (productId, quantity) => {
    setUpdatingProductId(productId);
    setError("");
    try {
      const data = await cartService.updateItem(productId, quantity);
      setCart(normalizeCart(data));
      return { ok: true, data };
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not update item quantity.");
      setError(message);
      return { ok: false, message };
    } finally {
      setUpdatingProductId(null);
    }
  }, []);

  const removeItem = useCallback(async (productId) => {
    setUpdatingProductId(productId);
    setError("");
    try {
      const data = await cartService.removeItem(productId);
      setCart(normalizeCart(data));
      return { ok: true, data };
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not remove item.");
      setError(message);
      return { ok: false, message };
    } finally {
      setUpdatingProductId(null);
    }
  }, []);

  const clearCart = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      await cartService.clearCart();
      setCart((prev) => ({ ...EMPTY_CART, cartId: prev.cartId }));
      return { ok: true };
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not clear cart.");
      setError(message);
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      cart,
      loading,
      updatingProductId,
      error,
      setError,
      refreshCart,
      addToCart,
      updateItemQuantity,
      removeItem,
      clearCart,
    }),
    [cart, loading, updatingProductId, error, refreshCart, addToCart, updateItemQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
