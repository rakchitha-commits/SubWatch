package com.subwatch.forecasting.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record ForecastRequest(
        @NotNull(message = "Subscriptions list is required")
        @Valid
        List<SubscriptionItem> subscriptions,
        LocalDate referenceDate
) {
}
