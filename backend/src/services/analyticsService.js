const {
  round2,
  toUtcDateOnly,
  toIsoDateString,
  addMonthsUtc,
  stepCycleUtc,
  getNextRenewalDate,
  getMonthlyEquivalent,
  getYearlyEquivalent,
} = require('../utils/subscriptionHelpers');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const computeBaseMetrics = (subscriptions, referenceDate = new Date()) => {
  const counts = {
    total: subscriptions.length,
    active: 0,
    paused: 0,
    cancelled: 0,
  };

  const activeSubs = [];
  for (const sub of subscriptions) {
    if (sub.status === 'active') {
      counts.active += 1;
      activeSubs.push(sub);
    } else if (sub.status === 'paused') {
      counts.paused += 1;
    } else if (sub.status === 'cancelled') {
      counts.cancelled += 1;
    }
  }

  let monthlyRaw = 0;
  let yearlyRaw = 0;
  let monthlyPlanCount = 0;
  let monthlyPlansMonthlyTotal = 0;
  let yearlyPlanCount = 0;
  let yearlyPlansYearlyTotal = 0;

  const categoryMap = new Map();

  for (const sub of activeSubs) {
    const mEq = getMonthlyEquivalent(sub);
    const yEq = getYearlyEquivalent(sub);
    monthlyRaw += mEq;
    yearlyRaw += yEq;

    if (sub.billingCycle === 'yearly') {
      yearlyPlanCount += 1;
      yearlyPlansYearlyTotal += Number(sub.price);
    } else {
      monthlyPlanCount += 1;
      monthlyPlansMonthlyTotal += Number(sub.price);
    }

    const existing = categoryMap.get(sub.category) || {
      category: sub.category,
      count: 0,
      monthlySpend: 0,
      yearlySpend: 0,
    };
    existing.count += 1;
    existing.monthlySpend += mEq;
    existing.yearlySpend += yEq;
    categoryMap.set(sub.category, existing);
  }

  const monthlyExpenditure = round2(monthlyRaw);
  const yearlyExpenditure = round2(yearlyRaw);

  const categorySpending = Array.from(categoryMap.values())
    .map((c) => ({
      category: c.category,
      count: c.count,
      monthlySpend: round2(c.monthlySpend),
      yearlySpend: round2(c.yearlySpend),
      percentage: monthlyExpenditure > 0 ? round2((c.monthlySpend / monthlyExpenditure) * 100) : 0,
    }))
    .sort((a, b) => b.monthlySpend - a.monthlySpend || a.category.localeCompare(b.category));

  const today = toUtcDateOnly(referenceDate);
  const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const upcomingRenewals = activeSubs
    .map((sub) => {
      const nextRenewal = getNextRenewalDate(sub, today);
      const daysUntilRenewal = Math.round((nextRenewal - today) / (24 * 60 * 60 * 1000));
      return {
        _id: sub._id,
        name: sub.name,
        category: sub.category,
        price: round2(sub.price),
        billingCycle: sub.billingCycle,
        nextRenewalDate: toIsoDateString(nextRenewal),
        daysUntilRenewal,
      };
    })
    .filter((item) => {
      const d = toUtcDateOnly(item.nextRenewalDate);
      return d >= today && d <= thirtyDaysLater;
    })
    .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal || a.name.localeCompare(b.name));

  const distribution = {
    byBillingCycle: [
      {
        name: 'Monthly Plans',
        type: 'monthly',
        count: monthlyPlanCount,
        monthlyCost: round2(monthlyPlansMonthlyTotal),
        yearlyCost: round2(monthlyPlansMonthlyTotal * 12),
      },
      {
        name: 'Yearly Plans',
        type: 'yearly',
        count: yearlyPlanCount,
        monthlyCost: round2(yearlyPlansYearlyTotal / 12),
        yearlyCost: round2(yearlyPlansYearlyTotal),
      },
    ],
    byStatus: [
      { name: 'Active', status: 'active', count: counts.active },
      { name: 'Paused', status: 'paused', count: counts.paused },
      { name: 'Cancelled', status: 'cancelled', count: counts.cancelled },
    ],
  };

  return {
    counts,
    activeSubs,
    monthlyExpenditure,
    yearlyExpenditure,
    categorySpending,
    upcomingRenewals,
    distribution,
  };
};

