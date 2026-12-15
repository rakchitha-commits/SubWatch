package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record YearlyForecastResponse(
        LocalDate referenceDate,
        BigDecimal yearlyCost,
        BigDecimal monthlyCost,
        int activeCount,
        int monthlyPlanCount,
        int yearlyPlanCount
) {
}
