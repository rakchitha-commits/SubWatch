package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RenewalChargeItem(
        String id,
        String name,
        String category,
        String billingCycle,
        BigDecimal price,
        LocalDate renewalDate
) {
}
