const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const readRateLimitConfig = require('./config/rateLimit');
const readHttpSecurityConfig = require('./config/httpSecurity');
const createLimiter = require('./middleware/rateLimit');

const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/authRoutes');
const testRoutes = require('./routes/testRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
const limits = readRateLimitConfig(process.env);
const security = readHttpSecurityConfig(process.env);
const configErrors = [...limits.errors, ...security.errors];
if (configErrors.length) throw new Error(configErrors.join('; '));
app.set('trust proxy', limits.trustProxy);

// Core middleware
app.use(helmet({
  strictTransportSecurity: security.isProduction,
  contentSecurityPolicy: {
    directives: { upgradeInsecureRequests: security.isProduction ? [] : null },
  },
}));
app.use(cors({
  origin: security.origins,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  exposedHeaders: ['RateLimit', 'RateLimit-Policy', 'Retry-After'],
  credentials: false,
}));
app.use('/api/health', healthRoutes);

// Run before JSON parsing so malformed login and registration requests count.
app.use('/api', createLimiter(limits.general, { trustProxy: limits.trustProxy }));
app.post('/api/auth/login', createLimiter(limits.login, { login: true, trustProxy: limits.trustProxy }));
app.post('/api/auth/register', createLimiter(limits.registration, { trustProxy: limits.trustProxy }));
app.use(express.json({ limit: '100kb' }));

// Routes
app.use('/api/auth', authRoutes);
if (!security.isProduction) app.use('/api/test', testRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/budgets', budgetRoutes);

// 404 handler (must come after all valid routes)
app.use(notFound);

// Centralized error handler (must be last)
app.use(errorHandler);

module.exports = app;
