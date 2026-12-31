
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    @Query("""
        SELECT p FROM Payment p
        WHERE p.razorpay_order_id = :razorpayOrderId
    """)
    Optional<Payment> findByRazorpayOrderId(
            @Param("razorpayOrderId") String razorpayOrderId
    );

    @Query("""
        SELECT p FROM Payment p
        WHERE p.razorpay_payment_id = :razorpayPaymentId
    """)
    Optional<Payment> findByRazorpayPaymentId(
            @Param("razorpayPaymentId") String razorpayPaymentId
    );

    @Query("""
        SELECT p FROM Payment p
        WHERE p.order.order_id = :orderId
    """)
    Optional<Payment> findByOrderId(@Param("orderId") Integer orderId);
}
