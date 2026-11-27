import { jest } from '@jest/globals';
import multer from 'multer';
import mongoose from 'mongoose';
import { errorHandler } from '../../src/shared/middlewares/errorHandler.js';
import { sendError } from '../../src/shared/infrastructure/http/sendError.js';
import { ValidationError, NotFoundError } from '../../src/shared/domain/DomainError.js';

describe('Error Handling and sendError', () => {
  let mockReq;
  let mockRes;
  let mockNext;

  beforeEach(() => {
    mockReq = {
      log: {
        error: jest.fn(),
        warn: jest.fn(),
        info: jest.fn()
      },
      id: 'req-test-123'
    };

    mockRes = {
      statusCode: 200,
      body: null,
      status: jest.fn().mockImplementation(function (code) {
        this.statusCode = code;
        return this;
      }),
      json: jest.fn().mockImplementation(function (data) {
        this.body = data;
        return this;
      })
    };

    mockNext = jest.fn();
  });

  describe('errorHandler middleware', () => {
    it('maps mongoose CastError to 400 "Identificador inválido"', () => {
      const castErr = new mongoose.Error.CastError('ObjectId', 'abc', 'id');
      errorHandler(castErr, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toEqual({
        success: false,
        code: 'CastError',
        message: 'Identificador inválido'
      });
    });

    it('maps MulterError LIMIT_FILE_SIZE to 413 "La imagen supera el tamaño permitido"', () => {
      const multerErr = new multer.MulterError('LIMIT_FILE_SIZE');
      errorHandler(multerErr, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(413);
      expect(mockRes.body).toEqual({
        success: false,
        code: 'LIMIT_FILE_SIZE',
        message: 'La imagen supera el tamaño permitido'
      });
    });

    it('maps fileFilter error (solo imágenes) to 400', () => {
      const fileFilterErr = new Error('Solo se permiten imágenes (jpeg, png, webp)');
      errorHandler(fileFilterErr, mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toEqual({
        success: false,
        code: 'FileFilterError',
        message: 'Solo se permiten imágenes (jpeg, png, webp)'
      });
    });
  });

  describe('sendError utility', () => {
    it('returns custom statusCode and message for DomainError', () => {
      const notFound = new NotFoundError('Servicio no encontrado');
      sendError(mockRes, mockReq, notFound);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.body).toEqual({
        success: false,
        message: 'Servicio no encontrado'
      });

      const validationErr = new ValidationError('Datos inválidos');
      sendError(mockRes, mockReq, validationErr);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toEqual({
        success: false,
        message: 'Datos inválidos'
      });
    });

    it('maps CastError to 400 "Identificador inválido"', () => {
      const castErr = new mongoose.Error.CastError('ObjectId', 'xyz', 'id');
      sendError(mockRes, mockReq, castErr);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toEqual({
        success: false,
        message: 'Identificador inválido'
      });
    });

    it('logs unexpected error via req.log.error and responds with 500 without leaking details', () => {
      const internalErr = new Error('Secret database password leaked in error');
      sendError(mockRes, mockReq, internalErr);

      expect(mockReq.log.error).toHaveBeenCalledWith({ err: internalErr }, 'Internal Server Error');
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.body).toEqual({
        success: false,
        message: 'Error interno del servidor'
      });
      expect(mockRes.body.message).not.toContain('Secret database password');
    });
  });

  describe('validateMongoIdParam validation middleware', () => {
    it('rejects non-mongoId parameter with 400 "Validation failed" and "Identificador inválido"', async () => {
      const { validateMongoIdParam } = await import('../../src/shared/middlewares/validators.js');
      const req = {
        params: { id: 'abc' },
        query: {},
        body: {},
        headers: {}
      };

      // Run express-validator chain
      await new Promise((resolve) => {
        validateMongoIdParam[0](req, mockRes, resolve);
      });
      validateMongoIdParam[1](req, mockRes, () => {});

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toMatchObject({
        success: false,
        message: 'Validation failed',
        errors: expect.arrayContaining([expect.objectContaining({ field: 'id', message: 'Identificador inválido' })])
      });
    });
  });
});
