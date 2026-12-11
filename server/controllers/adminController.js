import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Request from '../models/Request.js';
import Pickup from '../models/Pickup.js';
import Impact from '../models/Impact.js';
import mongoose from 'mongoose';

const verificationStatusFor = (user) =>
  user.role === 'admin' ? 'verified' : user.isVerified ? 'verified' : user.verificationStatus || 'pending';

const pendingVerificationFilter = {
  isVerified: false,
  $or: [{ verificationStatus: 'pending' }, { verificationStatus: { $exists: false } }],
};

const parsePagination = (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 50);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    res.status(400).json({ message: 'page must be positive and limit must be between 1 and 100' });
    return null;
  }
  return { page, limit };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getUsers = async (req, res, next) => {
  try {
    const pagination = parsePagination(req, res);
    if (!pagination) return;
    const { page, limit } = pagination;
    const filter = {};
    if (req.query.role !== undefined) {
      if (!['donor', 'receiver', 'admin'].includes(req.query.role)) {
        return res.status(400).json({ message: 'Invalid user role filter' });
      }
      filter.role = req.query.role;
    }
    if (req.query.verificationStatus !== undefined) {
      if (!['pending', 'verified', 'rejected'].includes(req.query.verificationStatus)) {
        return res.status(400).json({ message: 'Invalid verification status filter' });
      }
      if (req.query.verificationStatus === 'pending') {
        filter.$and = [pendingVerificationFilter];
      } else if (req.query.verificationStatus === 'verified') {
        filter.$or = [{ role: 'admin' }, { isVerified: true }];
      } else {
        filter.verificationStatus = 'rejected';
      }
    } else {
      if (req.query.verified !== undefined) {
        if (!['true', 'false'].includes(req.query.verified)) {
          return res.status(400).json({ message: 'verified must be true or false' });
        }
        filter.isVerified = req.query.verified === 'true';
      }
    }
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== 'string' || req.query.q.length > 100) {
        return res.status(400).json({ message: 'q must be a search string up to 100 characters' });
      }
      if (req.query.q.trim()) {
        const search = new RegExp(escapeRegex(req.query.q.trim()), 'i');
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ name: search }, { email: search }, { organizationName: search }] },
        ];
      }
    }
    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);
    res.json({
      page,
      limit,
      total,
      users: users.map((user) => ({
        ...user,
        verificationStatus: verificationStatusFor(user),
      })),
    });
  } catch (err) {
    next(err);
  }
};

export const verifyUser = async (req, res, next) => {
  try {
    const { isVerified, status } = req.body;
    let verified = isVerified;
    if (verified === undefined && status !== undefined) {
      if (!['verified', 'pending', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'status must be verified, pending, or rejected' });
      }
      verified = status === 'verified';
      if (status === 'rejected' && !String(req.body.rejectionReason || '').trim()) {
        return res.status(400).json({ message: 'A rejection reason is required' });
      }
    }
    if (typeof verified !== 'boolean') {
      return res.status(400).json({ message: 'isVerified boolean is required' });
    }
    const effectiveStatus = req.body.status || (verified ? 'verified' : 'pending');
    if ((effectiveStatus === 'verified') !== verified) {
      return res.status(400).json({ message: 'status and isVerified must agree' });
    }
    const update = {
      isVerified: verified,
      verificationStatus: effectiveStatus,
      verifiedAt: verified ? new Date() : null,
      verifiedBy: verified ? req.user._id : null,
      rejectionReason: effectiveStatus === 'rejected' ? String(req.body.rejectionReason).trim() : '',
    };
    if (effectiveStatus === 'rejected' && !update.rejectionReason) {
      return res.status(400).json({ message: 'A rejection reason is required' });
    }
    const user = await User.findOneAndUpdate(
      { _id: req.params.userId, role: { $in: ['donor', 'receiver'] } },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ message: 'Donor or receiver not found' });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${user._id}`).emit('account:verificationUpdated', {
        isVerified: user.isVerified,
        verificationStatus: user.verificationStatus,
        rejectionReason: user.rejectionReason,
      });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

export const reviewVerification = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(400).json({ message: 'Invalid user identifier' });
    }

    const { action } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'action must be approve or reject' });
    }

    const rejectionReason = String(req.body.rejectionReason || '').trim();
    if (action === 'reject' && (!rejectionReason || rejectionReason.length > 500)) {
      return res.status(400).json({ message: 'A rejection reason between 1 and 500 characters is required' });
    }

    const update = action === 'approve'
      ? {
          isVerified: true,
          verificationStatus: 'verified',
          verifiedAt: new Date(),
          verifiedBy: req.user._id,
          rejectionReason: '',
        }
      : {
          isVerified: false,
          verificationStatus: 'rejected',
          verifiedAt: null,
          verifiedBy: null,
          rejectionReason,
        };

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.userId,
        role: { $in: ['donor', 'receiver'] },
        ...pendingVerificationFilter,
      },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!user) {
      return res.status(409).json({ message: 'This account is not awaiting verification' });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${user._id}`).emit('account:verificationUpdated', {
        isVerified: user.isVerified,
        verificationStatus: user.verificationStatus,
        rejectionReason: user.rejectionReason,
      });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

