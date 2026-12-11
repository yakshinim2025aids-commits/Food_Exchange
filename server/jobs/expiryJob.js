import cron from 'node-cron';
import Listing from '../models/Listing.js';

export const startExpiryJob = (io) =>
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const expired = await Listing.find({
        status: { $in: ['available', 'requested'] },
        expiresAt: { $lt: now },
      }).select('_id');
      if (expired.length === 0) return;
      for (const { _id } of expired) {
        const updated = await Listing.findOneAndUpdate(
          { _id, status: { $in: ['available', 'requested'] }, expiresAt: { $lt: now } },
          { $set: { status: 'expired' } },
          { new: true }
        ).select('_id');
        if (!updated) continue;
        io.emit('listing:expired', { listingId: updated._id });
        io.emit('food:expired', { listingId: updated._id });
      }
    } catch (err) {
      console.error('[Expiry job] Failed to expire listings:', err);
    }
  });
