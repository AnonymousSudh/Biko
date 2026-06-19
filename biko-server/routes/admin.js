const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// Apply admin guards to all endpoints in this router
router.use([authenticateToken, isAdmin]);

// 1. MASTER COCKPIT METRICS (Admin Dashboard Analytics)
router.get('/analytics', async (req, res) => {
  try {
    // A. User statistics
    const totalUsers = await query("SELECT COUNT(*) FROM users WHERE role = 'user'");
    const totalPartners = await query("SELECT COUNT(*) FROM partners WHERE status = 'approved'");

    // B. Fleet breakdown
    const activeFleet = await query("SELECT COUNT(*) FROM bikes WHERE approved = true");
    const pendingFleet = await query("SELECT COUNT(*) FROM bikes WHERE approved = false");

    // C. Revenue details
    const revRes = await query(
      `SELECT 
        COALESCE(SUM(gross_amount), 0) as total_gross,
        COALESCE(SUM(commission_deducted), 0) as total_comm
       FROM partner_earnings`
    );

    // D. Booking details
    const totalBookings = await query("SELECT COUNT(*) FROM bookings");
    const activeBookings = await query("SELECT COUNT(*) FROM bookings WHERE status = 'active'");

    // E. Platform monthly revenue chart mock
    const monthlyCommissions = [
      { month: 'Jan', revenue: 1500 },
      { month: 'Feb', revenue: 2200 },
      { month: 'Mar', revenue: 4100 },
      { month: 'Apr', revenue: 5800 },
      { month: 'May', revenue: parseFloat(revRes.rows[0].total_comm) }
    ];

    res.json({
      counters: {
        users: parseInt(totalUsers.rows[0].count),
        partners: parseInt(totalPartners.rows[0].count),
        fleet_active: parseInt(activeFleet.rows[0].count),
        fleet_pending: parseInt(pendingFleet.rows[0].count),
        bookings_total: parseInt(totalBookings.rows[0].count),
        bookings_active: parseInt(activeBookings.rows[0].count)
      },
      revenue: {
        gross_rentals: parseFloat(revRes.rows[0].total_gross),
        platform_commission: parseFloat(revRes.rows[0].total_comm)
      },
      monthly_revenue_chart: monthlyCommissions
    });
  } catch (error) {
    console.error('Admin master analytics error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 2. GET PARTNERS ONBOARDING APPLICATIONS
router.get('/partners', async (req, res) => {
  try {
    const result = await query(
      `SELECT 
        p.id as partner_id,
        p.business_name,
        p.address,
        p.gst_number,
        p.driving_license,
        p.id_proof,
        p.status as onboarding_status,
        p.created_at,
        p.pincode,
        u.id as user_id,
        u.name as host_name,
        u.email as host_email,
        u.phone as host_phone
       FROM partners p
       JOIN users u ON p.user_id = u.id
       ORDER BY p.created_at DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Admin fetch partners error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. VET PARTNER APPLICATION (Approve / Reject)
router.put('/partners/:id/approve', async (req, res) => {
  const partnerId = req.params.id;
  const { action } = req.body; // 'approve' or 'reject'

  if (!action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'Action is required (approve or reject).' });
  }

  const targetStatus = action === 'approve' ? 'approved' : 'rejected';

  try {
    const partnerCheck = await query('SELECT * FROM partners WHERE id = $1', [partnerId]);
    if (partnerCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Partner profile application not found.' });
    }

    const partner = partnerCheck.rows[0];

    // Update status in partners
    await query('UPDATE partners SET status = $1 WHERE id = $2', [targetStatus, partnerId]);

    // If approved, verify and promote role in users table (just in case)
    if (action === 'approve') {
      await query("UPDATE users SET role = 'partner' WHERE id = $1", [partner.user_id]);
    } else {
      // Demote back to user if rejected
      await query("UPDATE users SET role = 'user' WHERE id = $1", [partner.user_id]);
    }

    res.json({ message: `Partner onboarding request successfully ${targetStatus}!` });
  } catch (error) {
    console.error('Admin vet partner error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. GET UNAPPROVED VEHICLE LISTINGS (Pending Admin Moderation)
router.get('/vehicles/pending', async (req, res) => {
  try {
    const result = await query(
      `SELECT 
        bk.*,
        p.business_name,
        p.pincode as partner_pincode,
        u.name as host_name
       FROM bikes bk
       LEFT JOIN partners p ON bk.partner_id = p.id
       LEFT JOIN users u ON p.user_id = u.id
       WHERE bk.approved = false AND bk.rejection_reason IS NULL
       ORDER BY bk.created_at DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Admin fetch pending vehicles error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 5. DEPLOY / APPROVE VEHICLE LISTING
router.put('/vehicles/:id/approve', async (req, res) => {
  const vehicleId = req.params.id;
  const { action, reason } = req.body; // 'approve' or 'reject', reason for reject

  if (!action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'Action is required (approve or reject).' });
  }

  try {
    const vehicleCheck = await query('SELECT * FROM bikes WHERE id = $1', [vehicleId]);
    if (vehicleCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle asset not found.' });
    }

    if (action === 'approve') {
      await query('UPDATE bikes SET approved = true, availability = true, rejection_reason = NULL WHERE id = $1', [vehicleId]);
      res.json({ message: 'Vehicle listing audit passed. Active and rentable in catalog!' });
    } else {
      await query('UPDATE bikes SET approved = false, availability = false, rejection_reason = $1 WHERE id = $2', [reason || 'No reason provided', vehicleId]);
      res.json({ message: 'Vehicle listing rejected successfully and saved with reason.' });
    }
  } catch (error) {
    console.error('Admin approve vehicle error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 6. GET ALL USERS (Management)
router.get('/users', async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, phone, city, state, pincode, avatar_url, status, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Admin fetch users error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 7. TOGGLE USER ACCOUNT SUSPENSION (Block / Unblock)
router.put('/users/:id/block', async (req, res) => {
  const userId = req.params.id;
  
  try {
    const userCheck = await query('SELECT status, role FROM users WHERE id = $1', [userId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const user = userCheck.rows[0];
    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Security Exception: Cannot suspend administrative tower operator.' });
    }

    const nextStatus = user.status === 'blocked' ? 'active' : 'blocked';
    await query('UPDATE users SET status = $1 WHERE id = $2', [nextStatus, userId]);

    res.json({ 
      message: `User account has been successfully toggled to ${nextStatus}!`,
      status: nextStatus 
    });
  } catch (error) {
    console.error('Admin toggle block error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 8. LIST COUPONS
router.get('/coupons', async (req, res) => {
  try {
    const result = await query('SELECT * FROM coupons ORDER BY expiry_date DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Admin fetch coupons error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 9. CREATE NEW COUPON
router.post('/coupons', async (req, res) => {
  const { code, discount_percentage, max_discount, expiry_days, usage_limit } = req.body;

  if (!code || !discount_percentage || !max_discount) {
    return res.status(400).json({ error: 'Promo code, discount percent, and maximum discount cap are required.' });
  }

  const expiry = new Date(Date.now() + (expiry_days || 7) * 24 * 60 * 60 * 1000);

  try {
    const codeCheck = await query('SELECT * FROM coupons WHERE code = $1', [code.toUpperCase()]);
    if (codeCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Promo coupon code already exists.' });
    }

    const result = await query(
      `INSERT INTO coupons (code, discount_percentage, max_discount, expiry_date, usage_limit)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [code.toUpperCase(), parseFloat(discount_percentage), parseFloat(max_discount), expiry, usage_limit || 100]
    );

    res.status(201).json({
      message: 'New promotional coupon deployed live!',
      coupon: result.rows[0]
    });
  } catch (error) {
    console.error('Admin create coupon error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 10. REMOVE COUPON
router.delete('/coupons/:id', async (req, res) => {
  const couponId = req.params.id;
  try {
    await query('DELETE FROM coupons WHERE id = $1', [couponId]);
    res.json({ message: 'Promo coupon successfully deleted and deprecated.' });
  } catch (error) {
    console.error('Admin delete coupon error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
