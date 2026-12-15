const express = require('express');
const { param } = require('express-validator');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const forecastController = require('../controllers/forecastController');

const router = express.Router();

router.use(protect);

router.get('/summary', forecastController.getForecastSummary);

router.get(
  '/predict/:months',
  [
    param('months')
      .isInt({ min: 1, max: 60 })
      .withMessage('Months must be an integer between 1 and 60'),
  ],
  validate,
  forecastController.predictCost
);

module.exports = router;
