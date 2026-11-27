import mongoose from 'mongoose';

/**
 * Consistent error response handler across all controllers.
 * @param {import('express').Response} res
 * @param {import('express').Request} req
 * @param {Error & { statusCode?: number, code?: string }} error
 */
export function sendError(res, req, error) {
  if (error && error.statusCode) {
    const code = Number.isInteger(error.statusCode) ? error.statusCode : parseInt(error.statusCode, 10) || 500;
    return res.status(code).json({
      success: false,
      message: error.message,
      ...(error.code ? { code: error.code } : {})
    });
  }

  if (error && (error.name === 'CastError' || error instanceof mongoose.Error.CastError)) {
    return res.status(400).json({
      success: false,
      message: 'Identificador inválido'
    });
  }

  const logger = req?.log || console;
  if (typeof logger.error === 'function') {
    logger.error({ err: error }, 'Internal Server Error');
  }

  return res.status(500).json({
    success: false,
    message: 'Error interno del servidor'
  });
}
