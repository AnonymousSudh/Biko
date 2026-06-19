const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// 1. GET ALL BIKES (Public)
router.get('/', async (req, res) => {
  const { type, available, approved, pincode } = req.query;

  try {
    let sql = `
      SELECT b.*, p.pincode as partner_pincode 
      FROM bikes b
      LEFT JOIN partners p ON b.partner_id = p.id
    `;
    const params = [];
    const conditions = [];

    if (type) {
      params.push(type);
      conditions.push(`b.type = $${params.length}`);
    }

    if (available !== undefined) {
      params.push(available === 'true');
      conditions.push(`b.availability = $${params.length}`);
    }

    // Default to returning only approved bikes unless explicitly requested otherwise
    if (approved !== undefined) {
      if (approved !== 'all') {
        params.push(approved === 'true');
        conditions.push(`b.approved = $${params.length}`);
      }
    } else {
      params.push(true);
      conditions.push(`b.approved = $${params.length}`);
    }

    if (pincode) {
      params.push(pincode);
      conditions.push(`p.pincode = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY b.created_at DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Fetch bikes error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 2. GET SINGLE BIKE BY ID (Public)
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM bikes WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bike not found' });
    }
    
    const bike = result.rows[0];

    // Fetch reviews
    const reviewsResult = await query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name as reviewer_name 
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.bike_id = $1
       ORDER BY r.created_at DESC`,
      [req.params.id]
    );

    bike.reviews = reviewsResult.rows;
    res.json(bike);
  } catch (error) {
    console.error('Fetch single bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. ADD BIKE (Admin Only)
router.post('/admin', authenticateToken, isAdmin, async (req, res) => {
  const { name, type, price_per_hour, description, location, image_url } = req.body;

  if (!name || !type || !price_per_hour) {
    return res.status(400).json({ error: 'Name, type, and price_per_hour are required.' });
  }

  try {
    const defaultImage = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600';
    const finalImage = image_url || defaultImage;

    const result = await query(
      `INSERT INTO bikes (name, type, price_per_hour, availability, description, location, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [name, type, parseFloat(price_per_hour), true, description || '', location || 'Main Dock', finalImage]
    );

    res.status(201).json({
      message: 'Bike added successfully',
      bike: result.rows[0],
    });
  } catch (error) {
    console.error('Add bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. EDIT BIKE (Admin Only)
router.put('/admin/:id', authenticateToken, isAdmin, async (req, res) => {
  const { name, type, price_per_hour, availability, description, location, image_url } = req.body;

  try {
    const checkBike = await query('SELECT * FROM bikes WHERE id = $1', [req.params.id]);
    if (checkBike.rows.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }

    const currentBike = checkBike.rows[0];

    const updatedName = name !== undefined ? name : currentBike.name;
    const updatedType = type !== undefined ? type : currentBike.type;
    const updatedPrice = price_per_hour !== undefined ? parseFloat(price_per_hour) : currentBike.price_per_hour;
    const updatedAvailability = availability !== undefined ? availability : currentBike.availability;
    const updatedDescription = description !== undefined ? description : currentBike.description;
    const updatedLocation = location !== undefined ? location : currentBike.location;
    const updatedImage = image_url !== undefined ? image_url : currentBike.image_url;

    const result = await query(
      `UPDATE bikes 
       SET name = $1, type = $2, price_per_hour = $3, availability = $4, description = $5, location = $6, image_url = $7 
       WHERE id = $8 RETURNING *`,
      [updatedName, updatedType, updatedPrice, updatedAvailability, updatedDescription, updatedLocation, updatedImage, req.params.id]
    );

    res.json({
      message: 'Bike updated successfully',
      bike: result.rows[0],
    });
  } catch (error) {
    console.error('Update bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 5. DELETE BIKE (Admin Only)
router.delete('/admin/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const checkBike = await query('SELECT * FROM bikes WHERE id = $1', [req.params.id]);
    if (checkBike.rows.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }

    await query('DELETE FROM bikes WHERE id = $1', [req.params.id]);
    res.json({ message: 'Bike deleted successfully.' });
  } catch (error) {
    console.error('Delete bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 6. PARTNER LIST BIKE SUBMISSION (Public)
router.post('/partner', async (req, res) => {
  const { name, type, price_per_hour, description, location, image_url, partner_contact } = req.body;

  if (!name || !type || !price_per_hour || !partner_contact) {
    return res.status(400).json({ error: 'Name, type, hourly rate, and partner contact info are required.' });
  }

  try {
    const defaultImage = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600';
    const finalImage = image_url || defaultImage;

    const result = await query(
      `INSERT INTO bikes (name, type, price_per_hour, availability, approved, partner_contact, description, location, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [name, type, parseFloat(price_per_hour), false, false, partner_contact, description || '', location || 'Partner Pick-up Station', finalImage]
    );

    res.status(201).json({
      message: 'Your vehicle submission was successful! It will be listed once approved by the BIKO administrative panel.',
      bike: result.rows[0],
    });
  } catch (error) {
    console.error('Partner submit bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 7. APPROVE BIKE (Admin Only)
router.put('/admin/approve/:id', authenticateToken, isAdmin, async (req, res) => {
  try {
    const checkBike = await query('SELECT * FROM bikes WHERE id = $1', [req.params.id]);
    if (checkBike.rows.length === 0) {
      return res.status(404).json({ error: 'Bike not found.' });
    }

    const result = await query(
      `UPDATE bikes 
       SET approved = true, availability = true 
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );

    res.json({
      message: 'Bike approved successfully and added to active catalog!',
      bike: result.rows[0],
    });
  } catch (error) {
    console.error('Approve bike error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
