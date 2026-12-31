
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.*;
import com.inventory.nextStock.Repository.*;
import com.inventory.nextStock.dto.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import com.inventory.nextStock.exception.ResourceNotFoundException;
@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CustomerRepository customerRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    public OrderService(OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        CustomerRepository customerRepository,
                        CartRepository cartRepository,
                        CartItemRepository cartItemRepository,
                        InventoryRepository inventoryRepository,
                        UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.customerRepository = customerRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public OrderResponse createOrder(Integer userId, CheckoutRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Customer customer = customerRepository.findCustomerByUserId(userId)
                .orElseGet(() -> {
                    Customer newCustomer = new Customer();
                    newCustomer.setUser(user);
                    newCustomer.setFull_name(user.getName());
                    newCustomer.setEmail(user.getEmail());
                    return customerRepository.save(newCustomer);
                });

        if (!Boolean.TRUE.equals(customer.getIs_active())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Customer account is inactive");
        }

        Cart cart = cartRepository.findCartByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Cart is empty"));

        List<CartItem> cartItems =
                cartItemRepository.findItemsByCartId(cart.getCart_id());

        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cannot place an order with an empty cart");
        }

        BigDecimal totalAmount = BigDecimal.ZERO;

        // Validate stock and calculate total using database prices.
        for (CartItem cartItem : cartItems) {

            Product product = cartItem.getProduct();

            if (product.getSelling_price() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Product is not available for sale: " + product.getProduct_name());
            }

            Integer availableStock = inventoryRepository
                    .findByProductId(product.getProduct_id())
                    .map(Inventory::getQuantity)
                    .orElse(0);

            if (cartItem.getQuantity() > availableStock) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getProduct_name()
                                + ". Available stock: " + availableStock);
            }

            BigDecimal subtotal = product.getSelling_price()
                    .multiply(BigDecimal.valueOf(cartItem.getQuantity()));

            totalAmount = totalAmount.add(subtotal);
        }

        // Create order with pending payment status.
        Order order = new Order();

        order.setOrder_number("NS-" +
                UUID.randomUUID().toString().replace("-", "").substring(0, 20));

        order.setCustomer(customer);
        order.setStatus("PENDING");
        order.setPayment_status("PENDING");
        order.setTotal_amount(totalAmount);

        order.setShipping_name(request.getShippingName().trim());
        order.setShipping_phone(request.getShippingPhone().trim());
        order.setShipping_address(request.getShippingAddress().trim());
        order.setShipping_city(request.getShippingCity().trim());
        order.setShipping_state(request.getShippingState().trim());
        order.setShipping_postal_code(request.getShippingPostalCode().trim());
        order.setNotes(request.getNotes());

        Order savedOrder = orderRepository.save(order);

        // Save a snapshot of each product's name, SKU and price.
        List<OrderItem> orderItems = new ArrayList<>();

        for (CartItem cartItem : cartItems) {

            Product product = cartItem.getProduct();

            BigDecimal unitPrice = product.getSelling_price();

            BigDecimal subtotal = unitPrice.multiply(
                    BigDecimal.valueOf(cartItem.getQuantity()));

            OrderItem orderItem = new OrderItem();

            orderItem.setOrder(savedOrder);
            orderItem.setProduct(product);
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setUnit_price(unitPrice);
            orderItem.setSubtotal(subtotal);

            orderItems.add(orderItem);
        }

        List<OrderItem> savedItems = orderItemRepository.saveAll(orderItems);

        return buildOrderResponse(savedOrder, savedItems);
    }

    private OrderResponse buildOrderResponse(
            Order order, List<OrderItem> items) {

        List<OrderItemResponse> itemResponses = items.stream()
                .map(item -> new OrderItemResponse(
                        item.getProduct().getProduct_id(),
                        item.getProduct().getProduct_name(),
                        item.getProduct().getSku(),
                        item.getQuantity(),
                        item.getUnit_price(),
                        item.getSubtotal()
                ))
                .toList();

        return new OrderResponse(
                order.getOrder_id(),
                order.getOrder_number(),
                order.getStatus(),
                order.getPayment_status(),
                order.getTotal_amount(),
                order.getCreated_at(),
                itemResponses
        );
    }
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(Integer userId) {

        Customer customer = customerRepository.findCustomerByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        List<Order> orders =
                orderRepository.findOrdersByCustomerId(customer.getCustomer_id());

        return orders.stream()
                .map(this::buildOrderResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderDetails(Integer orderId, Integer userId) {

        Order order = orderRepository.findByOrderIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        return buildOrderResponse(order);
    }

    private OrderResponse buildOrderResponse(Order order) {

        List<OrderItemResponse> items = orderItemRepository
                .findItemsByOrderId(order.getOrder_id())
                .stream()
                .map(item -> new OrderItemResponse(
                        item.getProduct().getProduct_id(),
                        item.getProduct().getProduct_name(),
                        item.getProduct().getSku(),
                        item.getQuantity(),
                        item.getUnit_price(),
                        item.getSubtotal()
                ))
                .toList();

        return new OrderResponse(
                order.getOrder_id(),
                order.getOrder_number(),
                order.getStatus(),
                order.getPayment_status(),
                order.getTotal_amount(),
                order.getCreated_at(),
                items
        );
    }
}
