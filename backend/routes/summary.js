const express = require('express');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/summary/monthly?month=&year=
// Returns: total income, total expenses, balance, budget info, category breakdown
router.get('/monthly', authMiddleware, async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  try {
    // Totals
    const totalsResult = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses
       FROM transactions
       WHERE user_id = $1
         AND EXTRACT(MONTH FROM date) = $2
         AND EXTRACT(YEAR FROM date) = $3`,
      [req.user.userId, month, year]
    );

    // Category breakdown for expenses
    const categoryResult = await pool.query(
      `SELECT
         c.id as category_id,
         c.name as category_name,
         c.icon as category_icon,
         c.color as category_color,
         COALESCE(SUM(t.amount), 0) as total
       FROM categories c
       LEFT JOIN transactions t ON t.category_id = c.id
         AND t.user_id = $1
         AND t.type = 'expense'
         AND EXTRACT(MONTH FROM t.date) = $2
         AND EXTRACT(YEAR FROM t.date) = $3
       WHERE c.user_id = $1 AND c.type IN ('expense', 'both')
       GROUP BY c.id, c.name, c.icon, c.color
       HAVING COALESCE(SUM(t.amount), 0) > 0
       ORDER BY total DESC`,
      [req.user.userId, month, year]
    );

    // Budget settings
    let budgetResult = await pool.query(
      'SELECT * FROM budget_settings WHERE user_id = $1 AND month = $2 AND year = $3',
      [req.user.userId, month, year]
    );

    let budget = budgetResult.rows[0] || {
      monthly_income: 0,
      monthly_budget: 0,
      savings_target: 0,
    };

    const totalIncome = parseFloat(totalsResult.rows[0].total_income);
    const totalExpenses = parseFloat(totalsResult.rows[0].total_expenses);
    const balance = totalIncome - totalExpenses;
    const budgetUsedPct = budget.monthly_budget > 0
      ? Math.min(Math.round((totalExpenses / parseFloat(budget.monthly_budget)) * 100), 100)
      : 0;

    res.json({
      month,
      year,
      total_income: totalIncome,
      total_expenses: totalExpenses,
      balance,
      budget: {
        monthly_income: parseFloat(budget.monthly_income) || 0,
        monthly_budget: parseFloat(budget.monthly_budget) || 0,
        savings_target: parseFloat(budget.savings_target) || 0,
        budget_used_pct: budgetUsedPct,
        remaining_budget: Math.max(parseFloat(budget.monthly_budget) - totalExpenses, 0),
      },
      category_breakdown: categoryResult.rows,
    });
  } catch (err) {
    console.error('Monthly summary error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/summary/trends?months=6
// Historical monthly trend data for charts
router.get('/trends', authMiddleware, async (req, res) => {
  const months = Math.min(parseInt(req.query.months) || 6, 12);

  try {
    const result = await pool.query(
      `SELECT
         EXTRACT(YEAR FROM date)::int as year,
         EXTRACT(MONTH FROM date)::int as month,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses
       FROM transactions
       WHERE user_id = $1
         AND date >= NOW() - INTERVAL '${months} months'
       GROUP BY year, month
       ORDER BY year ASC, month ASC`,
      [req.user.userId]
    );

    // Fill in missing months with zeros
    const now = new Date();
    const trendData = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const found = result.rows.find(r => r.year === y && r.month === m);
      trendData.push({
        year: y,
        month: m,
        label: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
        total_income: found ? parseFloat(found.total_income) : 0,
        total_expenses: found ? parseFloat(found.total_expenses) : 0,
      });
    }

    res.json({ trends: trendData });
  } catch (err) {
    console.error('Trends error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/summary/yearly?year=
router.get('/yearly', authMiddleware, async (req, res) => {
  const year = parseInt(req.query.year) || new Date().getFullYear();

  try {
    const result = await pool.query(
      `SELECT
         EXTRACT(MONTH FROM date)::int as month,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses
       FROM transactions
       WHERE user_id = $1 AND EXTRACT(YEAR FROM date) = $2
       GROUP BY month
       ORDER BY month ASC`,
      [req.user.userId, year]
    );

    const months = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const found = result.rows.find(r => r.month === m);
      const d = new Date(year, i, 1);
      return {
        month: m,
        label: d.toLocaleString('default', { month: 'short' }),
        total_income: found ? parseFloat(found.total_income) : 0,
        total_expenses: found ? parseFloat(found.total_expenses) : 0,
      };
    });

    res.json({ year, months });
  } catch (err) {
    console.error('Yearly summary error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
