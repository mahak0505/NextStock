
package com.inventory.nextStock.Controller;

import com.inventory.nextStock.Services.CartService;
import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.dto.AddCartItemRequest;
import com.inventory.nextStock.dto.UpdateCartItemRequest;
import com.inventory.nextStock.dto.CartResponse;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;
    private final UserRepository userRepository;

    public CartController(CartService cartService,
                          UserRepository userRepository) {
        this.cartService = cartService;
        this.userRepository = userRepository;
    }

    private Integer getCurrentUserId(UserDetails userDetails) {

        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return user.getUser_id();
    }

    @GetMapping
    public CartResponse getCart(
            @AuthenticationPrincipal UserDetails userDetails) {

        return cartService.getCart(getCurrentUserId(userDetails));
    }

    @PostMapping("/items")
    public CartResponse addItem(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody AddCartItemRequest request) {

        return cartService.addItem(
                getCurrentUserId(userDetails),
                request.getProductId(),
                request.getQuantity()
        );
    }

    @PutMapping("/items/{productId}")
    public CartResponse updateItem(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Integer productId,
            @Valid @RequestBody UpdateCartItemRequest request) {

        return cartService.updateItem(
                getCurrentUserId(userDetails),
                productId,
                request.getQuantity()
        );
    }

    @DeleteMapping("/items/{productId}")
    public CartResponse removeItem(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Integer productId) {

        return cartService.removeItem(
                getCurrentUserId(userDetails),
                productId
        );
    }

    @DeleteMapping
    public String clearCart(
            @AuthenticationPrincipal UserDetails userDetails) {

        cartService.clearCart(getCurrentUserId(userDetails));
        return "Cart cleared successfully";
    }
}
