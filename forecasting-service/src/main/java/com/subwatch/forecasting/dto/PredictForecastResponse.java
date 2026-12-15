package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PredictForecastResponse(
        int months,
        LocalDate referenceDate,
        int activeCount,
        BigDecimal monthlyCost,
        BigDecimal yearlyCost,
        BigDecimal totalProjectedCost,
        BigDecimal amortizedCost,
        List<MonthBreakdownItem> breakdown,
        List<CategoryBreakdownItem> categoryBreakdown
) {
}
