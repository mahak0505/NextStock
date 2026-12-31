
package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.Customer;
import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.Repository.CustomerRepository;
import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.dto.CustomerProfileResponse;
import com.inventory.nextStock.dto.UpdateCustomerProfileRequest;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    public CustomerService(CustomerRepository customerRepository,
                           UserRepository userRepository) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CustomerProfileResponse getProfile(Integer userId) {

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

        return buildResponse(customer);
    }

    @Transactional
    public CustomerProfileResponse updateProfile(
            Integer userId,
            UpdateCustomerProfileRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Customer customer = customerRepository.findCustomerByUserId(userId)
                .orElseGet(() -> {
                    Customer newCustomer = new Customer();
                    newCustomer.setUser(user);
                    newCustomer.setFull_name(user.getName());
                    newCustomer.setEmail(user.getEmail());
                    return newCustomer;
                });

        customer.setFull_name(request.getFullName());
        user.setName(request.getFullName());

        if (request.getEmail() != null && !request.getEmail().isBlank()) {

            String newEmail = request.getEmail().trim();

            User existingUser = userRepository.findByEmail(newEmail)
                    .orElse(null);

            if (existingUser != null
                    && !existingUser.getUser_id().equals(userId)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Email is already registered");
            }

            user.setEmail(newEmail);
            customer.setEmail(newEmail);
        }

        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());
        customer.setCity(request.getCity());
        customer.setState(request.getState());
        customer.setPostal_code(request.getPostalCode());

        userRepository.save(user);
        Customer savedCustomer = customerRepository.save(customer);

        return buildResponse(savedCustomer);
    }

    private CustomerProfileResponse buildResponse(Customer customer) {
        return new CustomerProfileResponse(
                customer.getCustomer_id(),
                customer.getFull_name(),
                customer.getEmail(),
                customer.getPhone(),
                customer.getAddress(),
                customer.getCity(),
                customer.getState(),
                customer.getPostal_code()
        );
    }
}
