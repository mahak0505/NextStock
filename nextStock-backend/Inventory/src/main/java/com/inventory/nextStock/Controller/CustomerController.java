
package com.inventory.nextStock.Controller;

import com.inventory.nextStock.Services.CustomerService;
import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.dto.CustomerProfileResponse;
import com.inventory.nextStock.dto.UpdateCustomerProfileRequest;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;
    private final UserRepository userRepository;

    public CustomerController(CustomerService customerService,
                              UserRepository userRepository) {
        this.customerService = customerService;
        this.userRepository = userRepository;
    }

    private Integer getCurrentUserId(UserDetails userDetails) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return user.getUser_id();
    }

    @GetMapping("/me")
    public CustomerProfileResponse getProfile(
            @AuthenticationPrincipal UserDetails userDetails) {

        return customerService.getProfile(
                getCurrentUserId(userDetails));
    }

    @PutMapping("/me")
    public CustomerProfileResponse updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UpdateCustomerProfileRequest request) {

        return customerService.updateProfile(
                getCurrentUserId(userDetails), request);
    }
}
