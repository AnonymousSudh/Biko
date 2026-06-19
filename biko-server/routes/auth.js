const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// In-memory OTP storage for simulator
const mockOtpStore = {};

// 1. SEND OTP (Simulated Mobile SMS verification)
router.post('/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ error: 'Phone number is required.' });
  }

  // Generate 4-digit code
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  mockOtpStore[phone] = { code, expires: Date.now() + 5 * 60 * 1000 };

  console.log(`[SMS OTP SIMULATOR] Sent to ${phone} -> Code: [${code}]`);

  res.json({
    message: 'OTP sent successfully (Simulated)',
    phone,
    debugOtp: code // Return OTP in response for easy mobile debugging/testing!
  });
});

// 2. VERIFY OTP
router.post('/verify-otp', async (req, res) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone number and OTP code are required.' });
  }

  const record = mockOtpStore[phone];
  if (!record || record.expires < Date.now()) {
    return res.status(400).json({ error: 'OTP code expired or not found. Please request a new one.' });
  }

  if (record.code !== otp) {
    return res.status(400).json({ error: 'Invalid OTP code. Please try again.' });
  }

  delete mockOtpStore[phone];
  res.json({ message: 'Mobile verification successful!' });
});

// 3. REGISTER USER (Step 1: Credentials)
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields (name, email, password) are required.' });
  }

  const targetRole = role || 'user'; // 'user', 'partner'

  try {
    const userExist = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (userExist.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await query(
      `INSERT INTO users (name, email, password, role) 
       VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at`,
      [name, email.toLowerCase(), hashedPassword, targetRole]
    );

    const user = newUser.rows[0];

    // Sign JWT
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'Step 1 registration successful!',
      token,
      user,
    });
  } catch (error) {
    console.error('Registration Step 1 error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 4. COMPLETE REGISTER / UPDATE PROFILE (Step 2: Profile details)
router.post('/register-step2', authenticateToken, async (req, res) => {
  const { name, phone, city, state, pincode, avatar_url } = req.body;

  try {
    const updateResult = await query(
      `UPDATE users 
       SET name = COALESCE($1, name), phone = $2, city = $3, state = $4, pincode = $5, avatar_url = $6
       WHERE id = $7
       RETURNING id, name, email, role, phone, city, state, pincode, avatar_url, status, created_at`,
      [name || null, phone, city, state, pincode, avatar_url || null, req.user.id]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    res.json({
      message: 'Profile details saved successfully!',
      user: updateResult.rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 5. LOGIN USER
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const user = result.rows[0];

    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'Your account has been suspended by operations. Please contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // If partner, check onboarding verification status
    let partnerInfo = null;
    if (user.role === 'partner') {
      const partnerRes = await query('SELECT * FROM partners WHERE user_id = $1', [user.id]);
      if (partnerRes.rows.length > 0) {
        partnerInfo = partnerRes.rows[0];
      }
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
        avatar_url: user.avatar_url,
        status: user.status,
        created_at: user.created_at,
        partner: partnerInfo
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 6. GET USER PROFILE
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, phone, city, state, pincode, avatar_url, status, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = result.rows[0];

    let partnerInfo = null;
    if (user.role === 'partner') {
      const partnerRes = await query('SELECT * FROM partners WHERE user_id = $1', [user.id]);
      if (partnerRes.rows.length > 0) {
        partnerInfo = partnerRes.rows[0];
      }
    }

    res.json({
      ...user,
      partner: partnerInfo
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

module.exports = router;
