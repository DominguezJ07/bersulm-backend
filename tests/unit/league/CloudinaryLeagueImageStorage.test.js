import { jest } from '@jest/globals';
import { CloudinaryImageStorage } from '../../../src/shared/infrastructure/cloudinary/CloudinaryImageStorage.js';
import { CreateLeagueProductUseCase } from '../../../src/domains/league/application/CreateLeagueProductUseCase.js';
import { UpdateLeagueProductUseCase } from '../../../src/domains/league/application/UpdateLeagueProductUseCase.js';

describe('CloudinaryImageStorage & Product Image Handling', () => {
  let mockCloudinaryService;
  let imageStorage;

  beforeEach(() => {
    mockCloudinaryService = {
      uploadBuffer: jest.fn().mockResolvedValue({
        secure_url: 'https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg',
        public_id: 'league/1730000000-abc123',
        url: 'https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg'
      }),
      deleteByPublicId: jest.fn().mockResolvedValue()
    };
    imageStorage = new CloudinaryImageStorage(mockCloudinaryService);
  });

  it('upload usa carpeta "league" y genera publicId con prefijo league/', async () => {
    const buffer = Buffer.from('test image bytes');
    const result = await imageStorage.upload(buffer, 'league');

    expect(mockCloudinaryService.uploadBuffer).toHaveBeenCalledWith(
      buffer,
      'league',
      expect.stringMatching(/^league\/\d+-[a-z0-9]+$/)
    );
    expect(result).toEqual({
      url: 'https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg',
      publicId: 'league/1730000000-abc123'
    });
  });

  it('si Cloudinary falla o no devuelve secure_url registra error y responde con DomainError 502', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockCloudinaryService.uploadBuffer.mockRejectedValueOnce(new Error('Invalid Cloudinary API credentials'));

    const buffer = Buffer.from('test image bytes');
    await expect(imageStorage.upload(buffer, 'league')).rejects.toMatchObject({
      statusCode: 502,
      message: 'No se pudo subir la imagen'
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith('League product image upload failed:', expect.any(Error));
    consoleErrorSpy.mockRestore();
  });

  it('si Cloudinary devuelve respuesta sin secure_url lanza error 502', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockCloudinaryService.uploadBuffer.mockResolvedValueOnce({ secure_url: null });

    const buffer = Buffer.from('test image bytes');
    await expect(imageStorage.upload(buffer, 'league')).rejects.toMatchObject({
      statusCode: 502,
      message: 'No se pudo subir la imagen'
    });

    consoleErrorSpy.mockRestore();
  });

  it('delete llama a deleteByPublicId de Cloudinary', async () => {
    await imageStorage.delete('league/test-public-id');
    expect(mockCloudinaryService.deleteByPublicId).toHaveBeenCalledWith('league/test-public-id');
  });

  it('Crear producto con imagen → 201 y imageUrl con https://res.cloudinary.com/...', async () => {
    const mockRepo = {
      create: jest.fn((doc) => Promise.resolve({ _id: 'prod_1', ...doc }))
    };
    const useCase = new CreateLeagueProductUseCase(mockRepo, imageStorage);

    const buffer = Buffer.from('image buffer');
    const product = await useCase.execute({
      name: 'Gel Fijador',
      price: 20000,
      points: 25,
      buffer
    });

    expect(product.imageUrl).toBe('https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg');
    expect(mockRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Gel Fijador',
        imageUrl: 'https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg'
      })
    );
  });

  it('Crear sin imagen → 201 sin imageUrl', async () => {
    const mockRepo = {
      create: jest.fn((doc) => Promise.resolve({ _id: 'prod_2', ...doc }))
    };
    const useCase = new CreateLeagueProductUseCase(mockRepo, imageStorage);

    const product = await useCase.execute({
      name: 'Toalla Bersulm',
      price: 15000,
      points: 10
    });

    expect(product.imageUrl).toBeUndefined();
    expect(mockRepo.create).toHaveBeenCalledWith(
      expect.not.objectContaining({
        imageUrl: expect.anything()
      })
    );
  });

  it('Editar cambiando la imagen → se borra la anterior en Cloudinary', async () => {
    const existing = {
      _id: 'prod_1',
      name: 'Gel Fijador',
      imagePublicId: 'league/old_public_id',
      image: { url: 'https://old.url', publicId: 'league/old_public_id' }
    };
    const mockRepo = {
      findById: jest.fn().mockResolvedValue(existing),
      update: jest.fn((id, data) => Promise.resolve({ _id: id, ...existing, ...data }))
    };
    const useCase = new UpdateLeagueProductUseCase(mockRepo, imageStorage);

    const newBuffer = Buffer.from('new image bytes');
    const updated = await useCase.execute({
      id: 'prod_1',
      name: 'Gel Fijador Pro',
      buffer: newBuffer
    });

    expect(mockCloudinaryService.deleteByPublicId).toHaveBeenCalledWith('league/old_public_id');
    expect(updated.imageUrl).toBe('https://res.cloudinary.com/bersulm/image/upload/v1234/league/test-img.jpg');
  });
});
