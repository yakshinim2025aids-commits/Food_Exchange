import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    foodType: {
      type: String,
      enum: ['veg', 'non-veg'],
      default: 'veg',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity (number of meals) is required'],
      min: [1, 'Quantity must be at least 1 meal'],
    },
    packaging: {
      type: String,
      trim: true,
      default: 'Food-grade covered containers',
    },
    photoUrl: {
      type: String,
      default: '',
    },
    photoPublicId: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be valid [lng, lat]',
        },
      },
    },
    preparedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry time is required'],
    },
    status: {
      type: String,
      enum: ['available', 'requested', 'accepted', 'picked', 'expired'],
      default: 'available',
      index: true,
    },
    acceptedReceiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    safetyCheck: {
      checked: { type: Boolean, default: false },
      safe: { type: Boolean, default: true },
      status: { type: String, enum: ['unchecked', 'pass', 'caution', 'unsafe'], default: 'unchecked' },
      summary: { type: String, default: '' },
      storageTip: { type: String, default: '' },
      checkedAt: { type: Date },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

listingSchema.index({ location: '2dsphere' });
listingSchema.index({ status: 1, expiresAt: 1 });

const Listing = mongoose.model('Listing', listingSchema);
export default Listing;
