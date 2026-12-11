import Listing from '../models/Listing.js';
import Request from '../models/Request.js';
import { createPickupForAcceptedRequest } from './pickupController.js';

export const createRequest = async (req, res, next) => {
  try {
    const { listingId } = req.params;
    const { message = '' } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (listing.donorId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot request your own listing' });
    }
    if (listing.expiresAt <= new Date() || listing.status !== 'available') {
      return res.status(409).json({ message: 'Listing is no longer available' });
    }

    const existing = await Request.findOne({
      listingId,
      receiverId: req.user._id,
      status: { $in: ['pending', 'accepted'] },
    });
    if (existing) {
      return res.status(409).json({ message: 'You have already requested this listing' });
    }

    const request = await Request.create({
      listingId,
      receiverId: req.user._id,
      status: 'pending',
      message,
    });

    const populated = await request.populate([
      { path: 'listingId', populate: { path: 'donorId', select: 'name organizationName phone address' } },
      { path: 'receiverId', select: 'name organizationName phone address rating' },
    ]);

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${listing.donorId}`).emit('request:new', { request: populated });
    }

    res.status(201).json({ request: populated });
  } catch (err) {
    next(err);
  }
};

export const getMyRequests = async (req, res, next) => {
  try {
    let requests;
    if (req.user.role === 'receiver') {
      requests = await Request.find({ receiverId: req.user._id })
        .populate({
          path: 'listingId',
          populate: { path: 'donorId', select: 'name organizationName phone address rating' },
        })
        .sort({ createdAt: -1 });
    } else if (req.user.role === 'admin') {
      requests = await Request.find()
        .populate({ path: 'listingId', populate: { path: 'donorId', select: 'name organizationName phone address' } })
        .populate('receiverId', 'name organizationName phone address rating')
        .sort({ createdAt: -1 });
    } else {
      const myListings = await Listing.find({ donorId: req.user._id }).select('_id');
      const ids = myListings.map((l) => l._id);
      requests = await Request.find({ listingId: { $in: ids } })
        .populate('listingId')
        .populate('receiverId', 'name organizationName phone address rating')
        .sort({ createdAt: -1 });
    }

    res.json({ requests });
  } catch (err) {
    next(err);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(409).json({ message: `Request is already ${request.status}` });
    }

    const ownerCheck = await Listing.findById(request.listingId);
    if (!ownerCheck) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (ownerCheck.donorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the donor can accept this request' });
    }

    const lockedListing = await Listing.findOneAndUpdate(
      {
        _id: request.listingId,
        status: 'available',
        expiresAt: { $gt: new Date() },
      },
      {
        status: 'accepted',
        acceptedReceiverId: request.receiverId,
      },
      { new: true }
    );

    if (!lockedListing) {
      return res.status(409).json({ message: 'Already claimed' });
    }

    let pickup;
    try {
      pickup = await createPickupForAcceptedRequest(request, lockedListing);
      request.status = 'accepted';
      await request.save();
    } catch (err) {
      if (pickup) await pickup.deleteOne();
      await Listing.findOneAndUpdate(
        { _id: lockedListing._id, status: 'accepted', acceptedReceiverId: request.receiverId },
        { $set: { status: 'available', acceptedReceiverId: null } }
      );
      throw err;
    }

    await Request.updateMany(
      {
        listingId: request.listingId,
        _id: { $ne: request._id },
        status: 'pending',
      },
      { $set: { status: 'rejected' } }
    );
    const populated = await request.populate([
      { path: 'listingId' },
      { path: 'receiverId', select: 'name organizationName phone address rating' },
    ]);

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${request.receiverId}`).emit('request:accepted', { request: populated });
      io.to(`user:${request.receiverId}`).emit('pickup:approved', { listingId: lockedListing._id });
      io.to(`user:${ownerCheck.donorId}`).emit('pickup:approved', { listingId: lockedListing._id });
      io.emit('listing:locked', { listingId: lockedListing._id });
    }

    res.json({
      request: populated,
      listing: lockedListing,
      pickup: { _id: pickup._id, listingId: pickup.listingId, status: pickup.status },
    });
  } catch (err) {
    next(err);
  }
};

export const rejectRequest = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const listing = await Listing.findById(request.listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (listing.donorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the donor can reject this request' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Request is already ${request.status}` });
    }

    request.status = 'rejected';
    await request.save();

    const remainingPending = await Request.countDocuments({
      listingId: listing._id,
      status: 'pending',
    });
    if (remainingPending === 0 && listing.status === 'requested' && listing.expiresAt > new Date()) {
      listing.status = 'available';
      await listing.save();
    }

    res.json({ request });
  } catch (err) {
    next(err);
  }
};
