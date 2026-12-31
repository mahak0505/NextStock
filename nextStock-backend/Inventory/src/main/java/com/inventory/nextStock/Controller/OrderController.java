
package com.inventory.nextStock.Controller;

import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.Services.OrderService;
import com.inventory.nextStock.dto.CheckoutRequest;
import com.inventory.nextStock.dto.OrderResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final UserRepository userRepository;

    public OrderController(OrderService orderService,
                           UserRepository userRepository) {
        this.orderService = orderService;
        this.userRepository = userRepository;
    }

    private Integer getCurrentUserId(UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return user.getUser_id();
    }

    @PostMapping("/checkout")
    public OrderResponse checkout(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CheckoutRequest request) {

        return orderService.createOrder(
                getCurrentUserId(userDetails), request);
    }
    @GetMapping("/my-orders")
    public java.util.List<OrderResponse> getMyOrders(
            @AuthenticationPrincipal UserDetails userDetails) {

        return orderService.getMyOrders(
                getCurrentUserId(userDetails));
    }

    @GetMapping("/{orderId}")
    public OrderResponse getOrderDetails(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Integer orderId) {

        return orderService.getOrderDetails(
                orderId,
                getCurrentUserId(userDetails));
    }
}