const buildTwelveMonthHistory = (subscriptions, referenceDate = new Date()) => {
  const ref = toUtcDateOnly(referenceDate);
  const currentMonthStart = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 1));
  const buckets = [];

  for (let offset = -11; offset <= 0; offset += 1) {
    const start = addMonthsUtc(currentMonthStart, offset);
    const end = addMonthsUtc(currentMonthStart, offset + 1);
    const label = `${MONTH_NAMES[start.getUTCMonth()]} ${start.getUTCFullYear()}`;
    buckets.push({
      month: start.toISOString().slice(0, 7),
      label,
      start,
      end,
      totalSpent: 0,
      monthlyPlansCost: 0,
      yearlyPlansCost: 0,
      chargesCount: 0,
    });
  }

  const windowEnd = buckets[buckets.length - 1].end;

  for (const sub of subscriptions) {
    if (sub.status === 'cancelled') {
      continue;
    }
    const anchor = toUtcDateOnly(sub.startDate || sub.renewalDate || ref);
    const price = Number(sub.price || 0);
    const effectiveEnd = sub.status === 'paused' ? toUtcDateOnly(sub.updatedAt || ref) : windowEnd;

    let k = 0;
    while (true) {
      const chargeDate = stepCycleUtc(anchor, sub.billingCycle, k);
      if (chargeDate >= windowEnd || chargeDate >= effectiveEnd) {
        break;
      }
      for (const bucket of buckets) {
        if (chargeDate >= bucket.start && chargeDate < bucket.end) {
          bucket.totalSpent += price;
          bucket.chargesCount += 1;
          if (sub.billingCycle === 'yearly') {
            bucket.yearlyPlansCost += price;
          } else {
            bucket.monthlyPlansCost += price;
          }
          break;
        }
      }
      k += 1;
    }
  }

  return buckets.map((b) => ({
    month: b.month,
    label: b.label,
    totalSpent: round2(b.totalSpent),
    monthlyPlansCost: round2(b.monthlyPlansCost),
    yearlyPlansCost: round2(b.yearlyPlansCost),
    chargesCount: b.chargesCount,
  }));
};

const getDashboardData = (subscriptions) => {
  const base = computeBaseMetrics(subscriptions);
  const monthlyExpenseGraph = buildTwelveMonthHistory(subscriptions);

  return {
    counts: base.counts,
    monthlyExpenditure: base.monthlyExpenditure,
    yearlyExpenditure: base.yearlyExpenditure,
    upcomingRenewals: base.upcomingRenewals,
    categorySpending: base.categorySpending,
    monthlyExpenseGraph,
    distribution: base.distribution,
  };
};

const getOverviewData = (subscriptions) => {
  const base = computeBaseMetrics(subscriptions);
  const twelveMonthHistory = buildTwelveMonthHistory(subscriptions);

  const topPlans = base.activeSubs
    .map((sub) => ({
      _id: sub._id,
      name: sub.name,
      category: sub.category,
      price: round2(sub.price),
      billingCycle: sub.billingCycle,
      monthlyEquivalent: round2(getMonthlyEquivalent(sub)),
      yearlyEquivalent: round2(getYearlyEquivalent(sub)),
      nextRenewalDate: toIsoDateString(getNextRenewalDate(sub)),
    }))
    .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent || a.name.localeCompare(b.name))
    .slice(0, 5);

  const averageMonthlyPerActive =
    base.counts.active > 0 ? round2(base.monthlyExpenditure / base.counts.active) : 0;

  return {
    summary: {
      ...base.counts,
      monthlyExpenditure: base.monthlyExpenditure,
      yearlyExpenditure: base.yearlyExpenditure,
      averageMonthlyPerActive,
    },
    twelveMonthHistory,
    categoryBreakdown: base.categorySpending,
    billingCycleComparison: base.distribution.byBillingCycle,
    statusDistribution: base.distribution.byStatus,
    topPlans,
  };
};

module.exports = {
  computeBaseMetrics,
  getDashboardData,
  getOverviewData,
};
