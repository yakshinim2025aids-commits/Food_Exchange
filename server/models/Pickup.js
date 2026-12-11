import mongoose from 'mongoose';

const pickupSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
      unique: true,
    },
    otp: { type: String, required: true, select: false },
    qrCodeData: { type: String, required: true, select: false },
    status: {
      type: String,
      enum: ['accepted', 'confirmed', 'cancelled'],
      default: 'accepted',
      index: true,
    },
    confirmedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export default mongoose.model('Pickup', pickupSchema);
