const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const path = require('path'); 
const fs = require('fs');  // Add this

const formRoutes = require('./routes/forms');
const responseRoutes = require('./routes/responses');

const app = express();

// ✅ FIX: Add fallback port
const PORT = process.env.PORT || 5000;

// ✅ FIX: Get __dirname correctly
const __dirname = path.resolve();

// ✅ FIX: Better CORS configuration
app.use(cors({
  origin: [
    'https://form-builder-0jjh.onrender.com',
    'http://localhost:3000',
    'http://localhost:5173'
  ],
  credentials: true
}));

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => {
  console.error('❌ MongoDB Connection Error:', err);
  process.exit(1);
});

// Routes
app.use('/api/forms', formRoutes);
app.use('/api/responses', responseRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    service: 'Form Builder API'
  });
});

// Debug endpoint
app.get('/api/debug', (req, res) => {
  const buildPath = path.join(__dirname, 'frontend/build');
  
  try {
    const exists = fs.existsSync(buildPath);
    const files = exists ? fs.readdirSync(buildPath) : [];
    
    res.json({
      server: 'running',
      buildExists: exists,
      buildPath: buildPath,
      files: files.slice(0, 10), // Show first 10 files
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ FIX: Update path to 'build' not 'dist'
app.use(express.static(path.join(__dirname, 'frontend/build')));

// React app fallback
app.get('*', (req, res) => {
  // Skip API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  
  res.sendFile(path.join(__dirname, 'frontend/build', 'index.html'), (err) => {
    if (err) {
      console.error('Error serving React app:', err.message);
      res.status(500).send('Error loading application');
    }
  });
});

// ✅ FIX: Bind to 0.0.0.0
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`✅ Backend: https://form-builder-0jjh.onrender.com`);
});