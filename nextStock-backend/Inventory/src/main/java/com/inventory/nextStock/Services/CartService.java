
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.*;
import com.inventory.nextStock.Repository.*;
import com.inventory.nextStock.dto.CartResponse;
import com.inventory.nextStock.dto.CartItemResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    public CartService(CartRepository cartRepository,
                       CartItemRepository cartItemRepository,
                       ProductRepository productRepository,
                       InventoryRepository inventoryRepository,
                       UserRepository userRepository) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
    }

    private Cart getOrCreateCart(Integer userId) {

        return cartRepository.findCartByUserId(userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.NOT_FOUND, "User not found"));

                    Cart cart = new Cart();
                    cart.setUser(user);

                    return cartRepository.save(cart);
                });
    }

    private Integer getAvailableStock(Integer productId) {
        return inventoryRepository.findByProductId(productId)
                .map(Inventory::getQuantity)
                .orElse(0);
    }

    @Transactional
    public CartResponse getCart(Integer userId) {
        Cart cart = getOrCreateCart(userId);
        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse addItem(Integer userId,
                                Integer productId,
                                Integer quantity) {

        if (quantity == null || quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Quantity must be positive");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        if (product.getSelling_price() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Product is not available for sale");
        }

        Cart cart = getOrCreateCart(userId);

        CartItem item = cartItemRepository
                .findCartItem(cart.getCart_id(), productId)
                .orElse(null);

        int newQuantity = quantity;

        if (item != null) {
            newQuantity += item.getQuantity();
        }

        Integer availableStock = getAvailableStock(productId);

        if (newQuantity > availableStock) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient stock. Available stock: " + availableStock);
        }

        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
        }

        item.setQuantity(newQuantity);
        cartItemRepository.save(item);

        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Integer userId,
                                   Integer productId,
                                   Integer quantity) {

        if (quantity == null || quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Quantity must be positive");
        }

        Cart cart = cartRepository.findCartByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart not found"));

        CartItem item = cartItemRepository
                .findCartItem(cart.getCart_id(), productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        Integer availableStock = getAvailableStock(productId);

        if (quantity > availableStock) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient stock. Available stock: " + availableStock);
        }

        item.setQuantity(quantity);
        cartItemRepository.save(item);

        return buildCartResponse(cart);
    }

    @Transactional
    public CartResponse removeItem(Integer userId, Integer productId) {

        Cart cart = cartRepository.findCartByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart not found"));

        CartItem item = cartItemRepository
                .findCartItem(cart.getCart_id(), productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        cartItemRepository.delete(item);

        return buildCartResponse(cart);
    }

    @Transactional
    public void clearCart(Integer userId) {

        Cart cart = cartRepository.findCartByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart not found"));

        List<CartItem> items =
                cartItemRepository.findItemsByCartId(cart.getCart_id());

        cartItemRepository.deleteAll(items);
    }

    private CartResponse buildCartResponse(Cart cart) {

        List<CartItem> cartItems =
                cartItemRepository.findItemsByCartId(cart.getCart_id());

        List<CartItemResponse> responseItems = cartItems.stream()
                .map(item -> {
                    Product product = item.getProduct();

                    return new CartItemResponse(
                            product.getProduct_id(),
                            product.getProduct_name(),
                            product.getSku(),
                            product.getSelling_price(),
                            item.getQuantity(),
                            getAvailableStock(product.getProduct_id())
                    );
                })
                .toList();

        int totalItems = responseItems.stream()
                .mapToInt(CartItemResponse::getQuantity)
                .sum();

        BigDecimal subtotal = responseItems.stream()
                .map(CartItemResponse::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(
                cart.getCart_id(),
                responseItems,
                totalItems,
                subtotal
        );
    }
}