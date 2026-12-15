package com.subwatch.forecasting.controller;

import com.subwatch.forecasting.dto.*;
import com.subwatch.forecasting.service.ForecastService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/forecast")
@Validated
public class ForecastController {

    private final ForecastService forecastService;

    public ForecastController(ForecastService forecastService) {
        this.forecastService = forecastService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "forecasting-service",
                "timestamp", Instant.now().toString()
        ));
    }

    @PostMapping("/monthly")
    public ResponseEntity<MonthlyForecastResponse> monthly(@Valid @RequestBody ForecastRequest request) {
        return ResponseEntity.ok(forecastService.calculateMonthly(request));
    }

    @PostMapping("/yearly")
    public ResponseEntity<YearlyForecastResponse> yearly(@Valid @RequestBody ForecastRequest request) {
        return ResponseEntity.ok(forecastService.calculateYearly(request));
    }

    @PostMapping("/predict/{months}")
    public ResponseEntity<PredictForecastResponse> predict(
            @PathVariable @Min(1) @Max(60) int months,
            @Valid @RequestBody ForecastRequest request
    ) {
        return ResponseEntity.ok(forecastService.predict(request, months));
    }

    @PostMapping("/category")
    public ResponseEntity<CategoryForecastResponse> category(@Valid @RequestBody ForecastRequest request) {
        return ResponseEntity.ok(forecastService.calculateByCategory(request));
    }

    @PostMapping("/summary")
    public ResponseEntity<ForecastSummaryResponse> summary(@Valid @RequestBody ForecastRequest request) {
        return ResponseEntity.ok(forecastService.calculateSummary(request));
    }
}
