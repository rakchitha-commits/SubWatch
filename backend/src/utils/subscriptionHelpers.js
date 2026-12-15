const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const toUtcDateOnly = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const toIsoDateString = (dateInput) => {
  const d = toUtcDateOnly(dateInput);
  return d.toISOString().slice(0, 10);
};

const addMonthsUtc = (anchor, monthsToAdd) => {
  const targetYear = anchor.getUTCFullYear();
  const targetMonth = anchor.getUTCMonth() + monthsToAdd;
  const day = anchor.getUTCDate();
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(day, lastDayOfTargetMonth)));
};

const addYearsUtc = (anchor, yearsToAdd) => addMonthsUtc(anchor, yearsToAdd * 12);

const stepCycleUtc = (anchor, billingCycle, cycleIndex) =>
  billingCycle === 'yearly' ? addYearsUtc(anchor, cycleIndex) : addMonthsUtc(anchor, cycleIndex);

const getNextRenewalDate = (subscription, referenceDate = new Date()) => {
  const ref = toUtcDateOnly(referenceDate);
  const anchor = toUtcDateOnly(subscription.renewalDate || subscription.startDate || ref);
  let k = 0;
  let candidate = stepCycleUtc(anchor, subscription.billingCycle, k);
  while (candidate < ref) {
    k += 1;
    candidate = stepCycleUtc(anchor, subscription.billingCycle, k);
  }
  return candidate;
};

const getMonthlyEquivalent = (subscription) => {
  const price = Number(subscription.price || 0);
  return subscription.billingCycle === 'yearly' ? price / 12 : price;
};

const getYearlyEquivalent = (subscription) => {
  const price = Number(subscription.price || 0);
  return subscription.billingCycle === 'yearly' ? price : price * 12;
};

module.exports = {
  round2,
  formatINR,
  toUtcDateOnly,
  toIsoDateString,
  addMonthsUtc,
  stepCycleUtc,
  getNextRenewalDate,
  getMonthlyEquivalent,
  getYearlyEquivalent,
};
