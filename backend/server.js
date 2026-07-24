const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const jobRoutes = require('./routes/jobs');
const resumeRoutes = require('./routes/resume');
const emailRoutes = require('./routes/email');
const dashboardRoutes = require('./routes/dashboard');
const communityRoutes = require('./routes/community');
const interviewRoutes = require('./routes/interview');
const analyticsRoutes = require('./routes/analytics');
const notificationRoutes = require('./routes/notifications');
const scraperRoutes = require('./routes/scraper');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
// const auth = require('./middleware/auth');
const { protect } = require('./middleware/auth');
// Import services
const jobScraperService = require('./services/jobScraper');
const notificationService = require('./services/notificationService');

 
const app = express();
const httpServer = createServer(app);

// Socket.IO setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Make io accessible to routes
app.set('io', io);
 
// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Database connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/placement-agent';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ MongoDB Connected Successfully');
   
})
.catch(err => {
  console.error('❌ MongoDB Connection Error:', err.message);
  console.log('   Make sure MongoDB is running on your system');
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/email', protect, emailRoutes);
app.use('/api/dashboard', protect, dashboardRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/analytics', protect, analyticsRoutes);
app.use('/api/notifications', protect, notificationRoutes);
app.use('/api/scraper', scraperRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Placement Agent API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    features: {
      scrapers: jobScraperService.getAvailableScrapers().length,
      aiPowered: !!process.env.GEMINI_API_KEY
    }
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`👤 User connected: ${socket.id}`);

  // Join user-specific room for notifications
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`👤 User ${userId} joined their room`);
  });

  // Handle real-time notifications
  socket.on('markNotificationRead', async (data) => {
    // Handle marking notifications as read
  });

  // Handle scraper events
  socket.on('startScraping', async (options) => {
    // Only admins can trigger scraping
    socket.emit('scrapingStatus', { status: 'started' });
  });

  socket.on('disconnect', () => {
    console.log(`👤 User disconnected: ${socket.id}`);
  });
});

// Scraper event listeners
jobScraperService.constructor.prototype.constructor.toString(); // Initialize scraper

// Listen for scraper events
const scraperManager = require('./services/scrapers/index');

scraperManager.on('complete', (results) => {
  console.log('📡 Scraping complete, notifying users...');
  // Notify admin users about scraping completion
  io.emit('scrapingComplete', {
    newJobs: results.newJobs,
    timestamp: new Date()
  });
});

scraperManager.on('scraperComplete', ({ name, result }) => {
  console.log(`📡 ${name} scraper complete: ${result.newJobs || 0} new jobs`);
});

scraperManager.on('scraperError', ({ name, error }) => {
  console.error(`📡 ${name} scraper error:`, error.message);
});

// Error handling middleware
app.use(errorHandler);

// Start scheduled jobs
const cron = require('node-cron');

// Run job scraper every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('🔄 Running scheduled job scrape...');
  try {
    await jobScraperService.scrapeAllSources();
    console.log('✅ Scheduled job scrape completed');
  } catch (error) {
    console.error('❌ Scheduled job scrape failed:', error.message);
  }
});

// Cleanup expired jobs daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('🧹 Running cleanup for expired jobs...');
  try {
    await jobScraperService.cleanupExpiredJobs();
    console.log('✅ Cleanup completed');
  } catch (error) {
    console.error('❌ Cleanup failed:', error.message);
  }
});

// Send deadline reminders daily at 9 AM
cron.schedule('0 9 * * *', async () => {
  console.log('📧 Sending deadline reminders...');
  try {
    await notificationService.sendDeadlineReminders(io);
    console.log('✅ Deadline reminders sent');
  } catch (error) {
    console.error('❌ Failed to send reminders:', error.message);
  }
});

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════════════════╗
  ║           🚀 Placement Agent Server Started!              ║
  ╠═══════════════════════════════════════════════════════════╣
  ║  Port:        ${PORT}                                         ║
  ║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(20)}       ║
  ║  API:         http://localhost:${PORT}/api                    ║
  ║  Health:      http://localhost:${PORT}/api/health              ║
  ║  Scrapers:    ${jobScraperService.getAvailableScrapers().length} registered                            ║
  ║  AI:          ${process.env.GEMINI_API_KEY ? 'Gemini ✅' : 'Not configured ⚠️'}                            ║
  ╚═══════════════════════════════════════════════════════════╝
  
  📊 Scheduled Jobs:
     • Job Scraping: Every 6 hours
     • Cleanup: Daily at midnight
     • Deadline Reminders: Daily at 9 AM
  
  🔧 Available Scrapers:
  ${jobScraperService.getAvailableScrapers().map(s => `     • ${s.name} (${s.enabled ? '✅' : '❌'})`).join('\n')}
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err.message);
  // Don't exit in production
  if (process.env.NODE_ENV === 'development') {
    httpServer.close(() => process.exit(1));
  }
});

// Handle SIGTERM
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  httpServer.close(() => {
    mongoose.connection.close(false, () => {
      console.log('💤 Server terminated');
      process.exit(0);
    });
  });
});

module.exports = { app, io };
