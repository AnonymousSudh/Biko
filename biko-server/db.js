const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const poolConfig = {
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  port: process.env.DB_PORT,
};

if (process.env.DB_PASSWORD) {
  poolConfig.password = process.env.DB_PASSWORD;
}

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  console.log('PostgreSQL database connected successfully');
  pool.query('ALTER TABLE bikes ADD COLUMN IF NOT EXISTS rejection_reason TEXT;')
    .then(() => {
      console.log('✔ Database schema: rejection_reason column ensured in bikes table.');
    })
    .catch(err => {
      console.error('Error ensuring rejection_reason column exists:', err);
    });
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
