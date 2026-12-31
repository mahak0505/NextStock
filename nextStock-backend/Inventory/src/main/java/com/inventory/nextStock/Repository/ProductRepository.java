
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {

    @Query("""
        SELECT p
        FROM Product p
        WHERE p.selling_price IS NOT NULL
        ORDER BY p.product_name ASC
    """)
    List<Product> findStoreProducts();
}
