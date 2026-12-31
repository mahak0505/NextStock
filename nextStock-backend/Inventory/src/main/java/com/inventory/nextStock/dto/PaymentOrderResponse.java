package com.inventory.nextStock.dto;

import java.math.BigDecimal;

public class PaymentOrderResponse {

    private Integer paymentId;
    private Integer orderId;
    private String razorpayOrderId;
    private BigDecimal amount;
    private String currency;
    private String razorpayKeyId;

    public PaymentOrderResponse(
            Integer paymentId,
            Integer orderId,
            String razorpayOrderId,
            BigDecimal amount,
            String currency,
            String razorpayKeyId) {
        this.paymentId = paymentId;
        this.orderId = orderId;
        this.razorpayOrderId = razorpayOrderId;
        this.amount = amount;
        this.currency = currency;
        this.razorpayKeyId = razorpayKeyId;
    }

    public Integer getPaymentId() { return paymentId; }
    public Integer getOrderId() { return orderId; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public BigDecimal getAmount() { return amount; }
    public String getCurrency() { return currency; }
    public String getRazorpayKeyId() { return razorpayKeyId; }
}