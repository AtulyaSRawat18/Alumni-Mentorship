function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
}

function errorHandler(error, req, res, next) {
    const statusCode = error.statusCode || error.status || 500;
    const hideMessage = process.env.NODE_ENV === 'production' && statusCode >= 500;

    const response = {
        success: false,
        message: hideMessage ? 'Internal server error' : error.message || 'Internal server error'
    };

    if (error.errors) response.errors = error.errors;
    res.status(statusCode).json(response);
}

module.exports = {
    notFoundHandler,
    errorHandler
};
