const express = require('express');
const { body, param, query } = require('express-validator');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES, BILLING_CYCLES, STATUSES } = require('../models/Subscription');
const subscriptionController = require('../controllers/subscriptionController');

const router = express.Router();

router.use(protect);

const subscriptionBodyRules = [
  body('name')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Subscription name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('category')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a valid number greater than or equal to 0'),
  body('billingCycle')
    .isIn(BILLING_CYCLES)
    .withMessage('Billing cycle must be monthly or yearly'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('renewalDate').isISO8601().withMessage('Valid renewal date is required'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage('Status must be active, paused, or cancelled'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
];

router.get(
  '/',
  [
    query('search').optional().isString().isLength({ max: 100 }),
    query('status').optional().isIn([...STATUSES, 'all']).withMessage('Invalid status filter'),
    query('category').optional().isIn([...CATEGORIES, 'all']).withMessage('Invalid category filter'),
    query('billingCycle')
      .optional()
      .isIn([...BILLING_CYCLES, 'all'])
      .withMessage('Invalid billing cycle filter'),
    query('sort')
      .optional()
      .isIn([
        'renewalDate_asc',
        'renewalDate_desc',
        'price_asc',
        'price_desc',
        'name_asc',
        'name_desc',
        'createdAt_desc',
        'createdAt_asc',
      ])
      .withMessage('Invalid sort parameter'),
  ],
  validate,
  subscriptionController.getSubscriptions
);

router.post('/', subscriptionBodyRules, validate, subscriptionController.createSubscription);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid subscription ID')],
  validate,
  subscriptionController.getSubscriptionById
);

router.put(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid subscription ID'), ...subscriptionBodyRules],
  validate,
  subscriptionController.updateSubscription
);

router.patch(
  '/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid subscription ID'),
    body('status').isIn(STATUSES).withMessage('Status must be active, paused, or cancelled'),
  ],
  validate,
  subscriptionController.updateSubscriptionStatus
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid subscription ID')],
  validate,
  subscriptionController.deleteSubscription
);

module.exports = router;
