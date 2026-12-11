import Listing from '../models/Listing.js';
import Pickup from '../models/Pickup.js';
import Rating from '../models/Rating.js';
import User from '../models/User.js';

export const createRating = async (req, res, next) => {
  try {
    const { listingId, toUser, score, comment = '' } = req.body;
    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    const pickup = await Pickup.findOne({ listingId, status: 'confirmed' });
    if (!pickup) return res.status(409).json({ message: 'Ratings are available after a completed pickup' });
    if (![pickup.donorId.toString(), pickup.receiverId.toString()].includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'Only pickup participants can leave a rating' });
    }
    const expectedRecipient =
      req.user._id.toString() === pickup.donorId.toString() ? pickup.receiverId : pickup.donorId;
    if (expectedRecipient.toString() !== String(toUser)) {
      return res.status(400).json({ message: 'Ratings must be directed to the other pickup participant' });
    }

    const rating = await Rating.create({
      fromUser: req.user._id,
      toUser: expectedRecipient,
      listingId,
      score,
      comment,
    });
    const [average] = await Rating.aggregate([
      { $match: { toUser: expectedRecipient } },
      { $group: { _id: null, rating: { $avg: '$score' }, ratingCount: { $sum: 1 } } },
    ]);
    await User.findByIdAndUpdate(expectedRecipient, {
      $set: {
        rating: Number(average.rating.toFixed(2)),
        ratingCount: average.ratingCount,
      },
    });
    res.status(201).json({ rating });
  } catch (err) {
    next(err);
  }
};

export const getMyRatings = async (req, res, next) => {
  try {
    const ratings = await Rating.find({ fromUser: req.user._id })
      .select('listingId toUser score comment createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ ratings });
  } catch (err) {
    next(err);
  }
};
