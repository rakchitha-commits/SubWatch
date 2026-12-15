const axios = require('axios');
const { toIsoDateString } = require('../utils/subscriptionHelpers');

const getForecastBaseUrl = () =>
  (process.env.FORECAST_SERVICE_URL || 'http://localhost:8081').replace(/\/+$/, '');

const mapSubscriptionsForJava = (subscriptions) =>
  subscriptions.map((sub) => ({
    id: sub._id.toString(),
    name: sub.name,
    category: sub.category,
    price: Number(sub.price),
    billingCycle: sub.billingCycle,
    startDate: toIsoDateString(sub.startDate),
    renewalDate: toIsoDateString(sub.renewalDate),
    status: sub.status,
  }));

const callForecastEndpoint = async (path, subscriptions, referenceDate = new Date()) => {
  const url = `${getForecastBaseUrl()}${path}`;
  try {
    const response = await axios.post(
      url,
      {
        subscriptions: mapSubscriptionsForJava(subscriptions),
        referenceDate: toIsoDateString(referenceDate),
      },
      {
        timeout: Number(process.env.FORECAST_TIMEOUT_MS) || 6000,
        headers: { 'Content-Type': 'application/json' },
      }
    );
    return response.data;
  } catch (error) {
    if (error.response) {
      const err = new Error(
        error.response.data?.message || 'Forecasting service returned an error'
      );
      err.statusCode = error.response.status >= 400 && error.response.status < 500 ? 400 : 502;
      err.errors = error.response.data?.errors || [];
      throw err;
    }
    const err = new Error(
      'Forecasting service is currently unreachable. Ensure the Java service is running on port 8081.'
    );
    err.statusCode = 503;
    throw err;
  }
};

const getSummary = (subscriptions, referenceDate) =>
  callForecastEndpoint('/api/forecast/summary', subscriptions, referenceDate);

const predictMonths = (subscriptions, months, referenceDate) =>
  callForecastEndpoint(`/api/forecast/predict/${months}`, subscriptions, referenceDate);

module.exports = {
  getSummary,
  predictMonths,
};