export const getAdminStats = async (req, res, next) => {
  try {
    const now = new Date();
    const trendStart = new Date(now);
    trendStart.setDate(trendStart.getDate() - 29);
    trendStart.setHours(0, 0, 0, 0);
    const activeDonationFilter = {
      status: { $in: ['available', 'requested', 'accepted'] },
      expiresAt: { $gt: now },
    };
    const [
      totalUsers,
      totalDonors,
      verifiedDonors,
      pendingDonors,
      rejectedDonors,
      totalReceivers,
      verifiedReceivers,
      pendingReceivers,
      rejectedReceivers,
      totalFoodDonations,
      activeDonations,
      users,
      listings,
      requestsByStatus,
      pickupsCompleted,
      impact,
      donationsOverTime,
      userRegistrations,
      impactOverTime,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'donor' }),
      User.countDocuments({ role: 'donor', isVerified: true }),
      User.countDocuments({ role: 'donor', ...pendingVerificationFilter }),
      User.countDocuments({ role: 'donor', verificationStatus: 'rejected' }),
      User.countDocuments({ role: 'receiver' }),
      User.countDocuments({ role: 'receiver', isVerified: true }),
      User.countDocuments({ role: 'receiver', ...pendingVerificationFilter }),
      User.countDocuments({ role: 'receiver', verificationStatus: 'rejected' }),
      Listing.countDocuments(),
      Listing.countDocuments(activeDonationFilter),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Listing.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Request.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Pickup.countDocuments({ status: 'confirmed' }),
      Impact.aggregate([
        {
          $group: {
            _id: null,
            mealsSaved: { $sum: '$mealsSaved' },
            kgRescued: { $sum: '$kgRescued' },
            co2Saved: { $sum: '$co2Saved' },
          },
        },
      ]),
      Listing.aggregate([
        { $match: { createdAt: { $gte: trendStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            meals: { $sum: '$quantity' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: trendStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Impact.aggregate([
        { $match: { date: { $gte: trendStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            mealsSaved: { $sum: '$mealsSaved' },
            kgRescued: { $sum: '$kgRescued' },
            co2Saved: { $sum: '$co2Saved' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);
    res.json({
      totalUsers,
      totalDonors,
      verifiedDonors,
      pendingDonors,
      rejectedDonors,
      totalReceivers,
      verifiedReceivers,
      pendingReceivers,
      rejectedReceivers,
      totalFoodDonations,
      activeDonations,
      users: Object.fromEntries(users.map(({ _id, count }) => [_id, count])),
      listings: Object.fromEntries(listings.map(({ _id, count }) => [_id, count])),
      requests: Object.fromEntries(requestsByStatus.map(({ _id, count }) => [_id, count])),
      pickupsCompleted,
      impact: impact[0] || { mealsSaved: 0, kgRescued: 0, co2Saved: 0 },
      pendingVerification: pendingDonors + pendingReceivers,
      donorVerification: {
        verified: verifiedDonors,
        pending: pendingDonors,
        rejected: rejectedDonors,
      },
      donationsOverTime,
      userRegistrations,
      impactOverTime,
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminPickups = async (req, res, next) => {
  try {
    const pagination = parsePagination(req, res);
    if (!pagination) return;
    const { page, limit } = pagination;
    const filter = {};
    if (req.query.status !== undefined) {
      if (!['accepted', 'confirmed', 'cancelled'].includes(req.query.status)) {
        return res.status(400).json({ message: 'Invalid pickup status filter' });
      }
      filter.status = req.query.status;
    }
    const [pickups, total] = await Promise.all([
      Pickup.find(filter)
        .populate('listingId', 'foodName quantity address expiresAt')
        .populate('donorId', 'name organizationName')
        .populate('receiverId', 'name organizationName')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Pickup.countDocuments(filter),
    ]);
    res.json({ pickups, page, limit, total });
  } catch (err) {
    next(err);
  }
};

export const getAdminRequests = async (req, res, next) => {
  try {
    const pagination = parsePagination(req, res);
    if (!pagination) return;
    const { page, limit } = pagination;
    const status = req.query.status;
    if (status !== undefined && !['pending', 'accepted', 'rejected', 'expired'].includes(status)) {
      return res.status(400).json({ message: 'Invalid request status filter' });
    }

    const now = new Date();
    const pipeline = [
      {
        $lookup: {
          from: Listing.collection.name,
          localField: 'listingId',
          foreignField: '_id',
          as: 'listing',
        },
      },
      { $unwind: { path: '$listing', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: User.collection.name,
          localField: 'listing.donorId',
          foreignField: '_id',
          as: 'donor',
        },
      },
      { $unwind: { path: '$donor', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: User.collection.name,
          localField: 'receiverId',
          foreignField: '_id',
          as: 'receiver',
        },
      },
      { $unwind: { path: '$receiver', preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          isExpired: {
            $and: [
              { $ne: [{ $ifNull: ['$listing._id', null] }, null] },
              {
                $or: [
                  { $eq: ['$listing.status', 'expired'] },
                  { $lte: ['$listing.expiresAt', now] },
                ],
              },
            ],
          },
        },
      },
    ];
    if (status === 'expired') pipeline.push({ $match: { isExpired: true } });
    else if (status) pipeline.push({ $match: { status } });

    const [result] = await Request.aggregate([
      ...pipeline,
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          requests: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                status: 1,
                message: 1,
                createdAt: 1,
                isExpired: 1,
                listing: {
                  _id: '$listing._id',
                  foodName: '$listing.foodName',
                  quantity: '$listing.quantity',
                  address: '$listing.address',
                  expiresAt: '$listing.expiresAt',
                  status: '$listing.status',
                },
                donor: {
                  _id: '$donor._id',
                  name: '$donor.name',
                  organizationName: '$donor.organizationName',
                  email: '$donor.email',
                  phone: '$donor.phone',
                },
                receiver: {
                  _id: '$receiver._id',
                  name: '$receiver.name',
                  organizationName: '$receiver.organizationName',
                  email: '$receiver.email',
                  phone: '$receiver.phone',
                },
              },
            },
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);
    res.json({
      requests: result?.requests || [],
      total: result?.total[0]?.count || 0,
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminListings = async (req, res, next) => {
  try {
    const pagination = parsePagination(req, res);
    if (!pagination) return;
    const { page, limit } = pagination;
    const filter = {};
    if (req.query.status !== undefined) {
      const allowedStatuses = ['available', 'requested', 'accepted', 'picked', 'expired'];
      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({ message: 'Invalid listing status filter' });
      }
      if (req.query.status === 'expired') {
        filter.$or = [
          { status: 'expired' },
          { status: { $in: ['available', 'requested', 'accepted'] }, expiresAt: { $lte: new Date() } },
        ];
      } else {
        filter.status = req.query.status;
      }
    }
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== 'string' || req.query.q.length > 100) {
        return res.status(400).json({ message: 'q must be a search string up to 100 characters' });
      }
      if (req.query.q.trim()) {
        const search = new RegExp(escapeRegex(req.query.q.trim()), 'i');
        filter.$and = [...(filter.$and || []), { $or: [{ foodName: search }, { address: search }] }];
      }
    }
    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .populate('donorId', 'name organizationName email phone')
        .populate('acceptedReceiverId', 'name organizationName')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Listing.countDocuments(filter),
    ]);
    res.json({ listings, page, limit, total });
  } catch (err) {
    next(err);
  }
};
