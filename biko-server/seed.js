const { pool } = require('./db');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  console.log('Starting comprehensive BIKO database seeding...');
  try {
    // 1. Enable UUID extension
    await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
    console.log('✔ UUID extension ensured.');

    // 2. Drop existing tables to start fresh
    await pool.query('DROP TABLE IF EXISTS notifications CASCADE;');
    await pool.query('DROP TABLE IF EXISTS partner_earnings CASCADE;');
    await pool.query('DROP TABLE IF EXISTS reviews CASCADE;');
    await pool.query('DROP TABLE IF EXISTS bookings CASCADE;');
    await pool.query('DROP TABLE IF EXISTS bikes CASCADE;');
    await pool.query('DROP TABLE IF EXISTS partners CASCADE;');
    await pool.query('DROP TABLE IF EXISTS coupons CASCADE;');
    await pool.query('DROP TABLE IF EXISTS users CASCADE;');
    console.log('✔ Stale relational tables dropped.');

    // 3. Create Users Table
    await pool.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'user', -- 'user', 'partner', 'admin'
        phone VARCHAR(20),
        city VARCHAR(100),
        state VARCHAR(100),
        pincode VARCHAR(20),
        avatar_url VARCHAR(255),
        status VARCHAR(20) DEFAULT 'active', -- 'active', 'blocked'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Users table created.');

    // 4. Create Partners Table
    await pool.query(`
      CREATE TABLE partners (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        business_name VARCHAR(150) NOT NULL,
        address TEXT,
        gst_number VARCHAR(50),
        driving_license VARCHAR(100),
        id_proof VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
        pincode VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Partners table created.');

    // 5. Create Coupons Table
    await pool.query(`
      CREATE TABLE coupons (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        code VARCHAR(50) UNIQUE NOT NULL,
        discount_percentage DECIMAL(5,2) NOT NULL,
        max_discount DECIMAL(10,2) NOT NULL,
        expiry_date TIMESTAMP NOT NULL,
        usage_limit INT DEFAULT 100,
        used_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Coupons table created.');

    // 6. Create Bikes (Vehicles) Table
    await pool.query(`
      CREATE TABLE bikes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) NOT NULL,
        brand VARCHAR(100) DEFAULT 'Generic',
        type VARCHAR(50) NOT NULL, -- 'electric', 'scooter', 'ev_scooter', 'mountain', 'cruiser', 'road', 'bicycle', 'hybrid'
        price_per_hour DECIMAL(10,2) NOT NULL,
        price_per_day DECIMAL(10,2),
        price_per_week DECIMAL(10,2),
        battery_range INT DEFAULT 0, -- in Km
        fuel_type VARCHAR(20) DEFAULT 'none', -- 'electric', 'petrol', 'none'
        availability BOOLEAN DEFAULT TRUE,
        approved BOOLEAN DEFAULT TRUE,
        partner_contact VARCHAR(255),
        partner_id UUID REFERENCES partners(id) ON DELETE SET NULL,
        description TEXT,
        location VARCHAR(100),
        image_url TEXT,
        rc_number VARCHAR(100),
        insurance_number VARCHAR(100),
        deposit_amount DECIMAL(10,2) DEFAULT 0.00,
        rejection_reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Bikes (Vehicles) table created.');

    // 7. Create Bookings Table
    await pool.query(`
      CREATE TABLE bookings (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        bike_id UUID REFERENCES bikes(id) ON DELETE CASCADE,
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NOT NULL,
        total_price DECIMAL(10,2) NOT NULL,
        payment_status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'paid', 'failed'
        payment_method VARCHAR(50) DEFAULT 'UPI', -- 'UPI', 'card', 'cash'
        status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'active', 'completed', 'cancelled'
        coupon_id UUID REFERENCES coupons(id) ON DELETE SET NULL,
        verification_otp VARCHAR(4),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Bookings table created.');

    // 8. Create Reviews Table
    await pool.query(`
      CREATE TABLE reviews (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        bike_id UUID REFERENCES bikes(id) ON DELETE CASCADE,
        rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Reviews table created.');

    // 9. Create Partner Earnings Table
    await pool.query(`
      CREATE TABLE partner_earnings (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        partner_id UUID REFERENCES partners(id) ON DELETE CASCADE,
        booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
        gross_amount DECIMAL(10,2) NOT NULL,
        commission_deducted DECIMAL(10,2) NOT NULL,
        net_amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(20) DEFAULT 'withdrawable', -- 'withdrawable', 'settled'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Partner Earnings table created.');

    // 10. Create Notifications Table
    await pool.query(`
      CREATE TABLE notifications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✔ Notifications table created.');

    // --- SEEDING RECORDS ---

    // Hashes for default credentials
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('admin123', salt);
    const partnerPasswordHash = await bcrypt.hash('partner123', salt);
    const userPasswordHash = await bcrypt.hash('user123', salt);

    // Seed Master Admin
    const adminRes = await pool.query(
      `INSERT INTO users (name, email, password, role, phone, city, state, pincode) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      ['BIKO Operations Controller', 'admin@biko.com', adminPasswordHash, 'admin', '+91 9999911111', 'Bengaluru', 'Karnataka', '560001']
    );
    console.log('✔ Seeded Admin User with ID:', adminRes.rows[0].id);

    // Seed Partner User & Onboarding Profile (Active approved partner)
    const partnerUserRes = await pool.query(
      `INSERT INTO users (name, email, password, role, phone, city, state, pincode) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      ['Rajesh Patel (GreenFleet)', 'partner@biko.com', partnerPasswordHash, 'partner', '+91 9888877777', 'Mumbai', 'Maharashtra', '400001']
    );
    const partnerId = partnerUserRes.rows[0].id;
    
    const partnerProfileRes = await pool.query(
      `INSERT INTO partners (user_id, business_name, address, gst_number, driving_license, id_proof, status, pincode)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      [partnerId, 'GreenFleet Rentals Ltd.', 'Indiranagar Hub, Bangalore', '29AAAAA0000A1Z5', 'DL-123456789012', 'Aadhar-444455556666', 'approved', '560038']
    );
    const partnerObjId = partnerProfileRes.rows[0].id;
    console.log('✔ Seeded Active Partner Profile with ID:', partnerObjId);

    // Seed Unapproved Partner (For admin onboarding checks)
    const pendingPartnerUserRes = await pool.query(
      `INSERT INTO users (name, email, password, role, phone, city, state, pincode) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      ['Simran Kaur', 'simran@biko.com', partnerPasswordHash, 'partner', '+91 8777766666', 'Delhi', 'Delhi', '110001']
    );
    await pool.query(
      `INSERT INTO partners (user_id, business_name, address, gst_number, driving_license, id_proof, status, pincode)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
      [pendingPartnerUserRes.rows[0].id, 'Simran e-Rides', 'Connaught Place Dock, Delhi', '07BBBBB1111B1Z2', 'DL-987654321098', 'Aadhar-999988887777', 'pending', '110001']
    );
    console.log('✔ Seeded Pending Partner Simran Kaur.');

    // Seed Regular Customer User
    const userRes = await pool.query(
      `INSERT INTO users (name, email, password, role, phone, city, state, pincode) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      ['Sudhanshu Kumar', 'user@biko.com', userPasswordHash, 'user', '+91 7666655555', 'Bengaluru', 'Karnataka', '560038']
    );
    const userId = userRes.rows[0].id;
    console.log('✔ Seeded Standard Customer with ID:', userId);

    // Seed Promo Coupons
    const coupon1 = await pool.query(
      `INSERT INTO coupons (code, discount_percentage, max_discount, expiry_date, usage_limit)
       VALUES ($1, $2, $3, $4, $5) RETURNING id;`,
      ['WELCOME25', 25.00, 150.00, new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 500]
    );
    const coupon2 = await pool.query(
      `INSERT INTO coupons (code, discount_percentage, max_discount, expiry_date, usage_limit)
       VALUES ($1, $2, $3, $4, $5) RETURNING id;`,
      ['ECODRIVE', 15.00, 100.00, new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), 100]
    );
    console.log('✔ Seeded Active Promo Coupons.');

    // Seed Vehicles (Bikes & EVs & Bicycles)
    const seedVehicles = [
      {
        name: 'Volt e-Stallion X',
        brand: 'Volt',
        type: 'electric',
        price_per_hour: 95.00,
        price_per_day: 599.00,
        price_per_week: 2999.00,
        battery_range: 120,
        fuel_type: 'electric',
        availability: true,
        approved: true,
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'Premium smart electric cycle with dual throttle/pedal-assist mode, long-lasting battery, and in-built GPS tracking.',
        location: 'Indiranagar Metro Hub',
        image_url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&q=80&w=600',
        rc_number: 'KA-03-EX-1234',
        insurance_number: 'INS-888999777',
        deposit_amount: 500.00
      },
      {
        name: 'Trek Everest Pro',
        brand: 'Trek',
        type: 'mountain',
        price_per_hour: 70.00,
        price_per_day: 399.00,
        price_per_week: 1999.00,
        battery_range: 0,
        fuel_type: 'none',
        availability: true,
        approved: true,
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'High-performance off-road mountain bicycle with hydraulic disc brakes and a 21-speed gear layout.',
        location: 'Connaught Place Station',
        image_url: 'https://images.unsplash.com/photo-1579374465471-f9252c1fe7ce?auto=format&fit=crop&q=80&w=600',
        rc_number: 'N/A (Bicycle)',
        insurance_number: 'N/A (Bicycle)',
        deposit_amount: 200.00
      },
      {
        name: 'Alpha Cruiser 300',
        brand: 'Alpha',
        type: 'cruiser',
        price_per_hour: 45.00,
        price_per_day: 299.00,
        price_per_week: 1499.00,
        battery_range: 0,
        fuel_type: 'none',
        availability: true,
        approved: true,
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'Classic single-speed cruiser cycle with a leather spring-seat, front basket, and soft-grip handlebars.',
        location: 'Marine Drive Promenade',
        image_url: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600',
        rc_number: 'N/A (Bicycle)',
        insurance_number: 'N/A (Bicycle)',
        deposit_amount: 0.00
      },
      {
        name: 'Ather 450X (EV)',
        brand: 'Ather',
        type: 'ev_scooter',
        price_per_hour: 120.00,
        price_per_day: 799.00,
        price_per_week: 3999.00,
        battery_range: 146,
        fuel_type: 'electric',
        availability: true,
        approved: true,
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'Intelligent electric scooter with warp speed throttle mode, Android dash console, and instant pickup.',
        location: 'MG Road Central Dock',
        image_url: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&q=80&w=600',
        rc_number: 'KA-51-EF-5678',
        insurance_number: 'INS-11223344',
        deposit_amount: 1500.00
      },
      {
        name: 'Vespa VXL 150',
        brand: 'Vespa',
        type: 'scooter',
        price_per_hour: 80.00,
        price_per_day: 499.00,
        price_per_week: 2499.00,
        battery_range: 0,
        fuel_type: 'petrol',
        availability: true,
        approved: true,
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'Vintage styled Italian scooter with monocoque steel chassis, retro lighting, and comfortable city ride handling.',
        location: 'Indiranagar Metro Hub',
        image_url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&q=80&w=600',
        rc_number: 'KA-03-HL-9012',
        insurance_number: 'INS-55667788',
        deposit_amount: 1000.00
      },
      // Partner Listing (Unapproved) to test admin approval UI
      {
        name: 'Honda Activa 6G (Petrol)',
        brand: 'Honda',
        type: 'scooter',
        price_per_hour: 50.00,
        price_per_day: 349.00,
        price_per_week: 1799.00,
        battery_range: 0,
        fuel_type: 'petrol',
        availability: false,
        approved: false, // Under admin review!
        partner_contact: 'partner@biko.com',
        partner_id: partnerObjId,
        description: 'Reliable daily workhorse scooter. Smooth engine, superb mileage, and perfect for light errands.',
        location: 'Indiranagar Metro Hub',
        image_url: 'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838?auto=format&fit=crop&q=80&w=600',
        rc_number: 'KA-04-AB-9876',
        insurance_number: 'INS-99008811',
        deposit_amount: 500.00
      }
    ];

    const bikeIds = [];
    for (const v of seedVehicles) {
      const bikeRes = await pool.query(
        `INSERT INTO bikes (name, brand, type, price_per_hour, price_per_day, price_per_week, battery_range, fuel_type, availability, approved, partner_contact, partner_id, description, location, image_url, rc_number, insurance_number, deposit_amount) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING id;`,
        [v.name, v.brand, v.type, v.price_per_hour, v.price_per_day, v.price_per_week, v.battery_range, v.fuel_type, v.availability, v.approved, v.partner_contact, v.partner_id, v.description, v.location, v.image_url, v.rc_number, v.insurance_number, v.deposit_amount]
      );
      if (v.approved) {
        bikeIds.push(bikeRes.rows[0].id);
      }
    }
    console.log(`✔ Seeded ${seedVehicles.length} vehicles.`);

    // Seed Bookings
    const bookingRes = await pool.query(
      `INSERT INTO bookings (user_id, bike_id, start_time, end_time, total_price, payment_status, payment_method, status, coupon_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id;`,
      [
        userId, 
        bikeIds[0], // Volt e-Stallion X
        new Date(Date.now() - 4 * 60 * 60 * 1000), // Started 4 hrs ago
        new Date(Date.now() + 2 * 60 * 60 * 1000), // Ending in 2 hrs
        380.00,
        'paid',
        'UPI',
        'active',
        coupon2.rows[0].id // Applied ECODRIVE
      ]
    );
    const activeBookingId = bookingRes.rows[0].id;

    // Completed Booking
    const completedBookingRes = await pool.query(
      `INSERT INTO bookings (user_id, bike_id, start_time, end_time, total_price, payment_status, payment_method, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id;`,
      [
        userId, 
        bikeIds[2], // Alpha Cruiser 300
        new Date(Date.now() - 28 * 60 * 60 * 1000), 
        new Date(Date.now() - 24 * 60 * 60 * 1000), 
        180.00,
        'paid',
        'card',
        'completed'
      ]
    );
    const completedBookingId = completedBookingRes.rows[0].id;

    // Pending Paid Booking (Ready for pickup)
    const pendingBookingRes = await pool.query(
      `INSERT INTO bookings (user_id, bike_id, start_time, end_time, total_price, payment_status, payment_method, status, verification_otp)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id;`,
      [
        userId, 
        bikeIds[1], // Trek Everest Pro
        new Date(Date.now() + 1 * 60 * 60 * 1000), 
        new Date(Date.now() + 7 * 60 * 60 * 1000), 
        399.00,
        'paid',
        'UPI',
        'pending',
        '1234'
      ]
    );
    await pool.query('UPDATE bikes SET availability = false WHERE id = $1', [bikeIds[1]]);

    console.log('✔ Seeded Booking History.');

    // Seed Reviews
    await pool.query(
      `INSERT INTO reviews (user_id, bike_id, rating, comment)
       VALUES ($1, $2, $3, $4);`,
      [userId, bikeIds[0], 5, 'Absolutely spectacular e-bike! Pedal assist was incredibly punchy and made Indiranagar hills a breeze. Highly recommended!']
    );
    await pool.query(
      `INSERT INTO reviews (user_id, bike_id, rating, comment)
       VALUES ($1, $2, $3, $4);`,
      [userId, bikeIds[2], 4, 'Very comfortable seat, great for riding along the shoreline at Marine Drive. Had a lovely evening.']
    );
    console.log('✔ Seeded Reviews.');

    // Seed Partner Earnings
    // Earnings calculation: 85% of total price goes to Partner, 15% platform commission
    const gross1 = 380.00;
    const comm1 = (gross1 * 0.15);
    const net1 = gross1 - comm1;
    await pool.query(
      `INSERT INTO partner_earnings (partner_id, booking_id, gross_amount, commission_deducted, net_amount, status)
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [partnerObjId, activeBookingId, gross1, comm1, net1, 'withdrawable']
    );

    const gross2 = 180.00;
    const comm2 = (gross2 * 0.15);
    const net2 = gross2 - comm2;
    await pool.query(
      `INSERT INTO partner_earnings (partner_id, booking_id, gross_amount, commission_deducted, net_amount, status)
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [partnerObjId, completedBookingId, gross2, comm2, net2, 'settled']
    );
    console.log('✔ Seeded Partner Earnings accounts.');

    // Seed Notifications
    await pool.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3);`,
      [userId, 'Welcome to BIKO!', 'Ready to start rolling? Discover vehicles near you and start your emission-free cruise.']
    );
    await pool.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3);`,
      [userId, 'Booking Confirmed', 'Your booking for Volt e-Stallion X has been approved! Use telemetry code [9982] to unlock keyless.']
    );
    console.log('✔ Seeded Notifications.');

    console.log('\n=============================================');
    console.log('✔ SEEDING COMPLETE SUCCESSFULLY!');
    console.log('=============================================\n');

  } catch (error) {
    console.error('CRITICAL Error seeding BIKO database:', error);
  } finally {
    await pool.end();
  }
};

// If executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
