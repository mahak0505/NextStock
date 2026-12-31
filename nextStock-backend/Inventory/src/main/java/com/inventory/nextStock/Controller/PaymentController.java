
package com.inventory.nextStock.Controller;

import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.Services.PaymentService;
import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.dto.CreatePaymentRequest;
import com.inventory.nextStock.dto.PaymentOrderResponse;
import com.inventory.nextStock.dto.VerifyPaymentRequest;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final UserRepository userRepository;

    public PaymentController(
            PaymentService paymentService,
            UserRepository userRepository) {
        this.paymentService = paymentService;
        this.userRepository = userRepository;
    }

    private Integer getCurrentUserId(UserDetails userDetails) {

        User user = userRepository
                .findByEmail(userDetails.getUsername())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        return user.getUser_id();
    }

    @PostMapping("/create-order")
    public ResponseEntity<PaymentOrderResponse> createPaymentOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CreatePaymentRequest request) {

        Integer userId = getCurrentUserId(userDetails);

        return ResponseEntity.ok(
                paymentService.createRazorpayOrder(userId, request));
    }

    @PostMapping("/verify")
    public ResponseEntity<String> verifyPayment(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody VerifyPaymentRequest request) {

        Integer userId = getCurrentUserId(userDetails);

        return ResponseEntity.ok(
                paymentService.verifyPayment(userId, request));
    }
}
