package com.subwatch.forecasting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ForecastSummaryResponse(
        LocalDate referenceDate,
        int totalCount,
        int activeCount,
        int pausedCount,
        int cancelledCount,
        BigDecimal monthlyCost,
        BigDecimal yearlyCost,
        BigDecimal threeMonthProjected,
        BigDecimal sixMonthProjected,
        BigDecimal twelveMonthProjected,
        int upcomingRenewalsCount,
        List<CategoryBreakdownItem> categoryBreakdown
) {
}
