const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    res.status(404);
    next(error);
};

const errorHandler = (err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

    // Check if error is formatted with a specific code, otherwise default
    const code = err.code || (statusCode === 404 ? 'NOT_FOUND' : 'SERVER_ERROR');

    res.status(statusCode);
    res.json({
        message: err.message,
        code: code,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

export { notFound, errorHandler };
