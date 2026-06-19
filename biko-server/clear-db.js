const { pool } = require('./db');
const bcrypt = require('bcryptjs');

const clearDatabase = async () => {
  console.log('Starting total database clear...');
  try {
    // 1. Truncate all tables in cascade order to delete all rows
    console.log('Truncating all tables and resetting sequences...');
    await pool.query('TRUNCATE TABLE notifications, partner_earnings, reviews, bookings, bikes, partners, coupons, users RESTART IDENTITY CASCADE;');
    console.log('✔ All existing user, partner, vehicle, booking, review, and payout data deleted.');

    // 2. Re-seed ONLY the default Admin account so they can log in to approve newly registered partners
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('admin123', salt);

    console.log('Registering system admin user (admin@biko.com / admin123)...');
    const adminRes = await pool.query(
      `INSERT INTO users (name, email, password, role, phone, city, state, pincode) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      ['BIKO Operations Controller', 'admin@biko.com', adminPasswordHash, 'admin', '+91 9999911111', 'Bengaluru', 'Karnataka', '560001']
    );
    console.log('✔ System Admin User registered with ID:', adminRes.rows[0].id);

    console.log('\n=============================================');
    console.log('✔ DATABASE FULLY CLEARED SUCCESSFULLY!');
    console.log('=============================================');
  } catch (error) {
    console.error('❌ Failed to clear database:', error);
  } finally {
    await pool.end();
  }
};

clearDatabase();
