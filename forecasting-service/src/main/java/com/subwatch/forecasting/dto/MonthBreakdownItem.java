package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record MonthBreakdownItem(
        int monthIndex,
        String month,
        String label,
        LocalDate periodStart,
        LocalDate periodEnd,
        BigDecimal projectedCost,
        BigDecimal amortizedCost,
        int renewalsCount,
        List<RenewalChargeItem> renewingSubscriptions
) {
}
