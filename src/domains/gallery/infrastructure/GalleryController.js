import { useCases } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import CloudinaryService from '../../../shared/infrastructure/cloudinary/CloudinaryService.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

export class GalleryController {
  constructor() {
    this.getGalleryUseCase = useCases.gallery.getAll();
    this.createGalleryItemUseCase = useCases.gallery.create();
    this.deleteGalleryItemUseCase = useCases.gallery.delete();
  }

  async getAll(req, res) {
    try {
      const { category, page, limit } = req.query;
      const items = await this.getGalleryUseCase.execute(category);

      if (page || limit) {
        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.max(parseInt(limit, 10) || 24, 1);
        const skip = (pageNum - 1) * limitNum;
        const paginatedDocs = items.slice(skip, skip + limitNum);
        const { statusCode, body } = ApiResponse.paginated(paginatedDocs, pageNum, limitNum, items.length);
        return res.status(statusCode).json(body);
      }

      const { statusCode, body } = ApiResponse.success(items);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async create(req, res) {
    try {
      const user = req.user;
      const { imageUrl, imageBase64, mimeType, title, category, isActive, order } = req.body;

      if (!title || !category) {
        return res.status(400).json({ success: false, message: 'title and category are required' });
      }

      let finalImageUrl = imageUrl;
      let publicId = null;

      if (req.file && req.file.buffer) {
        try {
          const generatedPublicId = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          const uploadRes = await CloudinaryService.uploadBuffer(req.file.buffer, 'gallery', generatedPublicId);
          finalImageUrl = uploadRes.secure_url;
          publicId = uploadRes.public_id;
        } catch (uploadErr) {
          console.warn('Cloudinary uploadBuffer in GalleryController failed:', uploadErr.message);
        }
      } else if (imageBase64 && mimeType) {
        finalImageUrl = `data:${mimeType};base64,${imageBase64}`;
      } else if (imageBase64) {
        finalImageUrl = imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;
      }

      if (!finalImageUrl) {
        return res.status(400).json({ success: false, message: 'imageUrl or imageBase64 is required' });
      }

      if (!publicId && typeof finalImageUrl === 'string' && finalImageUrl.startsWith('data:')) {
        try {
          const generatedPublicId = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          const uploadRes = await CloudinaryService.upload(finalImageUrl, 'gallery', generatedPublicId);
          finalImageUrl = uploadRes.secure_url;
          publicId = uploadRes.public_id;
        } catch (uploadErr) {
          console.warn(
            'Cloudinary upload in GalleryController failed, continuing with original data:',
            uploadErr.message
          );
        }
      }

      const item = await this.createGalleryItemUseCase.execute(user, {
        imageUrl: finalImageUrl,
        publicId,
        title,
        category,
        isActive,
        order
      });

      const { statusCode, body } = ApiResponse.created(item);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async delete(req, res) {
    try {
      const user = req.user;
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({ success: false, message: 'Gallery item id is required' });
      }

      await this.deleteGalleryItemUseCase.execute(user, id);
      res.status(204).send();
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { title, category } = req.body;
      const GalleryModel = (await import('./GalleryModel.js')).GalleryModel;
      const updated = await GalleryModel.findByIdAndUpdate(id, { $set: { title, category } }, { new: true }).lean();
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Gallery item not found'
        });
      }
      const { statusCode, body } = ApiResponse.success(updated);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
