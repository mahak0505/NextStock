package com.inventory.nextStock.Repository;

import com.inventory.nextStock.Entity.Cart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CartRepository extends JpaRepository<Cart, Integer> {

    @Query("SELECT c FROM Cart c WHERE c.user.user_id = :userId")
    Optional<Cart> findCartByUserId(@Param("userId") Integer userId);
}