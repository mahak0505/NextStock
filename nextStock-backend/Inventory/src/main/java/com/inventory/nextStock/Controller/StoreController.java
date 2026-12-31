
package com.inventory.nextStock.Controller;

import com.inventory.nextStock.Services.StoreService;
import com.inventory.nextStock.dto.StoreProductResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/store")
public class StoreController {

    private final StoreService storeService;

    public StoreController(StoreService storeService) {
        this.storeService = storeService;
    }

    @GetMapping("/products")
    public List<StoreProductResponse> getStoreProducts() {
        return storeService.getStoreProducts();
    }
}
