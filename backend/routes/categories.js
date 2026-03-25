const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/categories
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM categories WHERE user_id = $1 ORDER BY type, name',
      [req.user.userId]
    );
    res.json({ categories: result.rows });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/categories
router.post(
  '/',
  authMiddleware,
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('type').isIn(['expense', 'income', 'both']).withMessage('Invalid type'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, icon = '📋', color = '#6b7280', type } = req.body;

    try {
      const result = await pool.query(
        'INSERT INTO categories (user_id, name, icon, color, type) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [req.user.userId, name, icon, color, type]
      );
      res.status(201).json({ category: result.rows[0] });
    } catch (err) {
      console.error('Create category error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// PUT /api/categories/:id
router.put(
  '/:id',
  authMiddleware,
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, icon, color, type } = req.body;
    const { id } = req.params;

    try {
      const result = await pool.query(
        `UPDATE categories SET name = $1, icon = COALESCE($2, icon), color = COALESCE($3, color),
         type = COALESCE($4, type) WHERE id = $5 AND user_id = $6 RETURNING *`,
        [name, icon, color, type, id, req.user.userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Category not found' });
      }
      res.json({ category: result.rows[0] });
    } catch (err) {
      console.error('Update category error:', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// DELETE /api/categories/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({ message: 'Category deleted successfully' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
