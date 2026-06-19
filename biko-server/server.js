const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const authRouter = require('./routes/auth');
const bikesRouter = require('./routes/bikes');
const bookingsRouter = require('./routes/bookings');
const partnersRouter = require('./routes/partners');
const adminRouter = require('./routes/admin');

const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());

// Body parser with size limit for base64 uploads
app.use(express.json({ limit: '50mb' }));

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Serve uploads folder statically
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/bikes', bikesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/partners', partnersRouter);
app.use('/api/admin', adminRouter);

// Base64 file upload endpoint
app.post('/api/upload', (req, res) => {
  const { name, base64 } = req.body;

  if (!name || !base64) {
    return res.status(400).json({ error: 'File name and base64 content are required.' });
  }

  try {
    // Extract base64 data (strip prefix data:image/png;base64,) safely using string split
    if (!base64.startsWith('data:')) {
      return res.status(400).json({ error: 'Invalid base64 payload prefix.' });
    }

    const parts = base64.split(';base64,');
    if (parts.length !== 2) {
      return res.status(400).json({ error: 'Invalid base64 payload format.' });
    }

    const fileBuffer = Buffer.from(parts[1], 'base64');
    const safeName = `${Date.now()}-${name.replace(/[^a-zA-Z0-9.\-_]/g, '')}`;
    const filePath = path.join(uploadsDir, safeName);

    // Save file
    fs.writeFileSync(filePath, fileBuffer);

    // Build public URL (using host from request headers)
    const host = req.get('host') || `localhost:${PORT}`;
    const protocol = req.protocol;
    const fileUrl = `${protocol}://${host}/uploads/${safeName}`;

    res.status(201).json({
      message: 'Upload successful',
      url: fileUrl,
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'Failed to write file to local disk.' });
  }
});

// Health Check
app.get(['/', '/api', '/api/'], (req, res) => {
  res.json({
    status: 'online',
    service: 'BIKO API Server',
    message: 'Welcome to BIKO Smart Bike Rental application backend!',
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('API Error:', err.stack);
  res.status(500).json({ error: 'Something went wrong inside the server!' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`BIKO API Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`=========================================`);
});
