const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/transactions
router.get('/', authMiddleware, async (req, res) => {
  const { month, year, type, category_id, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let whereClause = 'WHERE t.user_id = $1';
    const params = [req.user.userId];
    let paramIdx = 2;

    if (month && year) {
      whereClause += ` AND EXTRACT(MONTH FROM t.date) = $${paramIdx} AND EXTRACT(YEAR FROM t.date) = $${paramIdx + 1}`;
      params.push(parseInt(month), parseInt(year));
      paramIdx += 2;
    } else if (year) {
      whereClause += ` AND EXTRACT(YEAR FROM t.date) = $${paramIdx}`;
      params.push(parseInt(year));
      paramIdx++;
    }

    if (type) {
      whereClause += ` AND t.type = $${paramIdx}`;
      params.push(type);
      paramIdx++;
    }

    if (category_id) {
      whereClause += ` AND t.category_id = $${paramIdx}`;
      params.push(category_id);
      paramIdx++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM transactions t ${whereClause}`,
      params
    );

    const dataResult = await pool.query(
      `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       ${whereClause}
       ORDER BY t.date DESC, t.created_at DESC
       LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
      [...params, parseInt(limit), offset]
    );

    res.json({
      transactions: dataResult.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(parseInt(countResult.rows[0].count) / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/transactions/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ transaction: result.rows[0] });
  } catch (err) {
    console.error('Get transaction error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/transactions
router.post(
  '/',
  authMiddleware,
  [
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('description').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, amount, date, description, category_id } = req.body;

    try {
      if (category_id) {
        const catCheck = await pool.query(
          'SELECT id FROM categories WHERE id = $1 AND user_id = $2',
          [category_id, req.user.userId]
        );
        if (catCheck.rows.length === 0) {
          return res.status(400).json({ error: 'Invalid category' });
        }
      }

      const result = await pool.query(
        `INSERT INTO transactions (user_id, category_id, type, amount, date, description)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [req.user.userId, category_id || null, type, parseFloat(amount), date, description || null]
      );

      const txn = result.rows[0];
      if (txn.category_id) {
        const catResult = await pool.query('SELECT name, icon, color FROM categories WHERE id = $1', [txn.category_id]);
        if (catResult.rows.length > 0) {
          txn.category_name = catResult.rows[0].name;
          txn.category_icon = catResult.rows[0].icon;
          txn.category_color = catResult.rows[0].color;
        }
      }

      res.status(201).json({ transaction: txn });
    } catch (err) {
      console.error('Create transaction error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// PUT /api/transactions/:id
router.put(
  '/:id',
  authMiddleware,
  [
    body('type').optional().isIn(['income', 'expense']).withMessage('Invalid type'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('date').optional().isISO8601().withMessage('Valid date required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, amount, date, description, category_id } = req.body;
    const { id } = req.params;

    try {
      const existing = await pool.query(
        'SELECT * FROM transactions WHERE id = $1 AND user_id = $2',
        [id, req.user.userId]
      );
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      const result = await pool.query(
        `UPDATE transactions
         SET type = COALESCE($1, type),
             amount = COALESCE($2, amount),
             date = COALESCE($3, date),
             description = COALESCE($4, description),
             category_id = COALESCE($5, category_id),
             updated_at = NOW()
         WHERE id = $6 AND user_id = $7
         RETURNING *`,
        [type, amount ? parseFloat(amount) : null, date, description, category_id, id, req.user.userId]
      );

      res.json({ transaction: result.rows[0] });
    } catch (err) {
      console.error('Update transaction error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// DELETE /api/transactions/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted successfully' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
