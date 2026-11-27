import mongoose from 'mongoose';

const leagueProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: '{VALUE} debe ser un entero'
      }
    },
    points: {
      type: Number,
      required: true,
      min: 1,
      max: 1000,
      validate: {
        validator: Number.isInteger,
        message: '{VALUE} debe ser un entero entre 1 y 1000'
      }
    },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }
    },
    imageUrl: {
      type: String,
      default: null
    },
    imagePublicId: {
      type: String,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    collection: 'league_products'
  }
);

leagueProductSchema.index({ isActive: 1, order: 1, createdAt: -1 });

export const LeagueProductModel = mongoose.model('LeagueProduct', leagueProductSchema);
