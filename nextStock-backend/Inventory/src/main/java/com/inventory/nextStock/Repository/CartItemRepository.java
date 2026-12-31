
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Integer> {

    @Query("""
        SELECT ci
        FROM CartItem ci
        WHERE ci.cart.cart_id = :cartId
        ORDER BY ci.cart_item_id ASC
    """)
    List<CartItem> findItemsByCartId(@Param("cartId") Integer cartId);

    @Query("""
        SELECT ci
        FROM CartItem ci
        WHERE ci.cart.cart_id = :cartId
        AND ci.product.product_id = :productId
    """)
    Optional<CartItem> findCartItem(
            @Param("cartId") Integer cartId,
            @Param("productId") Integer productId
    );
}
