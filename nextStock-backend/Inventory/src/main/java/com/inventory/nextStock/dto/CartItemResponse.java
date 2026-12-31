
package com.inventory.nextStock.dto;

import java.math.BigDecimal;

public class CartItemResponse {

    private Integer productId;
    private String productName;
    private String sku;
    private BigDecimal unitPrice;
    private Integer quantity;
    private BigDecimal lineTotal;
    private Integer availableStock;

    public CartItemResponse(Integer productId, String productName,
                            String sku, BigDecimal unitPrice,
                            Integer quantity, Integer availableStock) {
        this.productId = productId;
        this.productName = productName;
        this.sku = sku;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
        this.availableStock = availableStock;
        this.lineTotal = unitPrice.multiply(BigDecimal.valueOf(quantity));
    }

    public Integer getProductId() { return productId; }
    public String getProductName() { return productName; }
    public String getSku() { return sku; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public Integer getQuantity() { return quantity; }
    public BigDecimal getLineTotal() { return lineTotal; }
    public Integer getAvailableStock() { return availableStock; }
}
