const { Subscription } = require('../models/Subscription');
const forecastService = require('../services/forecastService');

const getForecastSummary = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id }).lean();
    const summary = await forecastService.getSummary(subscriptions);
    res.json(summary);
  } catch (error) {
    next(error);
  }
};

const predictCost = async (req, res, next) => {
  try {
    const months = Number(req.params.months);
    const subscriptions = await Subscription.find({ userId: req.user._id }).lean();
    const prediction = await forecastService.predictMonths(subscriptions, months);
    res.json(prediction);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getForecastSummary,
  predictCost,
};
