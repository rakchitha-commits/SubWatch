const OpenAI = require('openai');
const { Subscription, CATEGORIES } = require('../models/Subscription');
const forecastService = require('./forecastService');
const {
  round2,
  formatINR,
  toUtcDateOnly,
  toIsoDateString,
  getNextRenewalDate,
  getMonthlyEquivalent,
  getYearlyEquivalent,
} = require('../utils/subscriptionHelpers');

const DEFAULT_SUGGESTIONS = [
  'What is my monthly spend?',
  'Which renewals are coming up?',
  'What is my most expensive plan?',
  'Predict my 6 month cost',
];

const buildCompactSummary = (subscriptions) => {
  const today = toUtcDateOnly(new Date());
  const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const counts = { total: subscriptions.length, active: 0, paused: 0, cancelled: 0 };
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
  const categoryMap = new Map();

  for (const sub of activeSubs) {
    const mEq = getMonthlyEquivalent(sub);
    const yEq = getYearlyEquivalent(sub);
    monthlyRaw += mEq;
    yearlyRaw += yEq;

    const curr = categoryMap.get(sub.category) || {
      category: sub.category,
      count: 0,
      monthlyCost: 0,
      yearlyCost: 0,
    };
    curr.count += 1;
    curr.monthlyCost += mEq;
    curr.yearlyCost += yEq;
    categoryMap.set(sub.category, curr);
  }

  const top5Plans = activeSubs
    .map((sub) => ({
      name: sub.name,
      category: sub.category,
      price: round2(sub.price),
      billingCycle: sub.billingCycle,
      monthlyEquivalent: round2(getMonthlyEquivalent(sub)),
    }))
    .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent)
    .slice(0, 5);

  const categoryTotals = Array.from(categoryMap.values())
    .map((c) => ({
      category: c.category,
      count: c.count,
      monthlyCost: round2(c.monthlyCost),
      yearlyCost: round2(c.yearlyCost),
    }))
    .sort((a, b) => b.monthlyCost - a.monthlyCost);

  const renewalsDueNext30Days = activeSubs
    .map((sub) => {
      const nextRenewal = getNextRenewalDate(sub, today);
      const daysUntil = Math.round((nextRenewal - today) / (24 * 60 * 60 * 1000));
      return {
        name: sub.name,
        category: sub.category,
        price: round2(sub.price),
        billingCycle: sub.billingCycle,
        renewalDate: toIsoDateString(nextRenewal),
        daysUntil,
      };
    })
    .filter((item) => {
      const d = toUtcDateOnly(item.renewalDate);
      return d >= today && d <= thirtyDaysLater;
    })
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return {
    asOfDate: toIsoDateString(today),
    currency: 'INR',
    countsByStatus: counts,
    monthlyCost: round2(monthlyRaw),
    yearlyCost: round2(yearlyRaw),
    top5Plans,
    categoryTotals,
    renewalsDueNext30Days,
  };
};

const callOpenAI = async (message, summary) => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const client = new OpenAI({
    apiKey,
    timeout: 10000,
  });

  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

  const completion = await client.chat.completions.create({
    model,
    max_tokens: 300,
    temperature: 0.3,
    messages: [
      {
        role: 'system',
        content:
          'You are SubWatch Assistant. Answer ONLY from the provided JSON summary of the user\'s subscriptions. Be short and friendly. Use INR amounts in en-IN format (e.g., ₹1,299.00). If the answer is not in the data, say so clearly and never invent numbers.',
      },
      {
        role: 'user',
        content: `User question: ${message}\n\nSubscription summary JSON:\n${JSON.stringify(summary)}`,
      },
    ],
  });

  const reply = completion.choices?.[0]?.message?.content?.trim();
  return reply || null;
};

const detectForecastMonths = (lowerMsg) => {
  if (/\b(12|twelve)\s*[-]?\s*month|\b1\s*year|\bnext\s*year\b/i.test(lowerMsg)) return 12;
  if (/\b(6|six)\s*[-]?\s*month|\bhalf\s*year\b/i.test(lowerMsg)) return 6;
  if (/\b(3|three)\s*[-]?\s*month|\bquarter\b/i.test(lowerMsg)) return 3;
  if (/(forecast|predict|projection)/i.test(lowerMsg)) return 6;
  return null;
};

