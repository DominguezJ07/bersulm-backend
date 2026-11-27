import { jest } from '@jest/globals';
import {
  validateCreateReview,
  validateReviewStatus,
  validateUpdateProfile,
  validateChangePassword,
  validateCancelAdminAppointment,
  validateUpdateGalleryItem
} from '../../src/shared/middlewares/validators.js';
import { ReviewController } from '../../src/domains/reviews/infrastructure/ReviewController.js';

describe('Review Validations and ReviewController', () => {
  let mockRes;

  beforeEach(() => {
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
  });

  const runValidators = async (validators, req) => {
    for (let i = 0; i < validators.length - 1; i++) {
      await new Promise((resolve) => {
        validators[i](req, mockRes, resolve);
      });
    }
    // Last handler is handleValidationErrors
    validators[validators.length - 1](req, mockRes, () => {});
  };

  describe('validateCreateReview', () => {
    it('review con rating 7 → 400', async () => {
      const req = {
        body: {
          rating: 7,
          comment: 'Excelente servicio y atención'
        },
        params: {},
        query: {},
        headers: {}
      };

      await runValidators(validateCreateReview, req);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toMatchObject({
        success: false,
        message: 'Validation failed',
        errors: expect.arrayContaining([expect.objectContaining({ field: 'rating' })])
      });
    });

    it('rejects short comment (< 10 chars) with 400', async () => {
      const req = {
        body: {
          rating: 5,
          comment: 'Corto'
        },
        params: {},
        query: {},
        headers: {}
      };

      await runValidators(validateCreateReview, req);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.body).toMatchObject({
        success: false,
        errors: expect.arrayContaining([expect.objectContaining({ field: 'comment' })])
      });
    });

    it('accepts valid rating 5 and comment', async () => {
      let nextCalled = false;
      const req = {
        body: {
          rating: 5,
          comment: 'Servicio impecable y puntual'
        },
        params: {},
        query: {},
        headers: {}
      };

      for (let i = 0; i < validateCreateReview.length - 1; i++) {
        await new Promise((resolve) => {
          validateCreateReview[i](req, mockRes, resolve);
        });
      }
      validateCreateReview[validateCreateReview.length - 1](req, mockRes, () => {
        nextCalled = true;
      });

      expect(nextCalled).toBe(true);
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('validateReviewStatus', () => {
    it('rejects invalid action with 400', async () => {
      const req = {
        params: { id: '507f1f77bcf86cd799439011' },
        body: { action: 'delete' },
        query: {},
        headers: {}
      };

      await runValidators(validateReviewStatus, req);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });
  });

  describe('validateUpdateProfile and validateChangePassword', () => {
    it('rejects invalid profile name length with 400', async () => {
      const req = {
        body: { name: 'A' }, // min is 2
        params: {},
        query: {},
        headers: {}
      };

      await runValidators(validateUpdateProfile, req);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('rejects new password < 6 chars with 400', async () => {
      const req = {
        body: { currentPassword: 'oldSecretPassword', newPassword: '123' },
        params: {},
        query: {},
        headers: {}
      };

      await runValidators(validateChangePassword, req);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('validates cancelAdmin appointment reason length', async () => {
      const req = {
        params: { id: '507f1f77bcf86cd799439011' },
        body: { reason: 'a'.repeat(501) },
        query: {},
        headers: {}
      };

      await runValidators(validateCancelAdminAppointment, req);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('validates updateGalleryItem fields and rejects invalid category', async () => {
      const req = {
        params: { id: '507f1f77bcf86cd799439011' },
        body: { category: 'categoria-inexistente' },
        query: {},
        headers: {}
      };

      await runValidators(validateUpdateGalleryItem, req);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });
  });

  describe('ReviewController.create - authorName y avatar', () => {
    it('Las reseñas nuevas muestran el nombre del cliente desde req.user.name', async () => {
      const mockCreateUC = {
        execute: jest.fn().mockImplementation((payload) => Promise.resolve({ _id: 'rev1', ...payload }))
      };
      const mockUserRepo = {
        findById: jest.fn()
      };

      const controller = new ReviewController({
        createUseCase: mockCreateUC,
        userRepository: mockUserRepo
      });

      const req = {
        user: { id: 'u1', name: 'Carlos Gomez', avatar: 'https://example.com/avatar.jpg' },
        body: { rating: 5, comment: 'Excelente corte de cabello' }
      };

      await controller.create(req, mockRes);

      expect(mockCreateUC.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          authorName: 'Carlos Gomez',
          authorAvatar: 'https://example.com/avatar.jpg'
        })
      );
      expect(mockUserRepo.findById).not.toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });

    it('busca el usuario en el repositorio si req.user.name no está presente y remueve avatar base64', async () => {
      const mockCreateUC = {
        execute: jest.fn().mockImplementation((payload) => Promise.resolve({ _id: 'rev1', ...payload }))
      };
      const mockUserRepo = {
        findById: jest.fn().mockResolvedValue({
          _id: 'u2',
          name: 'Maria Rodriguez',
          avatar: 'data:image/jpeg;base64,/9j/4AAQSkZJRg...'
        })
      };

      const controller = new ReviewController({
        createUseCase: mockCreateUC,
        userRepository: mockUserRepo
      });

      const req = {
        user: { id: 'u2' }, // sin name ni avatar
        body: { rating: 4, comment: 'Muy buena experiencia general' }
      };

      await controller.create(req, mockRes);

      expect(mockUserRepo.findById).toHaveBeenCalledWith('u2');
      expect(mockCreateUC.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          authorName: 'Maria Rodriguez',
          authorAvatar: null // stripped base64 avatar
        })
      );
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });
  });
});
