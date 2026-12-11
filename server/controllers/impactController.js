import mongoose from 'mongoose';
import Impact from '../models/Impact.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';

const sumImpact = async (match) => {
  const [totals] = await Impact.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        mealsSaved: { $sum: '$mealsSaved' },
        kgRescued: { $sum: '$kgRescued' },
        co2Saved: { $sum: '$co2Saved' },
        pickupsCompleted: { $sum: 1 },
      },
    },
  ]);
  return totals || { mealsSaved: 0, kgRescued: 0, co2Saved: 0, pickupsCompleted: 0 };
};

export const getImpactSummary = async (req, res, next) => {
  try {
    const [totals, activeListings, verifiedReceivers, timeseries, byCategory, donors, receivers] =
      await Promise.all([
        sumImpact({}),
        Listing.countDocuments({ status: { $in: ['available', 'requested', 'accepted'] }, expiresAt: { $gt: new Date() } }),
        User.countDocuments({ role: 'receiver', isVerified: true }),
        Impact.aggregate([
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
              mealsSaved: { $sum: '$mealsSaved' },
              kgRescued: { $sum: '$kgRescued' },
              co2AvoidedKg: { $sum: '$co2Saved' },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: '$_id', mealsSaved: 1, kgRescued: 1, co2AvoidedKg: 1 } },
        ]),
        Impact.aggregate([
          { $lookup: { from: Listing.collection.name, localField: 'listingId', foreignField: '_id', as: 'listing' } },
          { $unwind: '$listing' },
          {
            $group: {
              _id: '$listing.foodType',
              kgRescued: { $sum: '$kgRescued' },
            },
          },
          { $project: { _id: 0, category: { $ifNull: ['$_id', 'Other'] }, kgRescued: 1 } },
        ]),
        Impact.aggregate([
          { $group: { _id: '$donorId', mealsSaved: { $sum: '$mealsSaved' } } },
          { $sort: { mealsSaved: -1 } },
          { $limit: 5 },
          { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          {
            $project: {
              _id: '$user._id',
              name: '$user.name',
              organizationName: '$user.organizationName',
              organizationType: { $literal: 'Donor' },
              impactStats: { mealsSaved: '$mealsSaved' },
            },
          },
        ]),
        Impact.aggregate([
          { $group: { _id: '$receiverId', mealsSaved: { $sum: '$mealsSaved' } } },
          { $sort: { mealsSaved: -1 } },
          { $limit: 5 },
          { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          {
            $project: {
              _id: '$user._id',
              name: '$user.name',
              organizationName: '$user.organizationName',
              organizationType: { $literal: 'Receiver' },
              impactStats: { mealsSaved: '$mealsSaved' },
            },
          },
        ]),
      ]);

    res.json({
      totals: {
        mealsSaved: totals.mealsSaved,
        kgRescued: totals.kgRescued,
        co2AvoidedKg: totals.co2Saved,
        pickupsCompleted: totals.pickupsCompleted,
        activeListings,
        verifiedReceivers,
      },
      timeseries,
      byCategory,
      leaderboard: { donors, receivers },
    });
  } catch (err) {
    next(err);
  }
};

export const getDonorImpact = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid donor identifier' });
    }
    const donor = await User.findOne({ _id: req.params.id, role: 'donor' }).select('name organizationName');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    const totals = await sumImpact({ donorId: donor._id });
    const timeseries = await Impact.aggregate([
      { $match: { donorId: donor._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          mealsSaved: { $sum: '$mealsSaved' },
          kgRescued: { $sum: '$kgRescued' },
          co2Saved: { $sum: '$co2Saved' },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json({ donor, totals, timeseries });
  } catch (err) {
    next(err);
  }
};
