
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Integer> {

    @Query("SELECT o FROM Order o WHERE o.order_number = :orderNumber")
    Optional<Order> findByOrderNumber(@Param("orderNumber") String orderNumber);

    @Query("""
        SELECT o FROM Order o
        WHERE o.customer.customer_id = :customerId
        ORDER BY o.created_at DESC
    """)
    List<Order> findOrdersByCustomerId(
            @Param("customerId") Integer customerId
    );

    @Query("""
        SELECT o FROM Order o
        WHERE o.order_id = :orderId
        AND o.customer.user.user_id = :userId
    """)
    Optional<Order> findByOrderIdAndUserId(
            @Param("orderId") Integer orderId,
            @Param("userId") Integer userId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT o FROM Order o
        WHERE o.order_id = :orderId
    """)
    Optional<Order> findByIdForUpdate(
            @Param("orderId") Integer orderId
    );
}
