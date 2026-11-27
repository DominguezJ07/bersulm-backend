import mongoose from 'mongoose';

const galleryItemSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    publicId: { type: String, default: null },
    title: { type: String, required: true },
    category: { type: String, enum: ['todos', 'cortes', 'barba', 'cejas'], default: 'todos' },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  {
    timestamps: true,
    collection: 'gallery'
  }
);

galleryItemSchema.index({ category: 1, createdAt: -1 });

export const GalleryModel = mongoose.model('GalleryItem', galleryItemSchema);
