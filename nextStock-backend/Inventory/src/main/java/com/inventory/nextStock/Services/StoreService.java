
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.Product;
import com.inventory.nextStock.Repository.ProductRepository;
import com.inventory.nextStock.Repository.InventoryRepository;
import com.inventory.nextStock.dto.StoreProductResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StoreService {

    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;

    public StoreService(ProductRepository productRepository,
                        InventoryRepository inventoryRepository) {
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional(readOnly = true)
    public List<StoreProductResponse> getStoreProducts() {

        List<Product> products = productRepository.findStoreProducts();

        return products.stream()
                .map(product -> {
                    Integer stock = inventoryRepository
                            .findByProductId(product.getProduct_id())
                            .map(inventory -> inventory.getQuantity())
                            .orElse(0);

                    return new StoreProductResponse(product, stock);
                })
                .toList();
    }
}
