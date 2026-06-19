const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken } = require('../middleware/auth');

// Middleware to check if user has partner role
const isPartner = (req, res, next) => {
  if (!req.user || req.user.role !== 'partner') {
    return res.status(403).json({ error: 'Access restricted to approved fleet partners only.' });
  }
  next();
};

// Helper: Get partner profile ID by user ID
async function getPartnerProfile(userId) {
  const result = await query('SELECT * FROM partners WHERE user_id = $1', [userId]);
  return result.rows[0];
}

// 1. REGISTER AS FLEET PARTNER
router.post('/register', authenticateToken, async (req, res) => {
  const { business_name, address, gst_number, driving_license, id_proof, pincode } = req.body;

  if (!business_name || !driving_license || !id_proof || !pincode) {
    return res.status(400).json({ error: 'Name, driving license, ID proof, and pincode are required.' });
  }

  try {
    // Check if user is already a partner
    const existingPartner = await getPartnerProfile(req.user.id);
    if (existingPartner) {
      return res.status(400).json({ error: 'You are already registered as a fleet partner.', status: existingPartner.status });
    }

    // Insert partner application
    const newPartner = await query(
      `INSERT INTO partners (user_id, business_name, address, gst_number, driving_license, id_proof, status, pincode)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, business_name, status, created_at, pincode`,
      [req.user.id, business_name, address || '', gst_number || '', driving_license, id_proof, 'pending', pincode]
    );

    // Update user role to 'partner' if not already
    await query("UPDATE users SET role = 'partner' WHERE id = $1", [req.user.id]);

    res.status(201).json({
      message: 'Onboarding application submitted successfully! Pending Admin verification.',
      partner: newPartner.rows[0]
    });
  } catch (error) {
    console.error('Partner register error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 2. PARTNER TELEMETRY & EARNINGS ANALYTICS
router.get('/analytics', [authenticateToken, isPartner], async (req, res) => {
  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    // A. Total Vehicles Count
    const fleetRes = await query('SELECT COUNT(*) FROM bikes WHERE partner_id = $1', [partner.id]);
    
    // B. Total Earnings (Gross, Commission, Net)
    const earningsRes = await query(
      `SELECT 
        COALESCE(SUM(gross_amount), 0) as total_gross,
        COALESCE(SUM(commission_deducted), 0) as total_comm,
        COALESCE(SUM(net_amount), 0) as total_net
       FROM partner_earnings
       WHERE partner_id = $1`,
      [partner.id]
    );

    // C. Withdrawable vs Settled
    const withdrawableRes = await query(
      `SELECT COALESCE(SUM(net_amount), 0) as amt 
       FROM partner_earnings 
       WHERE partner_id = $1 AND status = 'withdrawable'`,
      [partner.id]
    );
    const settledRes = await query(
      `SELECT COALESCE(SUM(net_amount), 0) as amt 
       FROM partner_earnings 
       WHERE partner_id = $1 AND status = 'settled'`,
      [partner.id]
    );

    // D. Active bookings count
    const activeRes = await query(
      `SELECT COUNT(*) 
       FROM bookings b
       JOIN bikes bk ON b.bike_id = bk.id
       WHERE bk.partner_id = $1 AND b.status = 'active'`,
      [partner.id]
    );

    // E. Monthly earnings chart (last 6 months, sequential chronological order)
    const monthly_chart = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1); // avoid roll-over edge cases
      d.setMonth(d.getMonth() - i);
      const monthName = d.toLocaleString('en-US', { month: 'short' });
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthly_chart.push({
        month: monthName,
        year_month: yearMonth,
        earnings: 0.00
      });
    }

    const chartRes = await query(
      `SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as year_month,
        COALESCE(SUM(net_amount), 0) as monthly_net
       FROM partner_earnings
       WHERE partner_id = $1
         AND created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months'
       GROUP BY TO_CHAR(created_at, 'YYYY-MM')`,
      [partner.id]
    );

    chartRes.rows.forEach(row => {
      const match = monthly_chart.find(m => m.year_month === row.year_month);
      if (match) {
        match.earnings = parseFloat(row.monthly_net);
      }
    });

    const finalChart = monthly_chart.map(m => ({
      month: m.month,
      earnings: m.earnings
    }));

    res.json({
      fleet_size: parseInt(fleetRes.rows[0].count),
      earnings: {
        gross: parseFloat(earningsRes.rows[0].total_gross),
        commission: parseFloat(earningsRes.rows[0].total_comm),
        net: parseFloat(earningsRes.rows[0].total_net),
        withdrawable: parseFloat(withdrawableRes.rows[0].amt),
        settled: parseFloat(settledRes.rows[0].amt)
      },
      active_rentals: parseInt(activeRes.rows[0].count),
      monthly_chart: finalChart,
      profile: {
        business_name: partner.business_name,
        status: partner.status,
        created_at: partner.created_at,
        pincode: partner.pincode
      }
    });
  } catch (error) {
    console.error('Partner analytics error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. GET OWNED VEHICLES
router.get('/vehicles', [authenticateToken, isPartner], async (req, res) => {
  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    const vehicles = await query(
      `SELECT * FROM bikes 
       WHERE partner_id = $1
       ORDER BY created_at DESC`,
      [partner.id]
    );

    res.json(vehicles.rows);
  } catch (error) {
    console.error('Partner fetch vehicles error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. SUBMIT VEHICLE FOR APPROVAL
router.post('/vehicles', [authenticateToken, isPartner], async (req, res) => {
  const { 
    name, brand, type, price_per_hour, price_per_day, price_per_week, 
    battery_range, fuel_type, description, location, image_url, rc_number, insurance_number, deposit_amount 
  } = req.body;

  if (!name || !type || !price_per_hour || !location) {
    return res.status(400).json({ error: 'Name, type, price per hour, and pickup hub are required.' });
  }

  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    if (partner.status !== 'approved') {
      return res.status(403).json({ error: 'Your partner account is pending approval. You cannot list vehicles yet.' });
    }

    const result = await query(
      `INSERT INTO bikes (
        name, brand, type, price_per_hour, price_per_day, price_per_week, 
        battery_range, fuel_type, availability, approved, partner_contact, partner_id, 
        description, location, image_url, rc_number, insurance_number, deposit_amount
      ) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) 
       RETURNING *`,
      [
        name, 
        brand || 'Generic', 
        type, 
        parseFloat(price_per_hour), 
        price_per_day ? parseFloat(price_per_day) : null,
        price_per_week ? parseFloat(price_per_week) : null,
        battery_range ? parseInt(battery_range) : 0, 
        fuel_type || 'none',
        true, 
        false, // Force approved = false until Admin review!
        req.user.email,
        partner.id, 
        description || '', 
        location, 
        image_url || 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600', 
        rc_number || '', 
        insurance_number || '', 
        deposit_amount ? parseFloat(deposit_amount) : 0.00
      ]
    );

    res.status(201).json({
      message: 'Vehicle listing request registered successfully! Awaiting Admin verification.',
      vehicle: result.rows[0]
    });
  } catch (error) {
    console.error('Partner list vehicle error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 5. GET PARTNER VEHICLE RENTALS
router.get('/bookings', [authenticateToken, isPartner], async (req, res) => {
  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    const bookings = await query(
      `SELECT 
        b.id as booking_id,
        b.start_time,
        b.end_time,
        b.total_price,
        b.payment_status,
        b.payment_method,
        b.status as booking_status,
        b.created_at,
        bk.name as bike_name,
        bk.image_url as bike_image,
        bk.type as bike_type,
        u.name as customer_name,
        u.email as customer_email,
        u.phone as customer_phone
       FROM bookings b
       JOIN bikes bk ON b.bike_id = bk.id
       JOIN users u ON b.user_id = u.id
       WHERE bk.partner_id = $1
       ORDER BY b.created_at DESC`,
      [partner.id]
    );

    res.json(bookings.rows);
  } catch (error) {
    console.error('Partner fetch bookings error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 6. UPDATE BOOKING RIDE STATUS (Accept / Cancel / Complete)
router.post('/bookings/:id/status', [authenticateToken, isPartner], async (req, res) => {
  const { status, otp } = req.body; // 'active', 'completed', 'cancelled'
  const bookingId = req.params.id;

  if (!status || !['active', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Valid status change is required (active, completed, cancelled).' });
  }

  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    // Verify booking belongs to this partner's vehicle
    const checkBooking = await query(
      `SELECT b.*, bk.partner_id, bk.id as vehicle_id
       FROM bookings b
       JOIN bikes bk ON b.bike_id = bk.id
       WHERE b.id = $1`,
      [bookingId]
    );

    if (checkBooking.rows.length === 0) {
      return res.status(404).json({ error: 'Booking order not found.' });
    }

    const booking = checkBooking.rows[0];
    if (booking.partner_id !== partner.id) {
      return res.status(403).json({ error: 'Access Denied. You do not own the vehicle for this rental.' });
    }

    // Validate 4-digit OTP if starting a ride
    if (status === 'active') {
      if (!otp) {
        return res.status(400).json({ error: 'Verification OTP is required to start the ride.' });
      }
      if (booking.verification_otp !== otp.toString()) {
        return res.status(400).json({ error: 'Invalid verification OTP. Please ask the rider for the 4-digit code shown on their app screen.' });
      }
    }

    // Transition state
    await query('UPDATE bookings SET status = $1 WHERE id = $2', [status, bookingId]);

    // If completed/cancelled, release the vehicle availability back to true
    if (status === 'completed' || status === 'cancelled') {
      await query('UPDATE bikes SET availability = true WHERE id = $1', [booking.vehicle_id]);
    }

    // If booking is active, log it into earnings immediately
    if (status === 'active' && booking.payment_status === 'paid') {
      const checkEarning = await query('SELECT * FROM partner_earnings WHERE booking_id = $1', [bookingId]);
      if (checkEarning.rows.length === 0) {
        const gross = parseFloat(booking.total_price);
        const commission = gross * 0.15; // 15% platform share
        const net = gross - commission;

        await query(
          `INSERT INTO partner_earnings (partner_id, booking_id, gross_amount, commission_deducted, net_amount, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [partner.id, bookingId, gross, commission, net, 'withdrawable']
        );
      }
    }

    // If booking was paid, and we completed it, log it into earnings (if not already logged)
    if (status === 'completed' && booking.payment_status === 'paid') {
      const checkEarning = await query('SELECT * FROM partner_earnings WHERE booking_id = $1', [bookingId]);
      if (checkEarning.rows.length === 0) {
        const gross = parseFloat(booking.total_price);
        const commission = gross * 0.15; // 15% platform share
        const net = gross - commission;

        await query(
          `INSERT INTO partner_earnings (partner_id, booking_id, gross_amount, commission_deducted, net_amount, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [partner.id, bookingId, gross, commission, net, 'withdrawable']
        );
      }
    }

    res.json({ message: `Ride successfully marked as ${status}!` });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 7. REQUEST SETTLEMENT WITHDRAWAL
router.post('/withdrawals', [authenticateToken, isPartner], async (req, res) => {
  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    // Verify there are withdrawable earnings
    const withdrawable = await query(
      `SELECT COALESCE(SUM(net_amount), 0) as amt 
       FROM partner_earnings 
       WHERE partner_id = $1 AND status = 'withdrawable'`,
      [partner.id]
    );

    const amount = parseFloat(withdrawable.rows[0].amt);
    if (amount <= 0) {
      return res.status(400).json({ error: 'No withdrawable funds available at this time.' });
    }

    // Settle all withdrawable earnings
    await query(
      `UPDATE partner_earnings 
       SET status = 'settled' 
       WHERE partner_id = $1 AND status = 'withdrawable'`,
      [partner.id]
    );

    // Mock record of payout
    res.json({
      message: `Withdrawal payout of ₹${amount.toFixed(2)} requested successfully! Funds will credit within 24 hours.`,
      withdrawn_amount: amount
    });
  } catch (error) {
    console.error('Withdrawal payout request error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 8. UPDATE PARTNER PROFILE & ACCOUNT DETAILS
router.put('/profile', [authenticateToken, isPartner], async (req, res) => {
  const {
    name, phone, avatar_url,
    business_name, address, gst_number, driving_license, id_proof, pincode
  } = req.body;

  if (name !== undefined && !name.trim()) {
    return res.status(400).json({ error: 'Name cannot be empty.' });
  }
  if (business_name !== undefined && !business_name.trim()) {
    return res.status(400).json({ error: 'Business Name cannot be empty.' });
  }
  if (pincode !== undefined && !pincode.trim()) {
    return res.status(400).json({ error: 'Pincode cannot be empty.' });
  }

  try {
    const partner = await getPartnerProfile(req.user.id);
    if (!partner) {
      return res.status(404).json({ error: 'Partner profile not found.' });
    }

    // Update users table details
    const userUpdate = await query(
      `UPDATE users 
       SET name = COALESCE($1, name),
           phone = COALESCE($2, phone),
           avatar_url = COALESCE($3, avatar_url)
       WHERE id = $4
       RETURNING id, name, email, role, phone, city, state, pincode, avatar_url, status, created_at`,
      [
        name !== undefined ? name : null,
        phone !== undefined ? phone : null,
        avatar_url !== undefined ? avatar_url : null,
        req.user.id
      ]
    );

    // Update partners table details
    const partnerUpdate = await query(
      `UPDATE partners 
       SET business_name = COALESCE($1, business_name),
           address = COALESCE($2, address),
           gst_number = COALESCE($3, gst_number),
           driving_license = COALESCE($4, driving_license),
           id_proof = COALESCE($5, id_proof),
           pincode = COALESCE($6, pincode)
       WHERE id = $7
       RETURNING *`,
      [
        business_name !== undefined ? business_name : null,
        address !== undefined ? address : null,
        gst_number !== undefined ? gst_number : null,
        driving_license !== undefined ? driving_license : null,
        id_proof !== undefined ? id_proof : null,
        pincode !== undefined ? pincode : null,
        partner.id
      ]
    );

    res.json({
      message: 'Profile updated successfully!',
      user: {
        ...userUpdate.rows[0],
        partner: partnerUpdate.rows[0]
      }
    });
  } catch (error) {
    console.error('Update partner profile error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
