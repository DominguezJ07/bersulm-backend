import mongoose from 'mongoose';

export const errorHandler = (err, req, res, _next) => {
  const logger = req.log || console;

  if (err.statusCode) {
    const code = Number.isInteger(err.statusCode) ? err.statusCode : parseInt(err.statusCode, 10) || 500;
    return res.status(code).json({ success: false, message: err.message, code: err.code ?? err.name });
  }

  if (err.name === 'CastError' || err instanceof mongoose.Error.CastError) {
    logger.warn({ err }, 'Cast error');
    return res.status(400).json({ success: false, message: 'Identificador inválido', code: 'CastError' });
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res
        .status(413)
        .json({ success: false, message: 'La imagen supera el tamaño permitido', code: 'LIMIT_FILE_SIZE' });
    }
    return res.status(400).json({ success: false, message: err.message || 'Error de archivo', code: err.code });
  }

  if (err.message && err.message.includes('Solo se permiten imágenes')) {
    return res.status(400).json({ success: false, message: err.message, code: 'FileFilterError' });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    logger.warn({ err }, 'Mongoose validation error');
    return res.status(400).json({ success: false, message: err.message, code: 'ValidationError' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    logger.warn({ err }, 'Malformed JSON');
    return res.status(400).json({ success: false, message: 'Malformed JSON', code: 'SyntaxError' });
  }

  if (err.code && err.code === 11000) {
    logger.warn({ err }, 'Duplicate key error');
    return res.status(409).json({ success: false, message: 'Duplicate key error', code: 'DuplicateKey' });
  }

  if (err.name && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
    return res.status(401).json({ success: false, message: err.message, code: err.name });
  }

  logger.error({ err }, 'Unhandled error');
  res.status(500).json({ success: false, message: 'Error interno del servidor', code: 'InternalError' });
};
