package com.subwatch.forecasting.dto;

import java.math.BigDecimal;

public record CategoryBreakdownItem(
        String category,
        int count,
        BigDecimal monthlyCost,
        BigDecimal yearlyCost,
        BigDecimal projectedCost,
        BigDecimal percentage
) {
}
