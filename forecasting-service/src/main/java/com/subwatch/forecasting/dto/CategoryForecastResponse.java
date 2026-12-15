package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CategoryForecastResponse(
        LocalDate referenceDate,
        int activeCount,
        BigDecimal totalMonthlyCost,
        BigDecimal totalYearlyCost,
        List<CategoryBreakdownItem> categories
) {
}
