
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.*;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;

@Component
public class InventoryAiTools {

    private final ProductService productService;
    private final InventoryService inventoryService;
    private final SaleService saleService;
    private final SaleItemService saleItemService;

    public InventoryAiTools(
            ProductService productService,
            InventoryService inventoryService,
            SaleService saleService,
            SaleItemService saleItemService) {

        this.productService = productService;
        this.inventoryService = inventoryService;
        this.saleService = saleService;
        this.saleItemService = saleItemService;
    }

    @Tool(description = "Get all products in the inventory, including their names, SKUs, prices and minimum stock levels.")
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    @Tool(description = "Find products whose current inventory quantity is less than or equal to their minimum stock level.")
    public List<Map<String, Object>> getLowStockProducts() {

        return inventoryService.getAllInventory()
                .stream()
                .filter(inventory ->
                        inventory.getProduct() != null &&
                                inventory.getQuantity() != null &&
                                inventory.getProduct().getMinimum_stock() != null &&
                                inventory.getQuantity() <=
                                        inventory.getProduct().getMinimum_stock()
                )
                .map(inventory -> {
                    Product product = inventory.getProduct();

                    return Map.<String, Object>of(
                            "productName", product.getProduct_name(),
                            "sku", product.getSku(),
                            "currentQuantity", inventory.getQuantity(),
                            "minimumStock", product.getMinimum_stock()
                    );
                })
                .toList();
    }

    @Tool(description = "Calculate the total revenue generated from all recorded sales.")
    public BigDecimal getTotalRevenue() {

        return saleService.getAllSales()
                .stream()
                .map(Sale::getTotal_amount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Tool(description = "Find the best-selling products based on total quantity sold. Return product names, SKUs and total quantities sold.")
    public List<Map<String, Object>> getBestSellingProducts() {

        Map<Integer, ProductSales> salesMap = new HashMap<>();

        saleItemService.getAllSaleItems().forEach(item -> {

            Product product = item.getProduct();

            if (product == null || item.getQuantity() == null) {
                return;
            }

            Integer productId = product.getProduct_id();

            salesMap.merge(
                    productId,
                    new ProductSales(product, item.getQuantity()),
                    (oldValue, newValue) ->
                            new ProductSales(
                                    oldValue.product(),
                                    oldValue.quantity() + newValue.quantity()
                            )
            );
        });

        return salesMap.values()
                .stream()
                .sorted((a, b) ->
                        Integer.compare(b.quantity(), a.quantity()))
                .map(sales -> Map.<String, Object>of(
                        "productName", sales.product().getProduct_name(),
                        "sku", sales.product().getSku(),
                        "quantitySold", sales.quantity()
                ))
                .toList();
    }

    private record ProductSales(Product product, int quantity) {
    }
}
