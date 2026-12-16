package com.inventory.nextStock.dto;

import com.inventory.nextStock.Entity.Role;
import com.inventory.nextStock.Entity.User;

/**
 * Minimal non-sensitive staff summary used by Sales.jsx operator selectors.
 * Uses user_id to stay compatible with existing frontend expectations.
 */
public class UserSummaryDto {

    private Integer user_id;
    private String name;
    private Role role;

    public UserSummaryDto() {
    }

    public UserSummaryDto(Integer user_id, String name, Role role) {
        this.user_id = user_id;
        this.name = name;
        this.role = role;
    }

    public static UserSummaryDto from(User user) {
        return new UserSummaryDto(
                user.getUser_id(),
                user.getName(),
                user.getRole()
        );
    }

    public Integer getUser_id() {
        return user_id;
    }

    public void setUser_id(Integer user_id) {
        this.user_id = user_id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }
}
