import { jest } from '@jest/globals';
import { CreateLeagueProductUseCase } from '../../../src/domains/league/application/CreateLeagueProductUseCase.js';
import { UpdateLeagueProductUseCase } from '../../../src/domains/league/application/UpdateLeagueProductUseCase.js';
import { DeleteLeagueProductUseCase } from '../../../src/domains/league/application/DeleteLeagueProductUseCase.js';
import { ListLeagueProductsUseCase } from '../../../src/domains/league/application/ListLeagueProductsUseCase.js';
import { DomainError } from '../../../src/shared/domain/DomainError.js';

describe('LeagueProducts Use Cases', () => {
  let mockProductRepo;
  let mockImageStorage;

  beforeEach(() => {
    mockProductRepo = {
      create: jest.fn((data) => Promise.resolve({ _id: 'prod_1', ...data })),
      findById: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn((id, data) => Promise.resolve({ _id: id, ...data })),
      delete: jest.fn().mockResolvedValue(true),
      hasMovements: jest.fn()
    };

    mockImageStorage = {
      upload: jest.fn().mockResolvedValue({ url: 'https://cdn.example.com/pomada.jpg', publicId: 'league/pomada123' }),
      delete: jest.fn().mockResolvedValue()
    };
  });

  describe('CreateLeagueProductUseCase', () => {
    it('crea producto con imagen en Cloudinary', async () => {
      const useCase = new CreateLeagueProductUseCase(mockProductRepo, mockImageStorage);

      const file = { buffer: Buffer.from('fake image data') };
      const product = await useCase.execute({
        name: 'Pomada Mate Bersulm',
        description: 'Fijación fuerte y acabado natural',
        price: 35000,
        points: 50,
        file,
        isActive: true,
        order: 1
      });

      expect(mockImageStorage.upload).toHaveBeenCalledWith(file.buffer, 'league', 'image/jpeg');
      expect(mockProductRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Pomada Mate Bersulm',
          description: 'Fijación fuerte y acabado natural',
          price: 35000,
          points: 50,
          image: { url: 'https://cdn.example.com/pomada.jpg', publicId: 'league/pomada123' },
          isActive: true,
          order: 1
        })
      );
      expect(product.name).toBe('Pomada Mate Bersulm');
    });

    it('falla con 502 si Cloudinary falla al subir imagen', async () => {
      mockImageStorage.upload.mockRejectedValueOnce(new DomainError('No se pudo subir la imagen', 502));
      const useCase = new CreateLeagueProductUseCase(mockProductRepo, mockImageStorage);

      const file = { buffer: Buffer.from('bad data') };
      await expect(
        useCase.execute({
          name: 'Cera Bersulm',
          price: 25000,
          points: 30,
          file
        })
      ).rejects.toMatchObject({ statusCode: 502, message: 'No se pudo subir la imagen' });
    });
  });

  describe('UpdateLeagueProductUseCase', () => {
    it('al reemplazar imagen borra la anterior de Cloudinary y sube la nueva', async () => {
      const existing = {
        _id: 'prod_1',
        name: 'Pomada Mate',
        image: { url: 'https://cdn.example.com/old.jpg', publicId: 'league/old_public_id' }
      };
      mockProductRepo.findById.mockResolvedValueOnce(existing);

      const useCase = new UpdateLeagueProductUseCase(mockProductRepo, mockImageStorage);
      const newFile = { buffer: Buffer.from('new image') };

      await useCase.execute({
        id: 'prod_1',
        name: 'Pomada Mate Pro',
        file: newFile
      });

      expect(mockImageStorage.delete).toHaveBeenCalledWith('league/old_public_id');
      expect(mockImageStorage.upload).toHaveBeenCalledWith(newFile.buffer, 'league', 'image/jpeg');
      expect(mockProductRepo.update).toHaveBeenCalledWith(
        'prod_1',
        expect.objectContaining({
          name: 'Pomada Mate Pro',
          image: { url: 'https://cdn.example.com/pomada.jpg', publicId: 'league/pomada123' }
        })
      );
    });

    it('al enviar removeImage=true elimina la imagen de Cloudinary y vacía los campos', async () => {
      const existing = {
        _id: 'prod_1',
        name: 'Pomada Mate',
        image: { url: 'https://cdn.example.com/old.jpg', publicId: 'league/old_public_id' }
      };
      mockProductRepo.findById.mockResolvedValueOnce(existing);

      const useCase = new UpdateLeagueProductUseCase(mockProductRepo, mockImageStorage);

      await useCase.execute({
        id: 'prod_1',
        removeImage: true
      });

      expect(mockImageStorage.delete).toHaveBeenCalledWith('league/old_public_id');
      expect(mockProductRepo.update).toHaveBeenCalledWith(
        'prod_1',
        expect.objectContaining({
          image: { url: null, publicId: null }
        })
      );
    });
  });

  describe('DeleteLeagueProductUseCase', () => {
    it('al borrar un producto CON movimientos asociados → no se borra, se desactiva y responde { deactivated: true }', async () => {
      mockProductRepo.findById.mockResolvedValueOnce({
        _id: 'prod_with_movements',
        name: 'Aceite Barba',
        isActive: true
      });
      mockProductRepo.hasMovements.mockResolvedValueOnce(true);

      const useCase = new DeleteLeagueProductUseCase(mockProductRepo, mockImageStorage);
      const result = await useCase.execute('prod_with_movements');

      expect(result).toEqual({ deactivated: true });
      expect(mockProductRepo.update).toHaveBeenCalledWith('prod_with_movements', { isActive: false });
      expect(mockProductRepo.delete).not.toHaveBeenCalled();
      expect(mockImageStorage.delete).not.toHaveBeenCalled();
    });

    it('al borrar un producto SIN movimientos → se elimina físicamente y se borra su imagen', async () => {
      mockProductRepo.findById.mockResolvedValueOnce({
        _id: 'prod_clean',
        name: 'Shampoo',
        image: { url: 'https://cdn.example.com/shampoo.jpg', publicId: 'league/shampoo123' }
      });
      mockProductRepo.hasMovements.mockResolvedValueOnce(false);

      const useCase = new DeleteLeagueProductUseCase(mockProductRepo, mockImageStorage);
      const result = await useCase.execute('prod_clean');

      expect(result).toEqual({ deactivated: false, deleted: true });
      expect(mockImageStorage.delete).toHaveBeenCalledWith('league/shampoo123');
      expect(mockProductRepo.delete).toHaveBeenCalledWith('prod_clean');
    });
  });

  describe('ListLeagueProductsUseCase', () => {
    it('clientes solo ven productos activos por defecto', async () => {
      mockProductRepo.findAll.mockResolvedValueOnce([{ _id: 'p1', name: 'Pomada', isActive: true, order: 1 }]);

      const useCase = new ListLeagueProductsUseCase(mockProductRepo);
      const products = await useCase.execute({ activeOnly: true });

      expect(mockProductRepo.findAll).toHaveBeenCalledWith({ activeOnly: true });
      expect(products).toHaveLength(1);
    });
  });
});
