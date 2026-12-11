import crypto from 'crypto';
import Listing from '../models/Listing.js';
import Request from '../models/Request.js';
import Pickup from '../models/Pickup.js';
import Impact from '../models/Impact.js';
import QRCode from 'qrcode';
import { KG_PER_MEAL, CO2_PER_KG } from '../config/constants.js';

const populatePickup = (query) =>
  query
    .populate('listingId')
    .populate('donorId', 'name organizationName phone address')
    .populate('receiverId', 'name organizationName phone address');

export const createPickupForAcceptedRequest = async (request, listing) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const qrCodeData = await QRCode.toDataURL(
    JSON.stringify({ listingId: listing._id.toString(), otp })
  );
  return Pickup.create({
    listingId: listing._id,
    receiverId: request.receiverId,
    donorId: listing.donorId,
    requestId: request._id,
    otp,
    qrCodeData,
    status: 'accepted',
  });
};

export const getMyPickups = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ donorId: req.user._id }, { receiverId: req.user._id }] };
    const query = Pickup.find(filter).sort({ createdAt: -1 });
    if (req.user.role === 'receiver') query.select('+otp +qrCodeData');
    const pickups = await populatePickup(query);
    res.json({
      pickups: pickups.map((pickup) => {
        const item = pickup.toObject();
        item.status = item.status === 'accepted' ? 'approved' : item.status === 'confirmed' ? 'collected' : item.status;
        item.title = item.listingId?.foodName;
        item.listing = item.listingId;
        item.donor = item.donorId;
        item.receiver = item.receiverId;
        if (req.user.role === 'receiver') {
          item.pickupPin = pickup.otp;
          item.qrDataUrl = pickup.qrCodeData;
        }
        return item;
      }),
    });
  } catch (err) {
    next(err);
  }
};

export const confirmPickup = async (req, res, next) => {
  try {
    let pickup = await Pickup.findById(req.params.id).select('+otp +qrCodeData');
    if (!pickup) {
      const listing = await Listing.findById(req.params.id).select('_id');
      if (listing) pickup = await Pickup.findOne({ listingId: listing._id }).select('+otp +qrCodeData');
    }
    if (!pickup) return res.status(404).json({ message: 'Pickup not found' });
    if (pickup.donorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the donor can confirm this handoff' });
    }
    if (pickup.status !== 'accepted') {
      return res.status(409).json({ message: 'Pickup has already been completed or cancelled' });
    }

    const suppliedValue = String(req.body.otp || req.body.pickupPin || req.body.verificationToken || '').trim();
    let verified = suppliedValue === pickup.otp;
    if (!verified && suppliedValue) {
      try {
        const qrPayload = JSON.parse(suppliedValue);
        verified = qrPayload.otp === pickup.otp && qrPayload.listingId === pickup.listingId.toString();
      } catch {
        verified = false;
      }
    }
    if (!verified) return res.status(400).json({ message: 'A valid pickup OTP or QR payload is required' });

    const now = new Date();
    const updatedPickup = await Pickup.findOneAndUpdate(
      { _id: pickup._id, status: 'accepted' },
      { $set: { status: 'confirmed', confirmedAt: now } },
      { new: true }
    ).select('+otp +qrCodeData');
    if (!updatedPickup) return res.status(409).json({ message: 'Pickup has already been completed' });

    const listing = await Listing.findByIdAndUpdate(
      pickup.listingId,
      { $set: { status: 'picked' } },
      { new: true }
    );
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const kgRescued = Number((listing.quantity * KG_PER_MEAL).toFixed(2));
    const co2Saved = Number((kgRescued * CO2_PER_KG).toFixed(2));
    const impact = await Impact.findOneAndUpdate(
      { listingId: listing._id },
      {
        $setOnInsert: {
          donorId: listing.donorId,
          receiverId: pickup.receiverId,
          mealsSaved: listing.quantity,
          kgRescued,
          co2Saved,
          date: now,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const populated = await populatePickup(Pickup.findById(updatedPickup._id));
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${pickup.donorId}`).emit('pickup:collected', { pickup: populated, impact });
      io.to(`user:${pickup.receiverId}`).emit('pickup:collected', { pickup: populated, impact });
      io.emit('listing:locked', { listingId: listing._id });
      io.emit('impact:updated');
    }
    res.json({ pickup: populated, impact });
  } catch (err) {
    next(err);
  }
};

export const cancelPickup = async (req, res, next) => {
  try {
    const pickup = await Pickup.findById(req.params.id);
    if (!pickup) return res.status(404).json({ message: 'Pickup not found' });
    if (pickup.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the receiver can cancel this pickup' });
    }
    if (pickup.status !== 'accepted') return res.status(409).json({ message: 'Pickup cannot be cancelled' });

    pickup.status = 'cancelled';
    await pickup.save();
    await Request.findByIdAndUpdate(pickup.requestId, { status: 'rejected' });
    await Listing.findOneAndUpdate(
      { _id: pickup.listingId, status: 'accepted' },
      { $set: { status: 'available', acceptedReceiverId: null } }
    );
    res.json({ pickup });
  } catch (err) {
    next(err);
  }
};

