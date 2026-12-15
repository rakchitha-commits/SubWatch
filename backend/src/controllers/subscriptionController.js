const { Subscription } = require('../models/Subscription');

const SORT_MAP = {
  renewalDate_asc: { renewalDate: 1, name: 1 },
  renewalDate_desc: { renewalDate: -1, name: 1 },
  price_asc: { price: 1, name: 1 },
  price_desc: { price: -1, name: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  createdAt_desc: { createdAt: -1 },
  createdAt_asc: { createdAt: 1 },
};

const getSubscriptions = async (req, res, next) => {
  try {
    const { search, status, category, billingCycle, sort } = req.query;
    const filter = { userId: req.user._id };

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (category && category !== 'all') {
      filter.category = category;
    }
    if (billingCycle && billingCycle !== 'all') {
      filter.billingCycle = billingCycle;
    }
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const sortSpec = SORT_MAP[sort] || SORT_MAP.renewalDate_asc;
    const subscriptions = await Subscription.find(filter).sort(sortSpec);

    res.json({
      subscriptions,
      count: subscriptions.length,
    });
  } catch (error) {
    next(error);
  }
};

const getSubscriptionById = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
        errors: [],
      });
    }

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
};

const createSubscription = async (req, res, next) => {
  try {
    const { name, category, price, billingCycle, startDate, renewalDate, status, description } =
      req.body;

    const subscription = await Subscription.create({
      userId: req.user._id,
      name: name.trim(),
      category,
      price: Number(price),
      billingCycle,
      startDate,
      renewalDate,
      status: status || 'active',
      description: description ? description.trim() : '',
    });

    res.status(201).json({ subscription });
  } catch (error) {
    next(error);
  }
};

const updateSubscription = async (req, res, next) => {
  try {
    const { name, category, price, billingCycle, startDate, renewalDate, status, description } =
      req.body;

    const subscription = await Subscription.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        name: name.trim(),
        category,
        price: Number(price),
        billingCycle,
        startDate,
        renewalDate,
        status: status || 'active',
        description: description ? description.trim() : '',
      },
      { new: true, runValidators: true }
    );

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
        errors: [],
      });
    }

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
};

const updateSubscriptionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const subscription = await Subscription.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status },
      { new: true, runValidators: true }
    );

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
        errors: [],
      });
    }

    res.json({ subscription });
  } catch (error) {
    next(error);
  }
};

const deleteSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!subscription) {
      return res.status(404).json({
        message: 'Subscription not found',
        errors: [],
      });
    }

    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  updateSubscriptionStatus,
  deleteSubscription,
};
