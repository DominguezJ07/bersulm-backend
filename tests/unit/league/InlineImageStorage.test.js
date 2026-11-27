import { jest } from '@jest/globals';
import multer from 'multer';
import { InlineImageStorage } from '../../../src/shared/infrastructure/media/InlineImageStorage.js';
import { createImageStorage, _resetLoggedState } from '../../../src/shared/infrastructure/media/createImageStorage.js';
import { CloudinaryImageStorage } from '../../../src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js';
import { CreateLeagueProductUseCase } from '../../../src/domains/league/application/CreateLeagueProductUseCase.js';
import { UpdateLeagueProductUseCase } from '../../../src/domains/league/application/UpdateLeagueProductUseCase.js';
import { upload, uploadLeagueProductImage } from '../../../src/domains/league/infrastructure/league.routes.js';

describe('InlineImageStorage & League Product Base64 Handling', () => {
  let storage;

  beforeEach(() => {
    storage = new InlineImageStorage();
    _resetLoggedState();
  });

  it('genera data URL con el mimetype correcto (jpeg, png, webp)', async () => {
    const buf = Buffer.from('test-image-binary-data');

    const resJpeg = await storage.upload(buf, 'league', 'image/jpeg');
    expect(resJpeg.url).toBe(`data:image/jpeg;base64,${buf.toString('base64')}`);
    expect(resJpeg.publicId).toBeNull();

    const resPng = await storage.upload(buf, 'league', 'image/png');
    expect(resPng.url).toBe(`data:image/png;base64,${buf.toString('base64')}`);
    expect(resPng.publicId).toBeNull();

    const resWebp = await storage.upload(buf, 'league', 'image/webp');
    expect(resWebp.url).toBe(`data:image/webp;base64,${buf.toString('base64')}`);
    expect(resWebp.publicId).toBeNull();
  });

  it("rechaza 'image/gif' (400)", async () => {
    const buf = Buffer.from('gif-image-binary');

    await expect(storage.upload(buf, 'league', 'image/gif')).rejects.toMatchObject({
      statusCode: 400,
      message: 'Formato no permitido. Usa JPG, PNG o WebP'
    });
  });

  it('rechaza > 1.5 MB (413)', async () => {
    const largeBuffer = Buffer.alloc(1.5 * 1024 * 1024 + 1);

    await expect(storage.upload(largeBuffer, 'league', 'image/jpeg')).rejects.toMatchObject({
      statusCode: 413,
      message: 'La imagen es demasiado grande (máx. 1.5 MB)'
    });
  });

  it('delete(null) no lanza', async () => {
    await expect(storage.delete(null)).resolves.toBeUndefined();
    await expect(storage.delete(undefined)).resolves.toBeUndefined();
    await expect(storage.delete('any-id')).resolves.toBeUndefined();
  });

  describe('createImageStorage factory', () => {
    it('sin IMAGE_STORAGE → Inline aunque existan CLOUDINARY_*', () => {
      const envWithCloudinary = {
        CLOUDINARY_CLOUD_NAME: 'bersulm-cloud',
        CLOUDINARY_API_KEY: '123456789',
        CLOUDINARY_API_SECRET: 'secret_key'
      };

      const result = createImageStorage(envWithCloudinary);
      expect(result).toBeInstanceOf(InlineImageStorage);
    });

    it("'cloudinary' con credenciales → Cloudinary", () => {
      const envCloudinary = {
        IMAGE_STORAGE: 'cloudinary',
        CLOUDINARY_CLOUD_NAME: 'bersulm-cloud',
        CLOUDINARY_API_KEY: '123456789',
        CLOUDINARY_API_SECRET: 'secret_key'
      };

      const result = createImageStorage(envCloudinary);
      expect(result).toBeInstanceOf(CloudinaryImageStorage);
    });

    it("'cloudinary' sin credenciales → Inline", () => {
      const envWithoutCloudinary = {
        IMAGE_STORAGE: 'cloudinary',
        CLOUDINARY_CLOUD_NAME: 'bersulm-cloud'
      };

      const result = createImageStorage(envWithoutCloudinary);
      expect(result).toBeInstanceOf(InlineImageStorage);
    });

    it('retorna InlineImageStorage si env es vacío', () => {
      const result = createImageStorage({});
      expect(result).toBeInstanceOf(InlineImageStorage);
    });

    it("retorna InlineImageStorage si IMAGE_STORAGE es 'inline'", () => {
      const result = createImageStorage({
        IMAGE_STORAGE: 'inline',
        CLOUDINARY_CLOUD_NAME: 'bersulm-cloud',
        CLOUDINARY_API_KEY: '123456789',
        CLOUDINARY_API_SECRET: 'secret_key'
      });
      expect(result).toBeInstanceOf(InlineImageStorage);
    });
  });

  describe('Integración con casos de uso en modo base64', () => {
    it('crear producto con imagen genera 201 con imageUrl base64 data URL', async () => {
      const mockRepo = {
        create: jest.fn((doc) => Promise.resolve({ _id: 'prod_inline', ...doc }))
      };
      const useCase = new CreateLeagueProductUseCase(mockRepo, storage);

      const buffer = Buffer.from('sample-image');
      const product = await useCase.execute({
        name: 'Cera Fijadora',
        price: 25000,
        points: 40,
        buffer,
        mimetype: 'image/png'
      });

      expect(product.imageUrl).toMatch(/^data:image\/png;base64,/);
      expect(product.image.publicId).toBeNull();
      expect(product.imagePublicId).toBeNull();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Cera Fijadora',
          imageUrl: expect.stringMatching(/^data:image\/png;base64,/),
          image: {
            url: expect.stringMatching(/^data:image\/png;base64,/),
            publicId: null
          }
        })
      );
    });

    it('editar producto reemplazando imagen no llama delete si publicId es null', async () => {
      const existing = {
        _id: 'prod_inline',
        name: 'Cera Fijadora',
        imagePublicId: null,
        image: { url: 'data:image/jpeg;base64,olddata', publicId: null }
      };
      const mockRepo = {
        findById: jest.fn().mockResolvedValue(existing),
        update: jest.fn((id, data) => Promise.resolve({ _id: id, ...existing, ...data }))
      };
      const deleteSpy = jest.spyOn(storage, 'delete');
      const useCase = new UpdateLeagueProductUseCase(mockRepo, storage);

      const newBuffer = Buffer.from('new-image-data');
      const updated = await useCase.execute({
        id: 'prod_inline',
        name: 'Cera Fijadora Extra',
        buffer: newBuffer,
        mimetype: 'image/webp'
      });

      expect(deleteSpy).not.toHaveBeenCalled();
      expect(updated.imageUrl).toMatch(/^data:image\/webp;base64,/);
      expect(updated.image.publicId).toBeNull();
    });

    it('editar con removeImage=true no llama delete si publicId es null y setea imageUrl a null', async () => {
      const existing = {
        _id: 'prod_inline',
        name: 'Cera Fijadora',
        imagePublicId: null,
        image: { url: 'data:image/jpeg;base64,olddata', publicId: null }
      };
      const mockRepo = {
        findById: jest.fn().mockResolvedValue(existing),
        update: jest.fn((id, data) => Promise.resolve({ _id: id, ...existing, ...data }))
      };
      const deleteSpy = jest.spyOn(storage, 'delete');
      const useCase = new UpdateLeagueProductUseCase(mockRepo, storage);

      const updated = await useCase.execute({
        id: 'prod_inline',
        removeImage: true
      });

      expect(deleteSpy).not.toHaveBeenCalled();
      expect(updated.imageUrl).toBeNull();
      expect(updated.image.url).toBeNull();
    });
  });

  describe('uploadLeagueProductImage multer middleware', () => {
    let mockReq;
    let mockRes;
    let next;

    beforeEach(() => {
      mockReq = {};
      mockRes = {
        statusCode: 200,
        body: null,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(data) {
          this.body = data;
          return this;
        }
      };
      next = jest.fn();
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('llama next() si multer procesa el archivo exitosamente', () => {
      jest.spyOn(upload, 'single').mockReturnValueOnce((_req, _res, cb) => cb(null));

      uploadLeagueProductImage(mockReq, mockRes, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(mockRes.statusCode).toBe(200);
    });

    it('rechaza formato no permitido (GIF) con 400', () => {
      const filterErr = new Error('Formato no permitido. Usa JPG, PNG o WebP');
      jest.spyOn(upload, 'single').mockReturnValueOnce((_req, _res, cb) => cb(filterErr));

      uploadLeagueProductImage(mockReq, mockRes, next);

      expect(mockRes.statusCode).toBe(400);
      expect(mockRes.body.success).toBe(false);
      expect(mockRes.body.message).toMatch(/Formato no permitido/i);
      expect(next).not.toHaveBeenCalled();
    });

    it('rechaza archivos mayores a 3 MB con 413', () => {
      const multerErr = new multer.MulterError('LIMIT_FILE_SIZE');
      jest.spyOn(upload, 'single').mockReturnValueOnce((_req, _res, cb) => cb(multerErr));

      uploadLeagueProductImage(mockReq, mockRes, next);

      expect(mockRes.statusCode).toBe(413);
      expect(mockRes.body.success).toBe(false);
      expect(mockRes.body.message).toMatch(/supera el tamaño permitido/i);
      expect(next).not.toHaveBeenCalled();
    });
  });
});
