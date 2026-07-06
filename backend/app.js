const express = require('express');
const cors = require('cors');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const env = require('./config/env');
const { pool } = require('./config/db');

const authRoutes = require('./routes/auth.routes');
const mentorRoutes = require('./routes/mentor.routes');
const bookingRoutes = require('./routes/booking.routes');
const postRoutes = require('./routes/post.routes');
const commentRoutes = require('./routes/comment.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();
app.disable('x-powered-by');

if (env.trustProxy) app.set('trust proxy', env.trustProxy);

app.use(cors({
    origin(origin, callback) {
        if (!origin || env.clientUrls.includes(origin.replace(/\/$/, ''))) return callback(null, true);
        const error = new Error('Origin is not allowed by CORS.');
        error.statusCode = 403;
        return callback(error);
    },
    credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
    if (req.body === undefined || req.body === null) req.body = {};
    next();
});

app.use(session({
    store: new pgSession({
        pool,
        tableName: 'user_sessions',
        createTableIfMissing: true
    }),
    name: env.session.name,
    secret: env.session.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: env.session.sameSite,
        secure: env.session.secure,
        maxAge: env.session.maxAge,
        domain: env.session.domain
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
