
package com.inventory.nextStock.Entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer order_id;

    @Column(name = "order_number", nullable = false, unique = true, length = 40)
    private String order_number;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "sale_id", unique = true)
    private Integer sale_id;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "payment_status", nullable = false, length = 30)
    private String payment_status;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal total_amount;

    @Column(name = "shipping_name", nullable = false, length = 100)
    private String shipping_name;

    @Column(name = "shipping_phone", nullable = false, length = 20)
    private String shipping_phone;

    @Column(name = "shipping_address", nullable = false, length = 255)
    private String shipping_address;

    @Column(name = "shipping_city", nullable = false, length = 100)
    private String shipping_city;

    @Column(name = "shipping_state", nullable = false, length = 100)
    private String shipping_state;

    @Column(name = "shipping_postal_code", nullable = false, length = 20)
    private String shipping_postal_code;

    @Column(length = 255)
    private String notes;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime created_at;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updated_at;

    public Order() {}

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        created_at = now;
        updated_at = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updated_at = LocalDateTime.now();
    }

    public Integer getOrder_id() { return order_id; }
    public void setOrder_id(Integer order_id) { this.order_id = order_id; }

    public String getOrder_number() { return order_number; }
    public void setOrder_number(String order_number) { this.order_number = order_number; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public Integer getSale_id() { return sale_id; }
    public void setSale_id(Integer sale_id) { this.sale_id = sale_id; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPayment_status() { return payment_status; }
    public void setPayment_status(String payment_status) { this.payment_status = payment_status; }

    public BigDecimal getTotal_amount() { return total_amount; }
    public void setTotal_amount(BigDecimal total_amount) { this.total_amount = total_amount; }

    public String getShipping_name() { return shipping_name; }
    public void setShipping_name(String shipping_name) { this.shipping_name = shipping_name; }

    public String getShipping_phone() { return shipping_phone; }
    public void setShipping_phone(String shipping_phone) { this.shipping_phone = shipping_phone; }

    public String getShipping_address() { return shipping_address; }
    public void setShipping_address(String shipping_address) { this.shipping_address = shipping_address; }

    public String getShipping_city() { return shipping_city; }
    public void setShipping_city(String shipping_city) { this.shipping_city = shipping_city; }

    public String getShipping_state() { return shipping_state; }
    public void setShipping_state(String shipping_state) { this.shipping_state = shipping_state; }

    public String getShipping_postal_code() { return shipping_postal_code; }
    public void setShipping_postal_code(String shipping_postal_code) { this.shipping_postal_code = shipping_postal_code; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getCreated_at() { return created_at; }
    public LocalDateTime getUpdated_at() { return updated_at; }
}
