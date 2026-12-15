package com.subwatch.forecasting.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SubscriptionItem(
        String id,
        @NotBlank(message = "Subscription name is required")
        String name,
        @NotBlank(message = "Category is required")
        String category,
        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.0", inclusive = true, message = "Price must be zero or positive")
        BigDecimal price,
        @NotBlank(message = "Billing cycle is required")
        @Pattern(regexp = "(?i)^(monthly|yearly)$", message = "Billing cycle must be monthly or yearly")
        String billingCycle,
        LocalDate startDate,
        LocalDate renewalDate,
        @NotBlank(message = "Status is required")
        @Pattern(regexp = "(?i)^(active|paused|cancelled)$", message = "Status must be active, paused, or cancelled")
        String status
) {
}
