
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InventoryRepository
        extends JpaRepository<Inventory, Integer> {

    @Query("SELECT i FROM Inventory i WHERE i.product.product_id = :productId")
    Optional<Inventory> findByProductId(
            @Param("productId") Integer productId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i WHERE i.product.product_id = :productId")
    Optional<Inventory> findByProductIdForUpdate(
            @Param("productId") Integer productId
    );
}
