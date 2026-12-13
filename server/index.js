import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { initDB } from './db.js';
import authRoutes from './routes/auth.js';
import leadRoutes from './routes/leads.js';
import toyRoutes from './routes/toys.js';
import orderRoutes from './routes/orders.js';
import userRoutes from './routes/users.js';
import categoryRoutes from './routes/categories.js';
import videoRoutes from './routes/videos.js';
import couponRoutes from './routes/coupons.js';
import reviewRoutes from './routes/reviews.js';
import gameBookRoutes from './routes/gameBooks.js';
import studyBookRoutes from './routes/studyBooks.js';
import drawingBookRoutes from './routes/drawingBooks.js';
import certificateRoutes from './routes/certificates.js';
import paymentRoutes from './routes/payments.js';
import adminPortalAuthRoutes from './routes/adminPortalAuth.js';
import adminPortalUserRoutes from './routes/adminPortalUsers.js';
import adminPortalAuditRoutes from './routes/adminPortalAudit.js';
import adminPortalAccountingRoutes from './routes/adminPortalAccounting.js';
import { initAdminCronScheduler } from './adminCronService.js';

dotenv.config();

// Startup env validation
if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET not set — using insecure default. Set it in server/.env!');
}
if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASS) {
  console.warn('⚠️  Email (EMAIL_USER / EMAIL_APP_PASS) not configured — OTP emails will not be sent.');
}
if (!process.env.GOOGLE_CLIENT_ID) {
  console.warn('⚠️  GOOGLE_CLIENT_ID not set — Google Sign-In will be disabled.');
}
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.warn('⚠️  Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) not set in server/.env — real payments require live keys.');
}

const app = express();
const PORT = process.env.PORT || 5000;

// Trust reverse proxy headers (Cloudflare, Nginx, Render, Vercel)
// Ensures correct client IP identification for rate limiters
app.set('trust proxy', 1);

// Middleware
const DEFAULT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'https://pandanest.in',
  'http://pandanest.in',
  'https://www.pandanest.in',
  'http://www.pandanest.in',
  'https://admin.pandanest.in',
  'http://admin.pandanest.in'
];

const envOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : [];

const ALLOWED_ORIGINS = Array.from(new Set([...DEFAULT_ORIGINS, ...envOrigins]));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (Postman, same-origin reverse-proxy, curl)
    if (!origin || ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.pandanest.in')) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} is not allowed.`));
    }
  },
  credentials: true
}));
app.use(express.json({
  limit: '15mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Rate limiting — OTP endpoint: max 5 requests per IP per 15 minutes
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests from this device. Please wait 15 minutes before trying again.' }
});
app.use('/api/auth/send-otp', otpLimiter);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'Pandanest.in API',
    time: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/toys', toyRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/game-books', gameBookRoutes);
app.use('/api/study-books', studyBookRoutes);
app.use('/api/drawing-books', drawingBookRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/payments', paymentRoutes);

// Dedicated Admin Portal (admin.pandanest.in) APIs
app.use('/api/admin-portal/auth', adminPortalAuthRoutes);
app.use('/api/admin-portal/users', adminPortalUserRoutes);
app.use('/api/admin-portal/audit-logs', adminPortalAuditRoutes);
app.use('/api/admin-portal/accounting', adminPortalAccountingRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Each image must be under 10MB.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Too many images selected. Please upload up to 15 images at a time.' });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // Handle Express body-parser entity too large
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large. Please reduce payload or image size.' });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// Start Server and Database
async function startServer() {
  await initDB();
  initAdminCronScheduler();
  app.listen(PORT, () => {
    console.log(`🚀 Pandanest Server running on http://localhost:${PORT}`);
    console.log(`🌐 API ready for Pandanest.in storefront and admin`);
  });
}

startServer().catch(err => {
  console.error('🚨 Fatal startup error — server could not start:', err);
  process.exit(1);
});
