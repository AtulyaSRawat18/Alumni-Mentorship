const LOCAL_DEVELOPMENT_ORIGIN = 'http://localhost:5173';

function normalizeOrigin(origin) {
    try {
        return new URL(origin).origin;
    } catch (error) {
        return null;
    }
}

function isVercelPreviewOrigin(origin) {
    const normalized = normalizeOrigin(origin);
    if (!normalized) return false;

    const url = new URL(normalized);
    return url.protocol === 'https:'
        && !url.port
        && url.hostname !== 'vercel.app'
        && url.hostname.endsWith('.vercel.app');
}

function isAllowedOrigin(origin, config) {
    // Requests without Origin include health checks and server-to-server calls.
    if (!origin) return true;

    const normalized = normalizeOrigin(origin);
    if (!normalized) return false;

    if (config.clientUrls.includes(normalized)) return true;
    if (!config.isProduction && normalized === LOCAL_DEVELOPMENT_ORIGIN) return true;

    // Vercel preview hostnames are generated for every deployment, so exact
    // allowlists cannot cover them. Only HTTPS subdomains of vercel.app match.
    if (config.isProduction && isVercelPreviewOrigin(normalized)) return true;

    return false;
}

function createCorsOptions(config) {
    return {
        // Credentialed requests cannot use Access-Control-Allow-Origin: *.
        // The callback reflects only origins accepted by the validator.
        origin(origin, callback) {
            if (isAllowedOrigin(origin, config)) return callback(null, true);
            const error = new Error('Origin is not allowed by CORS.');
            error.statusCode = 403;
            return callback(error);
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        optionsSuccessStatus: 204
    };
}

module.exports = {
    LOCAL_DEVELOPMENT_ORIGIN,
    isVercelPreviewOrigin,
    isAllowedOrigin,
    createCorsOptions
};
