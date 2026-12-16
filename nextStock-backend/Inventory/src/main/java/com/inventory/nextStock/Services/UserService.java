package com.inventory.nextStock.Services;

import com.inventory.nextStock.Entity.Role;
import com.inventory.nextStock.Entity.User;
import com.inventory.nextStock.Repository.UserRepository;
import com.inventory.nextStock.dto.CreateUserRequest;
import com.inventory.nextStock.dto.UpdateUserRequest;
import com.inventory.nextStock.dto.UserResponse;
import com.inventory.nextStock.dto.UserSummaryDto;
import com.inventory.nextStock.exception.BadRequestException;
import com.inventory.nextStock.exception.ConflictException;
import com.inventory.nextStock.exception.ResourceNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private static final List<Role> OPERATOR_ROLES = List.of(Role.ADMIN, Role.INVENTORY_MANAGER);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> getOperators() {
        return userRepository.findByRoleIn(OPERATOR_ROLES)
                .stream()
                .map(UserSummaryDto::from)
                .toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        String trimmedEmail = request.getEmail().trim();
        if (userRepository.findByEmail(trimmedEmail).isPresent()) {
            throw new ConflictException("Email is already registered");
        }
        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(trimmedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUser(Integer id, UpdateUserRequest request) {
        User user = userRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String trimmedEmail = request.getEmail().trim();
        if (!user.getEmail().equalsIgnoreCase(trimmedEmail)
                && userRepository.findByEmail(trimmedEmail).isPresent()) {
            throw new ConflictException("Email is already registered");
        }

        user.setName(request.getName().trim());
        user.setEmail(trimmedEmail);

        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            if (request.getPassword().isBlank()
                    || request.getPassword().length() < 8
                    || request.getPassword().length() > 100) {
                throw new BadRequestException("Password must be between 8 and 100 characters");
            }
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserRole(Integer id, Role newRole) {
        // Lock all ADMIN rows in deterministic order first to serialize concurrent demotions without deadlocks.
        List<User> admins = userRepository.findAllByRoleForUpdate(Role.ADMIN);

        User user = admins.stream()
                .filter(admin -> admin.getUser_id().equals(id))
                .findFirst()
                .orElseGet(() -> userRepository.findByIdForUpdate(id)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found")));

        if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN && admins.size() <= 1) {
            throw new ConflictException("Cannot demote the last ADMIN user");
        }

        user.setRole(newRole);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Integer id, String actorEmail) {
        List<User> admins = userRepository.findAllByRoleForUpdate(Role.ADMIN);

        User user = admins.stream()
                .filter(admin -> admin.getUser_id().equals(id))
                .findFirst()
                .orElseGet(() -> userRepository.findByIdForUpdate(id)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found")));

        if (actorEmail != null && actorEmail.equalsIgnoreCase(user.getEmail())) {
            throw new ConflictException("You cannot delete your own account");
        }

        if (user.getRole() == Role.ADMIN && admins.size() <= 1) {
            throw new ConflictException("Cannot delete the last ADMIN user");
        }

        try {
            userRepository.delete(user);
            userRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Cannot delete user with existing activity records");
        }
    }
}
