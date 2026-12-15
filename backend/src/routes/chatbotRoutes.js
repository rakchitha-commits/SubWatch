const express = require('express');
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createUserRateLimiter } = require('../middleware/rateLimiter');
const chatbotController = require('../controllers/chatbotController');

const router = express.Router();

const chatbotLimiter = createUserRateLimiter({ windowMs: 60 * 1000, max: 20 });

router.post(
  '/',
  protect,
  chatbotLimiter,
  [
    body('message')
      .isString()
      .withMessage('Message must be a text string')
      .trim()
      .notEmpty()
      .withMessage('Message cannot be empty')
      .isLength({ max: 300 })
      .withMessage('Message cannot exceed 300 characters'),
  ],
  validate,
  chatbotController.sendChatMessage
);

module.exports = router;
