const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/budget?month=&year=
router.get('/', authMiddleware, async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  try {
    let result = await pool.query(
      'SELECT * FROM budget_settings WHERE user_id = $1 AND month = $2 AND year = $3',
      [req.user.userId, month, year]
    );

    if (result.rows.length === 0) {
      // Auto-create for requested month
      result = await pool.query(
        `INSERT INTO budget_settings (user_id, monthly_income, monthly_budget, savings_target, month, year)
         VALUES ($1, 0, 0, 0, $2, $3)
         ON CONFLICT (user_id, month, year) DO UPDATE SET updated_at = NOW()
         RETURNING *`,
        [req.user.userId, month, year]
      );
    }

    res.json({ budget: result.rows[0] });
  } catch (err) {
    console.error('Get budget error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/budget
router.put(
  '/',
  authMiddleware,
  [
    body('monthly_income').optional().isFloat({ min: 0 }).withMessage('Income must be non-negative'),
    body('monthly_budget').optional().isFloat({ min: 0 }).withMessage('Budget must be non-negative'),
    body('savings_target').optional().isFloat({ min: 0 }).withMessage('Savings target must be non-negative'),
    body('month').isInt({ min: 1, max: 12 }).withMessage('Valid month required'),
    body('year').isInt({ min: 2000 }).withMessage('Valid year required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { monthly_income, monthly_budget, savings_target, month, year } = req.body;

    try {
      const result = await pool.query(
        `INSERT INTO budget_settings (user_id, monthly_income, monthly_budget, savings_target, month, year)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id, month, year) DO UPDATE
         SET monthly_income = COALESCE($2, budget_settings.monthly_income),
             monthly_budget = COALESCE($3, budget_settings.monthly_budget),
             savings_target = COALESCE($4, budget_settings.savings_target),
             updated_at = NOW()
         RETURNING *`,
        [
          req.user.userId,
          monthly_income !== undefined ? parseFloat(monthly_income) : null,
          monthly_budget !== undefined ? parseFloat(monthly_budget) : null,
          savings_target !== undefined ? parseFloat(savings_target) : null,
          month,
          year,
        ]
      );

      res.json({ budget: result.rows[0] });
    } catch (err) {
      console.error('Update budget error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

module.exports = router;