const matchLocalIntent = async (message, summary, subscriptions) => {
  const text = message.trim();
  const lower = text.toLowerCase();

  // Greeting
  if (/^(hi|hello|hey|hola|namaste|good\s+(morning|afternoon|evening))\b/i.test(lower)) {
    return {
      reply: `Hello! You currently have ${summary.countsByStatus.active} active subscriptions costing ${formatINR(summary.monthlyCost)}/month. Ask me about your spending, renewals, categories, or forecasts!`,
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  // Help
  if (/\b(help|what can you do|commands|capabilities|options)\b/i.test(lower)) {
    return {
      reply:
        'I can tell you your monthly or yearly spend, upcoming 30-day renewals, most expensive plans, category totals, status counts, 3/6/12-month forecasts, and how to manage subscriptions.',
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  // How to add/edit/delete
  if (/(how\s+(do|can|to)|where\s+(do|can|to)|add|create|edit|update|delete|remove|pause|cancel)\s+.*(sub|subscription|plan)?/i.test(lower) &&
      /(how|add|create|edit|update|delete|remove|where)/i.test(lower)) {
    return {
      reply:
        'Go to the Subscriptions page from the sidebar. Click "+ Add Subscription" to create one, use the Edit button to modify details, change status directly from the table, or click Delete to remove a plan.',
      suggestions: ['Show my subscription counts', 'What is my monthly spend?', 'Which renewals are coming up?'],
    };
  }

  // Forecast (3 / 6 / 12 months via Java service)
  const forecastMonths = detectForecastMonths(lower);
  if (forecastMonths !== null) {
    try {
      const prediction = await forecastService.predictMonths(subscriptions, forecastMonths);
      return {
        reply: `Over the next ${forecastMonths} months, your projected actual charges are ${formatINR(prediction.totalProjectedCost)} (amortized: ${formatINR(prediction.amortizedCost)}) across ${prediction.activeCount} active subscriptions.`,
        suggestions: [
          'Predict my 3 month cost',
          'Predict my 12 month cost',
          'Show category breakdown',
        ],
      };
    } catch (_err) {
      const estimated = round2(summary.monthlyCost * forecastMonths);
      return {
        reply: `The Java forecasting engine is currently offline, so based on your normalized monthly rate of ${formatINR(summary.monthlyCost)}, ${forecastMonths} months is roughly ${formatINR(estimated)}.`,
        suggestions: ['What is my monthly spend?', 'What is my yearly spend?'],
      };
    }
  }

  // Upcoming renewals
  if (/(renew|upcoming|due|expir|next\s*30|soon)/i.test(lower)) {
    if (summary.renewalsDueNext30Days.length === 0) {
      return {
        reply: 'You have no active subscriptions renewing in the next 30 days.',
        suggestions: ['What is my monthly spend?', 'Show my subscription counts', 'What is my most expensive plan?'],
      };
    }
    const listText = summary.renewalsDueNext30Days
      .slice(0, 5)
      .map((r) => `${r.name} (${formatINR(r.price)} on ${r.renewalDate})`)
      .join(', ');
    return {
      reply: `You have ${summary.renewalsDueNext30Days.length} renewal(s) in the next 30 days: ${listText}.`,
      suggestions: ['Predict my 3 month cost', 'What is my monthly spend?'],
    };
  }

  // Most expensive / top plans
  if (/(expensive|costliest|priciest|highest|top\s*\d*|biggest)/i.test(lower)) {
    if (summary.top5Plans.length === 0) {
      return {
        reply: 'You do not have any active subscriptions yet.',
        suggestions: ['How do I add a subscription?', 'Show my subscription counts'],
      };
    }
    const top = summary.top5Plans[0];
    const others = summary.top5Plans
      .slice(0, 3)
      .map((p) => `${p.name} (${formatINR(p.monthlyEquivalent)}/mo)`)
      .join(', ');
    return {
      reply: `Your most expensive active plan is ${top.name} at ${formatINR(top.price)}/${top.billingCycle === 'yearly' ? 'yr' : 'mo'} (${formatINR(top.monthlyEquivalent)}/mo). Top plans: ${others}.`,
      suggestions: ['Show category breakdown', 'What is my yearly spend?'],
    };
  }

  // Specific category or general category spending
  const matchedCategory = CATEGORIES.find((cat) =>
    lower.includes(cat.toLowerCase()) ||
    (cat === 'Cloud & Storage' && lower.includes('cloud')) ||
    (cat === 'Health & Fitness' && (lower.includes('health') || lower.includes('fitness'))) ||
    (cat === 'News & Media' && lower.includes('news'))
  );

  if (matchedCategory || /(categor|breakdown|sector|group)/i.test(lower)) {
    if (matchedCategory) {
      const found = summary.categoryTotals.find((c) => c.category === matchedCategory);
      if (!found) {
        return {
          reply: `You have no active subscriptions in the ${matchedCategory} category.`,
          suggestions: ['Show category breakdown', 'What is my monthly spend?'],
        };
      }
      return {
        reply: `In ${found.category}, you have ${found.count} active subscription(s) totaling ${formatINR(found.monthlyCost)}/month (${formatINR(found.yearlyCost)}/year).`,
        suggestions: ['Show category breakdown', 'Which renewals are coming up?'],
      };
    }

    if (summary.categoryTotals.length === 0) {
      return {
        reply: 'There is no active category spending to show yet.',
        suggestions: ['How do I add a subscription?'],
      };
    }
    const catList = summary.categoryTotals
      .slice(0, 4)
      .map((c) => `${c.category}: ${formatINR(c.monthlyCost)}/mo`)
      .join(', ');
    return {
      reply: `Your top spending categories are ${catList}.`,
      suggestions: ['What is my most expensive plan?', 'Predict my 6 month cost'],
    };
  }

  // Counts by status
  if (/(how many|count|status|active|paused|cancelled|total\s+sub)/i.test(lower)) {
    const c = summary.countsByStatus;
    return {
      reply: `You have ${c.total} total subscriptions: ${c.active} active, ${c.paused} paused, and ${c.cancelled} cancelled.`,
      suggestions: ['What is my monthly spend?', 'Which renewals are coming up?'],
    };
  }

  // Yearly spend
  if (/(year|yearly|annual|annually)/i.test(lower)) {
    return {
      reply: `Your estimated yearly expenditure across ${summary.countsByStatus.active} active subscriptions is ${formatINR(summary.yearlyCost)} (${formatINR(summary.monthlyCost)}/month).`,
      suggestions: ['Predict my 12 month cost', 'What is my most expensive plan?'],
    };
  }

  // Monthly spend
  if (/(month|monthly|spend|spending|cost|expense|total|pay)/i.test(lower)) {
    return {
      reply: `Your normalized monthly spending is ${formatINR(summary.monthlyCost)} across ${summary.countsByStatus.active} active subscriptions (${formatINR(summary.yearlyCost)}/year).`,
      suggestions: ['Which renewals are coming up?', 'Show category breakdown', 'Predict my 6 month cost'],
    };
  }

  // Fallback
  return {
    reply: `I wasn't sure what you meant. Currently you spend ${formatINR(summary.monthlyCost)}/month across ${summary.countsByStatus.active} active subscriptions. Try asking about monthly spend, yearly cost, upcoming renewals, categories, or a 3/6/12-month forecast.`,
    suggestions: DEFAULT_SUGGESTIONS,
  };
};

const processMessage = async (userId, message) => {
  const subscriptions = await Subscription.find({ userId }).lean();
  const summary = buildCompactSummary(subscriptions);

  try {
    const aiReply = await callOpenAI(message, summary);
    if (aiReply) {
      return {
        reply: aiReply,
        suggestions: DEFAULT_SUGGESTIONS,
        source: 'openai',
      };
    }
  } catch (error) {
    console.warn(`OpenAI fallback triggered: ${error.message}`);
  }

  const localResult = await matchLocalIntent(message, summary, subscriptions);
  return {
    reply: localResult.reply,
    suggestions: localResult.suggestions,
    source: 'local',
  };
};

module.exports = {
  processMessage,
};
