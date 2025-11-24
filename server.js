const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const fetch = require('node-fetch');
const https = require('https');
const fs = require('fs');
const cors = require('cors');
const path = require('path');

const app = express();

// Enable CORS for all origins
app.use(cors());

// Configure multer for memory storage (Render.com has limited disk access)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Create an HTTPS agent that accepts self-signed certificates
const httpsAgent = new https.Agent({
  rejectUnauthorized: false // Accept self-signed certificates
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'TrashDash Upload Proxy',
    status: 'Running',
    endpoints: {
      upload: '/upload',
      health: '/health'
    },
    forwardsTo: 'https://pdf.svweb.dev:3010/upload',
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'trashdash-proxy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Proxy upload endpoint
app.post('/upload', upload.single('filepond'), async (req, res) => {
  const startTime = Date.now();

  try {
    console.log('📥 Received upload request');
    console.log('Headers:', req.headers['content-type']);
    console.log('Body fields:', Object.keys(req.body));
    console.log('File:', req.file ? `${req.file.originalname} (${req.file.size} bytes)` : 'No file');

    // Validate file was received
    if (!req.file) {
      console.error('No file received in request');
      return res.status(400).json({
        error: 'No file received',
        details: 'The filepond field is required'
      });
    }

    // Create FormData for forwarding
    const formData = new FormData();

    // Add file from memory buffer
    formData.append('filepond', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    // Add all other form fields
    Object.keys(req.body).forEach(key => {
      formData.append(key, req.body[key]);
    });

    console.log('📤 Forwarding to: https://pdf.svweb.dev:3010/upload');
    console.log('Form fields being forwarded:', Object.keys(req.body));

    // Forward to actual server
    const response = await fetch('https://pdf.svweb.dev:3010/upload', {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders(),
      agent: httpsAgent,
      timeout: 30000 // 30 second timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Upload server error:', response.status, errorText);
      return res.status(response.status).json({
        error: 'Upload server error',
        status: response.status,
        details: errorText
      });
    }

    const result = await response.json();
    const duration = Date.now() - startTime;

    console.log('✅ Upload successful');
    console.log(`⏱️ Processing time: ${duration}ms`);
    console.log('Cloudinary URL:', result.urlNoOverlay);

    // Send response back
    res.json(result);

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error('❌ Proxy error:', error.message);
    console.error(`⏱️ Failed after: ${duration}ms`);

    res.status(500).json({
      error: 'Proxy server error',
      message: error.message,
      duration: duration
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Endpoint ${req.path} does not exist`,
    availableEndpoints: ['/upload', '/health', '/']
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 TrashDash Upload Proxy Server');
  console.log(`📡 Listening on port ${PORT}`);
  console.log(`🔄 Forwarding to: https://pdf.svweb.dev:3010/upload`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'production'}`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
});