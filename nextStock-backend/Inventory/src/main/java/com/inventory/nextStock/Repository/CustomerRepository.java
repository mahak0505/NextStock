
package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Integer> {

    @Query("SELECT c FROM Customer c WHERE c.user.user_id = :userId")
    Optional<Customer> findCustomerByUserId(@Param("userId") Integer userId);

    boolean existsByEmail(String email);
}
