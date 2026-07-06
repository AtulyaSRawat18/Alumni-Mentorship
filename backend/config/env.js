require('dotenv').config({ quiet: true });

function required(name) {
    const value = String(process.env[name] || '').trim();
    if (!value) throw new Error(`${name} is required.`);
    return value;
}

function optional(name) {
    const value = String(process.env[name] || '').trim();
    return value || null;
}

function integer(name, fallback) {
    const raw = optional(name);
    if (raw === null && fallback !== undefined) return fallback;
    const value = Number(raw);
    if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer.`);
    return value;
}

function boolean(name, fallback) {
    const raw = optional(name);
    if (raw === null && fallback !== undefined) return fallback;
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    throw new Error(`${name} must be true or false.`);
}

function trustProxy(name) {
    const raw = required(name);
    if (raw === 'false') return false;
    const value = Number(raw);
    if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be false or a positive integer.`);
    return value;
}

const nodeEnv = required('NODE_ENV');
const isProduction = nodeEnv === 'production';
const sameSite = required('SESSION_COOKIE_SAME_SITE').toLowerCase();

if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('SESSION_COOKIE_SAME_SITE must be lax, strict, or none.');
}

const secureCookie = boolean('SESSION_COOKIE_SECURE');
if (isProduction && !secureCookie) throw new Error('SESSION_COOKIE_SECURE must be true in production.');
if (sameSite === 'none' && !secureCookie) throw new Error('SameSite=None requires SESSION_COOKIE_SECURE=true.');
if (isProduction && sameSite !== 'none') throw new Error('SESSION_COOKIE_SAME_SITE must be none in production.');
if (!isProduction && secureCookie) throw new Error('SESSION_COOKIE_SECURE must be false in development.');
if (!isProduction && sameSite !== 'lax') throw new Error('SESSION_COOKIE_SAME_SITE must be lax in development.');

const sessionSecret = required('SESSION_SECRET');
if (isProduction && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters in production.');
}

const clientUrls = required('CLIENT_URL')
    .split(',')
    .map(value => value.trim().replace(/\/$/, ''))
    .filter(Boolean);
const proxySetting = trustProxy('TRUST_PROXY');
if (isProduction && !proxySetting) throw new Error('TRUST_PROXY must be enabled in production.');

module.exports = {
    nodeEnv,
    isProduction,
    port: integer('PORT'),
    clientUrls,
    session: {
        secret: sessionSecret,
        name: required('SESSION_COOKIE_NAME'),
        secure: secureCookie,
        sameSite,
        maxAge: integer('SESSION_COOKIE_MAX_AGE_MS'),
        domain: optional('SESSION_COOKIE_DOMAIN') || undefined
    },
    trustProxy: proxySetting,
    database: {
        connectionString: optional('DATABASE_URL'),
        host: optional('DB_HOST'),
        port: optional('DB_PORT') ? integer('DB_PORT') : null,
        database: optional('DB_NAME'),
        user: optional('DB_USER'),
        password: optional('DB_PASSWORD'),
        ssl: boolean('DB_SSL', false),
        max: integer('DB_POOL_MAX', 10),
        idleTimeoutMillis: integer('DB_IDLE_TIMEOUT_MS', 30000),
        connectionTimeoutMillis: integer('DB_CONNECTION_TIMEOUT_MS', 10000)
    }
};
