package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MonthlyForecastResponse(
        LocalDate referenceDate,
        BigDecimal monthlyCost,
        int activeCount,
        int monthlyPlanCount,
        int yearlyPlanCount
) {
}
