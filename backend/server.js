const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const path = require('path'); 

const formRoutes = require('./routes/forms');
const responseRoutes = require('./routes/responses');

const app = express();

// ✅ FIX 1: Add fallback port
const PORT = process.env.PORT || 5000;

// ✅ FIX 2: Correct variable name
const __dirname = path.resolve();

// ✅ FIX 3: Better CORS configuration
const allowedOrigins = [
  'https://form-builder-0jjh.onrender.com',
  'http://localhost:3000',
  'http://localhost:5173', // Vite dev server
  'http://localhost:5000'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      return callback(new Error('Not allowed by CORS'));
    }
  },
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
  process.exit(1); // Exit if DB connection fails
});

// Routes
app.use('/api/forms', formRoutes);
app.use('/api/responses', responseRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    service: 'Form Builder API',
    version: '1.0.0'
  });
});

// Debug endpoint to check build files
app.get('/api/debug', (req, res) => {
  const fs = require('fs');
  const buildPath = path.join(__dirname, 'frontend/dist');
  
  try {
    const exists = fs.existsSync(buildPath);
    const files = exists ? fs.readdirSync(buildPath) : [];
    
    res.json({
      server: 'running',
      buildExists: exists,
      buildPath: buildPath,
      files: files,
      env: {
        NODE_ENV: process.env.NODE_ENV,
        PORT: PORT,
        hasMongoURI: !!process.env.MONGODB_URI
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ FIX 4: Serve static files
app.use(express.static(path.join(__dirname, "frontend/dist")));

// ✅ FIX 5: React app fallback with proper error handling
app.get('*', (req, res, next) => {
  // Don't serve React for API routes
  if (req.path.startsWith('/api/')) {
    return next(); // Let API routes handle 404
  }
  
  res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"), (err) => {
    if (err) {
      console.error('❌ Error serving React app:', err.message);
      
      // If React app not built, show helpful message
      if (err.code === 'ENOENT') {
        return res.status(404).send(`
          <h1>React App Not Found</h1>
          <p>Please build the frontend first:</p>
          <pre>cd frontend && npm run build</pre>
          <p>Expected path: ${path.join(__dirname, "frontend", "dist", "index.html")}</p>
        `);
      }
      
      res.status(500).send('Error loading application');
    }
  });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.stack);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ✅ FIX 6: Bind to 0.0.0.0 for Render
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`✅ Backend API: https://form-builder-0jjh.onrender.com/api`);
  console.log(`✅ Frontend: https://form-builder-0jjh.onrender.com`);
  console.log(`🌍 Health check: https://form-builder-0jjh.onrender.com/api/health`);
  console.log(`🔧 Debug info: https://form-builder-0jjh.onrender.com/api/debug`);
});