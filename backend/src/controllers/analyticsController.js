const { Subscription } = require('../models/Subscription');
const analyticsService = require('../services/analyticsService');

const getDashboard = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id }).lean();
    const data = analyticsService.getDashboardData(subscriptions);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

const getOverview = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id }).lean();
    const data = analyticsService.getOverviewData(subscriptions);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getOverview,
};
