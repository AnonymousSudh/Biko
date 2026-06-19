const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');

// 1. VALIDATE PROMO CODE (Public / Helper)
router.post('/validate-coupon', authenticateToken, async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ error: 'Promo coupon code is required.' });
  }

  try {
    const result = await query('SELECT * FROM coupons WHERE code = $1', [code.toUpperCase()]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid coupon code. Coupon does not exist.' });
    }

    const coupon = result.rows[0];
    if (new Date(coupon.expiry_date) < new Date()) {
      return res.status(400).json({ error: 'This coupon has expired.' });
    }

    if (coupon.used_count >= coupon.usage_limit) {
      return res.status(400).json({ error: 'This coupon usage limit has been exceeded.' });
    }

    res.json({
      message: 'Promo coupon code applied successfully!',
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discount_percentage: parseFloat(coupon.discount_percentage),
        max_discount: parseFloat(coupon.max_discount)
      }
    });
  } catch (error) {
    console.error('Coupon validation error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 2. CREATE BOOKING (Pending Payment)
router.post('/', authenticateToken, async (req, res) => {
  const { bike_id, start_time, end_time, coupon_code, payment_method } = req.body;
  const user_id = req.user.id;

  if (!bike_id || !start_time || !end_time) {
    return res.status(400).json({ error: 'bike_id, start_time, and end_time are required.' });
  }

  try {
    const start = new Date(start_time);
    const end = new Date(end_time);

    if (start >= end) {
      return res.status(400).json({ error: 'Start time must be before end time.' });
    }

    if (start < new Date(Date.now() - 15 * 60 * 1000)) {
      return res.status(400).json({ error: 'Cannot book in the past.' });
    }

    // 1. Fetch vehicle specifications
    const bikeRes = await query('SELECT * FROM bikes WHERE id = $1', [bike_id]);
    if (bikeRes.rows.length === 0) {
      return res.status(404).json({ error: 'Vehicle asset not found.' });
    }

    const bike = bikeRes.rows[0];

    // 2. Check for overlapping PAID bookings
    const overlapRes = await query(
      `SELECT * FROM bookings 
       WHERE bike_id = $1 
         AND payment_status = 'paid'
         AND status != 'cancelled'
         AND (
           (start_time <= $2 AND end_time > $2) OR
           (start_time < $3 AND end_time >= $3) OR
           (start_time >= $2 AND end_time <= $3)
         )`,
      [bike_id, start, end]
    );

    if (overlapRes.rows.length > 0) {
      return res.status(400).json({ error: 'This vehicle is already booked for the selected time range.' });
    }

    // 3. Dynamic pricing calculations (Hours vs Days vs Weeks)
    const durationMs = end.getTime() - start.getTime();
    const durationHours = Math.ceil(durationMs / (1000 * 60 * 60));
    const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));
    const durationWeeks = Math.ceil(durationMs / (1000 * 60 * 60 * 24 * 7));

    let basePrice = 0;
    let rateApplied = 'hourly';

    if (durationWeeks >= 1 && bike.price_per_week) {
      basePrice = durationWeeks * parseFloat(bike.price_per_week);
      rateApplied = 'weekly';
    } else if (durationDays >= 1 && bike.price_per_day) {
      basePrice = durationDays * parseFloat(bike.price_per_day);
      rateApplied = 'daily';
    } else {
      basePrice = durationHours * parseFloat(bike.price_per_hour);
      rateApplied = 'hourly';
    }

    // Include mandatory security deposit
    let finalPrice = basePrice + parseFloat(bike.deposit_amount || 0);

    // 4. Validate and apply coupon if provided
    let appliedCouponId = null;
    let discountDeducted = 0;

    if (coupon_code) {
      const couponCheck = await query('SELECT * FROM coupons WHERE code = $1', [coupon_code.toUpperCase()]);
      if (couponCheck.rows.length > 0) {
        const coupon = couponCheck.rows[0];
        const isNotExpired = new Date(coupon.expiry_date) > new Date();
        const hasUsesLeft = coupon.used_count < coupon.usage_limit;

        if (isNotExpired && hasUsesLeft) {
          appliedCouponId = coupon.id;
          discountDeducted = basePrice * (parseFloat(coupon.discount_percentage) / 100);
          const maxDiscount = parseFloat(coupon.max_discount);
          if (discountDeducted > maxDiscount) {
            discountDeducted = maxDiscount;
          }
          finalPrice = Math.max(0, basePrice - discountDeducted) + parseFloat(bike.deposit_amount || 0);
          
          // Increment coupon used_count
          await query('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [coupon.id]);
        }
      }
    }

    // 5. Save Reservation to Database
    const result = await query(
      `INSERT INTO bookings (user_id, bike_id, start_time, end_time, total_price, payment_status, payment_method, status, coupon_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [user_id, bike_id, start, end, finalPrice, 'pending', payment_method || 'UPI', 'pending', appliedCouponId]
    );

    const booking = result.rows[0];

    res.status(201).json({
      message: 'Booking created successfully! Proceeding to payments gateway.',
      booking: {
        ...booking,
        bike_name: bike.name,
        image_url: bike.image_url,
        rate_applied: rateApplied,
        base_rental: basePrice,
        security_deposit: parseFloat(bike.deposit_amount || 0),
        discount: discountDeducted
      },
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. GET CURRENT USER TRIP LOG
router.get('/user', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT 
        b.*, 
        bk.name as bike_name, 
        bk.type as bike_type, 
        bk.image_url, 
        bk.price_per_hour,
        bk.location as pickup_hub,
        COALESCE(c.code, '') as applied_coupon
       FROM bookings b
       JOIN bikes bk ON b.bike_id = bk.id 
       LEFT JOIN coupons c ON b.coupon_id = c.id
       WHERE b.user_id = $1 
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch user bookings error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. GET ALL BOOKINGS (Admin Only)
router.get('/admin', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT b.*, bk.name as bike_name, bk.type as bike_type, bk.price_per_hour, u.name as user_name, u.email as user_email
       FROM bookings b
       JOIN bikes bk ON b.bike_id = bk.id 
       JOIN users u ON b.user_id = u.id 
       ORDER BY b.created_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch admin bookings error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 5. CONFIRM PAYMENT (Simulate Razorpay API hooks)
router.post('/:id/pay', authenticateToken, async (req, res) => {
  const { payment_details } = req.body;

  try {
    const bookingRes = await query('SELECT * FROM bookings WHERE id = $1', [req.params.id]);
    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Booking order details not found.' });
    }

    const booking = bookingRes.rows[0];

    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized payment confirmation check.' });
    }

    if (booking.payment_status === 'paid') {
      return res.status(400).json({ error: 'This booking has already been paid.' });
    }

    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

    // Set payment paid, keep status pending, and generate verification_otp
    const updatedBooking = await query(
      `UPDATE bookings 
       SET payment_status = 'paid', status = 'pending', verification_otp = $2
       WHERE id = $1 RETURNING *`,
      [req.params.id, otpCode]
    );

    // Block vehicle availability
    await query('UPDATE bikes SET availability = false WHERE id = $1', [booking.bike_id]);

    // Send notification for user with OTP info
    await query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)`,
      [
        booking.user_id, 
        'Payment Confirmed! 🎫', 
        `Your payment was verified. Physical verification OTP is [${otpCode}]. Swipe "Start Ride" at the hub to view.`
      ]
    );

    res.json({
      message: 'Payment verified successfully. Ride is now ACTIVE!',
      booking: updatedBooking.rows[0],
      transaction_id: payment_details?.transaction_id || 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
    });
  } catch (error) {
    console.error('Confirm payment error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
