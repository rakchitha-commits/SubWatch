const express = require('express');
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const authController = require('../controllers/authController');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .isString()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isString()
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validate,
  authController.login
);

router.get('/me', protect, authController.getMe);

router.put(
  '/profile',
  protect,
  [
    body('name')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('currentPassword')
      .optional()
      .isString()
      .notEmpty()
      .withMessage('Current password cannot be empty'),
    body('newPassword')
      .optional({ values: 'falsy' })
      .isString()
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters'),
  ],
  validate,
  authController.updateProfile
);

module.exports = router;
