require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const session = require('express-session');

const authRoutes = require('./routes/auth.routes');
const mentorRoutes = require('./routes/mentor.routes');
const bookingRoutes = require('./routes/booking.routes');
const postRoutes = require('./routes/post.routes');
const commentRoutes = require('./routes/comment.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && (!process.env.SESSION_SECRET || !process.env.CLIENT_ORIGIN)) {
    throw new Error('SESSION_SECRET and CLIENT_ORIGIN must be configured in production.');
}

app.disable('x-powered-by');

if (isProduction) {
    app.set('trust proxy', 1);
}

app.use(cors({
    origin: process.env.CLIENT_ORIGIN || true,
    credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
    if (req.body === undefined || req.body === null) req.body = {};
    next();
});

app.use(session({
    secret: process.env.SESSION_SECRET || 'development_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: 1000 * 60 * 60 * 24
    }
}));

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Alumni Mentorship Platform API is running'
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Health check passed'
    });
});

app.use('/auth', authRoutes);
app.use('/mentors', mentorRoutes);
app.use('/bookings', bookingRoutes);
app.use('/forum', postRoutes);
app.use('/comments', commentRoutes);
app.use('/dashboard', dashboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
