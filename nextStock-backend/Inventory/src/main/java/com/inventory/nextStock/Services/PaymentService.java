
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.*;
import com.inventory.nextStock.Repository.*;
import com.inventory.nextStock.config.RazorpayConfig;
import com.inventory.nextStock.dto.CreatePaymentRequest;
import com.inventory.nextStock.dto.PaymentOrderResponse;
import com.inventory.nextStock.dto.VerifyPaymentRequest;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;

import jakarta.transaction.Transactional;
import org.json.JSONObject;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.ArrayList;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final InventoryRepository inventoryRepository;
    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final StockTransactionRepository stockTransactionRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final RazorpayConfig razorpayConfig;

    public PaymentService(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            InventoryRepository inventoryRepository,
            SaleRepository saleRepository,
            SaleItemRepository saleItemRepository,
            StockTransactionRepository stockTransactionRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            RazorpayConfig razorpayConfig) {

        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.stockTransactionRepository = stockTransactionRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.razorpayConfig = razorpayConfig;
    }

    // STEP 1: Create Razorpay order
    @Transactional
    public PaymentOrderResponse createRazorpayOrder(
            Integer userId, CreatePaymentRequest request) {

        if (!razorpayConfig.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay is not configured");
        }

        Order order = orderRepository
                .findByOrderIdAndUserId(request.getOrderId(), userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!"PENDING".equals(order.getStatus())
                || !"PENDING".equals(order.getPayment_status())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This order is not eligible for payment");
        }

        // Reuse an existing pending Razorpay order.
        Payment existingPayment = paymentRepository
                .findByOrderId(order.getOrder_id())
                .filter(p -> "PENDING".equals(p.getStatus()))
                .orElse(null);

        if (existingPayment != null) {
            return buildPaymentResponse(existingPayment);
        }

        try {
            RazorpayClient client = new RazorpayClient(
                    razorpayConfig.getKeyId(),
                    razorpayConfig.getKeySecret());

            // Razorpay expects the amount in paise.
            long amountInPaise = order.getTotal_amount()
                    .movePointRight(2)
                    .longValueExact();

            JSONObject options = new JSONObject();
            options.put("amount", amountInPaise);
            options.put("currency", "INR");
            options.put("receipt", order.getOrder_number());

            com.razorpay.Order razorpayOrder =
                    client.orders.create(options);

            Payment payment = new Payment();
            payment.setOrder(order);
            payment.setRazorpay_order_id(
                    razorpayOrder.get("id").toString());
            payment.setAmount(order.getTotal_amount());
            payment.setCurrency("INR");
            payment.setStatus("PENDING");

            Payment savedPayment = paymentRepository.save(payment);

            return buildPaymentResponse(savedPayment);

        } catch (RazorpayException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to create Razorpay order");
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid order amount");
        }
    }

    private PaymentOrderResponse buildPaymentResponse(Payment payment) {

        BigDecimal amountInPaise =
                payment.getAmount().movePointRight(2);

        return new PaymentOrderResponse(
                payment.getPayment_id(),
                payment.getOrder().getOrder_id(),
                payment.getRazorpay_order_id(),
                amountInPaise,
                payment.getCurrency(),
                razorpayConfig.getKeyId()
        );
    }

    // STEP 2: Verify payment and complete the order
    @Transactional
    public String verifyPayment(
            Integer userId, VerifyPaymentRequest request) {

        // Lock the order to prevent simultaneous processing.
        Order order = orderRepository
                .findByIdForUpdate(request.getOrderId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!order.getCustomer().getUser()
                .getUser_id().equals(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Access denied");
        }

        Payment payment = paymentRepository
                .findByRazorpayOrderId(request.getRazorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment record not found"));

        if (!payment.getOrder().getOrder_id()
                .equals(order.getOrder_id())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment does not belong to this order");
        }

        // Idempotency: do not process an already handled payment again.
        if ("SUCCESS".equals(payment.getStatus())
                && request.getRazorpayPaymentId()
                .equals(payment.getRazorpay_payment_id())) {
            return "Payment already processed successfully";
        }

        if ("STOCK_ISSUE".equals(payment.getStatus())
                && request.getRazorpayPaymentId()
                .equals(payment.getRazorpay_payment_id())) {
            return "Payment verified, but the order requires stock review";
        }

        if (!"PENDING".equals(payment.getStatus())
                || !"PENDING".equals(order.getPayment_status())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment cannot be processed in its current state");
        }

        if (!razorpayConfig.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay is not configured");
        }

        // Verify the signature using the backend secret.
        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id",
                    request.getRazorpayOrderId());
            attributes.put("razorpay_payment_id",
                    request.getRazorpayPaymentId());
            attributes.put("razorpay_signature",
                    request.getRazorpaySignature());

            Utils.verifyPaymentSignature(
                    attributes, razorpayConfig.getKeySecret());

        } catch (RazorpayException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Razorpay payment signature");
        }

        // Load the original order items.
        List<OrderItem> orderItems =
                orderItemRepository.findItemsByOrderId(order.getOrder_id());

        if (orderItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Order has no items");
        }

        // Lock inventory in product ID order to reduce deadlock risk.
        orderItems.sort(Comparator.comparing(
                item -> item.getProduct().getProduct_id()));

        List<Inventory> lockedInventories = new ArrayList<>();

        for (OrderItem item : orderItems) {

            Inventory inventory = inventoryRepository
                    .findByProductIdForUpdate(
                            item.getProduct().getProduct_id())
                    .orElse(null);

            if (inventory == null
                    || inventory.getQuantity() == null
                    || inventory.getQuantity() < item.getQuantity()) {

                // Payment was verified, but stock is no longer sufficient.
                payment.setRazorpay_payment_id(
                        request.getRazorpayPaymentId());
                payment.setRazorpay_signature(
                        request.getRazorpaySignature());
                payment.setStatus("STOCK_ISSUE");

                order.setPayment_status("PAID");
                order.setStatus("PAYMENT_REVIEW");

                paymentRepository.save(payment);
                orderRepository.save(order);

                return "Payment verified, but stock is insufficient. "
                        + "Order requires manual review/refund.";
            }

            lockedInventories.add(inventory);
        }

        // Create one Sale for this customer order.
        Sale sale = new Sale();
        sale.setUser(order.getCustomer().getUser());
        sale.setTotal_amount(order.getTotal_amount());

        Sale savedSale = saleRepository.save(sale);

        List<SaleItem> saleItems = new ArrayList<>();

        // Deduct stock, create sale items and stock transactions.
        for (int i = 0; i < orderItems.size(); i++) {

            OrderItem orderItem = orderItems.get(i);
            Inventory inventory = lockedInventories.get(i);

            inventory.setQuantity(
                    inventory.getQuantity() - orderItem.getQuantity());

            inventoryRepository.save(inventory);

            SaleItem saleItem = new SaleItem();
            saleItem.setSale(savedSale);
            saleItem.setProduct(orderItem.getProduct());
            saleItem.setQuantity(orderItem.getQuantity());
            saleItem.setPrice(orderItem.getUnit_price());

            saleItems.add(saleItem);

            StockTransaction transaction = new StockTransaction();
            transaction.setProduct(orderItem.getProduct());
            transaction.setUser(order.getCustomer().getUser());
            transaction.setTransaction_type(TransactionType.SALE);
            transaction.setQuantity(orderItem.getQuantity());
            transaction.setRemarks(
                    "Customer order: " + order.getOrder_number());

            stockTransactionRepository.save(transaction);
        }

        saleItemRepository.saveAll(saleItems);

        // Update order and payment.
        order.setSale_id(savedSale.getSale_id());
        order.setStatus("CONFIRMED");
        order.setPayment_status("PAID");

        payment.setRazorpay_payment_id(
                request.getRazorpayPaymentId());
        payment.setRazorpay_signature(
                request.getRazorpaySignature());
        payment.setStatus("SUCCESS");

        orderRepository.save(order);
        paymentRepository.save(payment);

        // Clear the customer's cart only after successful processing.
        cartRepository.findCartByUserId(userId).ifPresent(cart -> {
            List<CartItem> cartItems =
                    cartItemRepository.findItemsByCartId(cart.getCart_id());

            cartItemRepository.deleteAll(cartItems);
        });

        return "Payment verified and order confirmed successfully";
    }
}
