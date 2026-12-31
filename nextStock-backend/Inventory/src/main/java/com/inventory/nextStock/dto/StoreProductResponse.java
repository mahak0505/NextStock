
package com.inventory.nextStock.dto;

import com.inventory.nextStock.Entity.Product;
import java.math.BigDecimal;

public class StoreProductResponse {

    private Integer productId;
    private String productName;
    private String sku;
    private BigDecimal sellingPrice;
    private Integer availableStock;
    private Integer categoryId;
    private String categoryName;

    public StoreProductResponse(Product product, Integer availableStock) {
        this.productId = product.getProduct_id();
        this.productName = product.getProduct_name();
        this.sku = product.getSku();
        this.sellingPrice = product.getSelling_price();
        this.availableStock = availableStock;

        if (product.getCategory() != null) {
            this.categoryId = product.getCategory().getCategory_id();
            this.categoryName = product.getCategory().getCategory_name();
        }
    }

    public Integer getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public String getSku() {
        return sku;
    }

    public BigDecimal getSellingPrice() {
        return sellingPrice;
    }

    public Integer getAvailableStock() {
        return availableStock;
    }

    public Integer getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }
}
