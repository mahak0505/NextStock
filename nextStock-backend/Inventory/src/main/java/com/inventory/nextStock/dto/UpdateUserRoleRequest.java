package com.inventory.nextStock.dto;

import com.inventory.nextStock.Entity.Role;
import jakarta.validation.constraints.NotNull;

/**
 * Dedicated request payload for ADMIN-only role updates.
 */
public class UpdateUserRoleRequest {

    @NotNull(message = "Role is required")
    private Role role;

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }
}
