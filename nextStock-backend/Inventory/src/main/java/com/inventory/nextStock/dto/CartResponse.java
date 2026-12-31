
package com.inventory.nextStock.dto;

import java.math.BigDecimal;
import java.util.List;

public class CartResponse {

    private Integer cartId;
    private List<CartItemResponse> items;
    private Integer totalItems;
    private BigDecimal subtotal;

    public CartResponse(Integer cartId, List<CartItemResponse> items,
                        Integer totalItems, BigDecimal subtotal) {
        this.cartId = cartId;
        this.items = items;
        this.totalItems = totalItems;
        this.subtotal = subtotal;
    }

    public Integer getCartId() { return cartId; }
    public List<CartItemResponse> getItems() { return items; }
    public Integer getTotalItems() { return totalItems; }
    public BigDecimal getSubtotal() { return subtotal; }
}
