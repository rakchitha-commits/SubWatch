package com.subwatch.forecasting.service;

import com.subwatch.forecasting.dto.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ForecastService {

    private static final BigDecimal TWELVE = BigDecimal.valueOf(12);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final DateTimeFormatter MONTH_LABEL_FMT = DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    public MonthlyForecastResponse calculateMonthly(ForecastRequest request) {
        LocalDate refDate = resolveReferenceDate(request.referenceDate());
        List<SubscriptionItem> active = filterActive(request.subscriptions());

        int monthlyPlanCount = 0;
        int yearlyPlanCount = 0;
        BigDecimal monthlySum = BigDecimal.ZERO;
        BigDecimal yearlySum = BigDecimal.ZERO;

        for (SubscriptionItem item : active) {
            if (isYearly(item.billingCycle())) {
                yearlyPlanCount++;
                yearlySum = yearlySum.add(item.price());
            } else {
                monthlyPlanCount++;
                monthlySum = monthlySum.add(item.price());
            }
        }

        BigDecimal monthlyCost = computeMonthlyEquivalent(monthlySum, yearlySum);
        return new MonthlyForecastResponse(
                refDate,
                monthlyCost,
                active.size(),
                monthlyPlanCount,
                yearlyPlanCount
        );
    }

    public YearlyForecastResponse calculateYearly(ForecastRequest request) {
        LocalDate refDate = resolveReferenceDate(request.referenceDate());
        List<SubscriptionItem> active = filterActive(request.subscriptions());

        int monthlyPlanCount = 0;
        int yearlyPlanCount = 0;
        BigDecimal monthlySum = BigDecimal.ZERO;
        BigDecimal yearlySum = BigDecimal.ZERO;

        for (SubscriptionItem item : active) {
            if (isYearly(item.billingCycle())) {
                yearlyPlanCount++;
                yearlySum = yearlySum.add(item.price());
            } else {
                monthlyPlanCount++;
                monthlySum = monthlySum.add(item.price());
            }
        }

        BigDecimal monthlyCost = computeMonthlyEquivalent(monthlySum, yearlySum);
        BigDecimal yearlyCost = computeYearlyEquivalent(monthlySum, yearlySum);
        return new YearlyForecastResponse(
                refDate,
                yearlyCost,
                monthlyCost,
                active.size(),
                monthlyPlanCount,
                yearlyPlanCount
        );
    }

    public PredictForecastResponse predict(ForecastRequest request, int months) {
        if (months < 1 || months > 60) {
            throw new IllegalArgumentException("Prediction horizon must be between 1 and 60 months");
        }

        LocalDate refDate = resolveReferenceDate(request.referenceDate());
        List<SubscriptionItem> active = filterActive(request.subscriptions());

        BigDecimal monthlySum = BigDecimal.ZERO;
        BigDecimal yearlySum = BigDecimal.ZERO;
        for (SubscriptionItem item : active) {
            if (isYearly(item.billingCycle())) {
                yearlySum = yearlySum.add(item.price());
            } else {
                monthlySum = monthlySum.add(item.price());
            }
        }

        BigDecimal monthlyCost = computeMonthlyEquivalent(monthlySum, yearlySum);
        BigDecimal yearlyCost = computeYearlyEquivalent(monthlySum, yearlySum);
        BigDecimal amortizedTotal = monthlyCost.multiply(BigDecimal.valueOf(months)).setScale(2, RoundingMode.HALF_UP);

        LocalDate[] bucketStarts = new LocalDate[months];
        LocalDate[] bucketEnds = new LocalDate[months];
        BigDecimal[] bucketProjected = new BigDecimal[months];
        List<List<RenewalChargeItem>> bucketItems = new ArrayList<>(months);

        for (int i = 0; i < months; i++) {
            bucketStarts[i] = refDate.plusMonths(i);
            bucketEnds[i] = refDate.plusMonths(i + 1L);
            bucketProjected[i] = BigDecimal.ZERO;
            bucketItems.add(new ArrayList<>());
        }

        LocalDate windowEnd = bucketEnds[months - 1];
        Map<String, BigDecimal> categoryProjectedMap = new LinkedHashMap<>();

        for (SubscriptionItem item : active) {
            LocalDate anchor = resolveAnchorDate(item, refDate);
            boolean yearly = isYearly(item.billingCycle());
            long cycle = findFirstCycleOnOrAfter(anchor, yearly, refDate);

            while (true) {
                LocalDate renewal = stepCycle(anchor, yearly, cycle);
                if (!renewal.isBefore(windowEnd)) {
                    break;
                }
                int bucketIdx = findBucketIndex(bucketStarts, bucketEnds, renewal);
                if (bucketIdx >= 0) {
                    BigDecimal itemPrice = item.price().setScale(2, RoundingMode.HALF_UP);
                    bucketProjected[bucketIdx] = bucketProjected[bucketIdx].add(itemPrice);
                    bucketItems.get(bucketIdx).add(new RenewalChargeItem(
                            item.id(),
                            item.name(),
                            item.category(),
                            item.billingCycle().toLowerCase(Locale.ENGLISH),
                            itemPrice,
                            renewal
                    ));
                    categoryProjectedMap.merge(item.category(), itemPrice, BigDecimal::add);
                }
                cycle++;
            }
        }

        BigDecimal totalProjected = BigDecimal.ZERO;
        List<MonthBreakdownItem> breakdown = new ArrayList<>(months);
        for (int i = 0; i < months; i++) {
            BigDecimal proj = bucketProjected[i].setScale(2, RoundingMode.HALF_UP);
            totalProjected = totalProjected.add(proj);
            List<RenewalChargeItem> charges = bucketItems.get(i);
            charges.sort(Comparator.comparing(RenewalChargeItem::renewalDate).thenComparing(RenewalChargeItem::name));
            breakdown.add(new MonthBreakdownItem(
                    i + 1,
                    YearMonth.from(bucketStarts[i]).toString(),
                    bucketStarts[i].format(MONTH_LABEL_FMT),
                    bucketStarts[i],
                    bucketEnds[i].minusDays(1),
                    proj,
                    monthlyCost,
                    charges.size(),
                    charges
            ));
        }

        List<CategoryBreakdownItem> categories = buildCategoryBreakdown(active, monthlyCost, categoryProjectedMap);

        return new PredictForecastResponse(
                months,
                refDate,
                active.size(),
                monthlyCost,
                yearlyCost,
                totalProjected.setScale(2, RoundingMode.HALF_UP),
                amortizedTotal,
                breakdown,
                categories
        );
    }

    public CategoryForecastResponse calculateByCategory(ForecastRequest request) {
        LocalDate refDate = resolveReferenceDate(request.referenceDate());
        List<SubscriptionItem> active = filterActive(request.subscriptions());

        BigDecimal monthlySum = BigDecimal.ZERO;
        BigDecimal yearlySum = BigDecimal.ZERO;
        for (SubscriptionItem item : active) {
            if (isYearly(item.billingCycle())) {
                yearlySum = yearlySum.add(item.price());
            } else {
                monthlySum = monthlySum.add(item.price());
            }
        }

        BigDecimal totalMonthly = computeMonthlyEquivalent(monthlySum, yearlySum);
        BigDecimal totalYearly = computeYearlyEquivalent(monthlySum, yearlySum);

        PredictForecastResponse twelveMonth = predict(request, 12);
        return new CategoryForecastResponse(
                refDate,
                active.size(),
                totalMonthly,
                totalYearly,
                twelveMonth.categoryBreakdown()
        );
    }

    public ForecastSummaryResponse calculateSummary(ForecastRequest request) {
        LocalDate refDate = resolveReferenceDate(request.referenceDate());
        List<SubscriptionItem> all = request.subscriptions();

        int activeCount = 0;
        int pausedCount = 0;
        int cancelledCount = 0;

        for (SubscriptionItem item : all) {
            String status = item.status() == null ? "" : item.status().trim().toLowerCase(Locale.ENGLISH);
            switch (status) {
                case "active" -> activeCount++;
                case "paused" -> pausedCount++;
                case "cancelled" -> cancelledCount++;
                default -> { }
            }
        }

        PredictForecastResponse threeMonth = predict(request, 3);
        PredictForecastResponse sixMonth = predict(request, 6);
        PredictForecastResponse twelveMonth = predict(request, 12);

        LocalDate thirtyDaysOut = refDate.plusDays(30);
        int upcomingCount = 0;
        for (SubscriptionItem item : filterActive(all)) {
            LocalDate anchor = resolveAnchorDate(item, refDate);
            long cycle = findFirstCycleOnOrAfter(anchor, isYearly(item.billingCycle()), refDate);
            LocalDate nextRenewal = stepCycle(anchor, isYearly(item.billingCycle()), cycle);
            if (!nextRenewal.isAfter(thirtyDaysOut)) {
                upcomingCount++;
            }
        }

        return new ForecastSummaryResponse(
                refDate,
                all.size(),
                activeCount,
                pausedCount,
                cancelledCount,
                twelveMonth.monthlyCost(),
                twelveMonth.yearlyCost(),
                threeMonth.totalProjectedCost(),
                sixMonth.totalProjectedCost(),
                twelveMonth.totalProjectedCost(),
                upcomingCount,
                twelveMonth.categoryBreakdown()
        );
    }

    private List<CategoryBreakdownItem> buildCategoryBreakdown(
            List<SubscriptionItem> active,
            BigDecimal totalMonthlyCost,
            Map<String, BigDecimal> categoryProjectedMap
    ) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        Map<String, BigDecimal> monthlySums = new LinkedHashMap<>();
        Map<String, BigDecimal> yearlySums = new LinkedHashMap<>();

        for (SubscriptionItem item : active) {
            String cat = item.category();
            counts.merge(cat, 1, Integer::sum);
            if (isYearly(item.billingCycle())) {
                yearlySums.merge(cat, item.price(), BigDecimal::add);
                monthlySums.putIfAbsent(cat, BigDecimal.ZERO);
            } else {
                monthlySums.merge(cat, item.price(), BigDecimal::add);
                yearlySums.putIfAbsent(cat, BigDecimal.ZERO);
            }
        }

        List<CategoryBreakdownItem> result = new ArrayList<>();
        for (String cat : counts.keySet()) {
            BigDecimal mSum = monthlySums.getOrDefault(cat, BigDecimal.ZERO);
            BigDecimal ySum = yearlySums.getOrDefault(cat, BigDecimal.ZERO);
            BigDecimal catMonthly = computeMonthlyEquivalent(mSum, ySum);
            BigDecimal catYearly = computeYearlyEquivalent(mSum, ySum);
            BigDecimal catProjected = categoryProjectedMap.getOrDefault(cat, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);

            BigDecimal percentage = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            if (totalMonthlyCost.compareTo(BigDecimal.ZERO) > 0) {
                percentage = catMonthly
                        .multiply(HUNDRED)
                        .divide(totalMonthlyCost, 2, RoundingMode.HALF_UP);
            }

            result.add(new CategoryBreakdownItem(
                    cat,
                    counts.get(cat),
                    catMonthly,
                    catYearly,
                    catProjected,
                    percentage
            ));
        }

        result.sort(Comparator.comparing(CategoryBreakdownItem::monthlyCost).reversed()
                .thenComparing(CategoryBreakdownItem::category));
        return result;
    }

    private List<SubscriptionItem> filterActive(List<SubscriptionItem> subscriptions) {
        if (subscriptions == null) {
            return List.of();
        }
        return subscriptions.stream()
                .filter(s -> s != null && "active".equalsIgnoreCase(s.status()))
                .toList();
    }

    private LocalDate resolveReferenceDate(LocalDate referenceDate) {
        return referenceDate != null ? referenceDate : LocalDate.now();
    }

    private LocalDate resolveAnchorDate(SubscriptionItem item, LocalDate refDate) {
        if (item.renewalDate() != null) {
            return item.renewalDate();
        }
        if (item.startDate() != null) {
            return item.startDate();
        }
        return refDate;
    }

    private boolean isYearly(String billingCycle) {
        return "yearly".equalsIgnoreCase(billingCycle);
    }

    private long findFirstCycleOnOrAfter(LocalDate anchor, boolean yearly, LocalDate refDate) {
        long k = 0;
        while (stepCycle(anchor, yearly, k).isBefore(refDate)) {
            k++;
        }
        return k;
    }

    private LocalDate stepCycle(LocalDate anchor, boolean yearly, long cycleCount) {
        return yearly ? anchor.plusYears(cycleCount) : anchor.plusMonths(cycleCount);
    }

    private int findBucketIndex(LocalDate[] starts, LocalDate[] ends, LocalDate date) {
        for (int i = 0; i < starts.length; i++) {
            if (!date.isBefore(starts[i]) && date.isBefore(ends[i])) {
                return i;
            }
        }
        return -1;
    }

    private BigDecimal computeMonthlyEquivalent(BigDecimal monthlySum, BigDecimal yearlySum) {
        BigDecimal yearlyAmortized = yearlySum.divide(TWELVE, 10, RoundingMode.HALF_UP);
        return monthlySum.add(yearlyAmortized).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal computeYearlyEquivalent(BigDecimal monthlySum, BigDecimal yearlySum) {
        return monthlySum.multiply(TWELVE).add(yearlySum).setScale(2, RoundingMode.HALF_UP);
    }
}
