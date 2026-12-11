import mongoose from 'mongoose';

const impactSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      unique: true,
    },
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mealsSaved: { type: Number, required: true, min: 0 },
    kgRescued: { type: Number, required: true, min: 0 },
    co2Saved: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export default mongoose.model('Impact', impactSchema);
