import Listing from '../models/Listing.js';
import Request from '../models/Request.js';
import Pickup from '../models/Pickup.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import { uploadListingPhoto, deleteListingPhoto } from '../config/cloudinary.js';
import { DEFAULT_CENTER, DEFAULT_RADIUS_KM, MAX_NOTIFICATION_RADIUS_KM } from '../config/constants.js';
import { haversineKm, haversineKmExact } from '../utils/geo.js';

export const createListing = async (req, res, next) => {
  try {
    const {
      foodName: submittedFoodName,
      description,
      foodType,
      quantity: submittedQuantity,
      packaging,
      address,
      lng,
      lat,
      preparedAt,
      expiresAt: submittedExpiresAt,
      safetyCheck: submittedSafetyCheck,
    } = req.body;
    const foodName = submittedFoodName || req.body.title;
    const quantity = submittedQuantity ?? req.body.servings;
    const expiresAt = submittedExpiresAt || req.body.safeUntil;
    const safetyCheck = submittedSafetyCheck || req.body.aiSafetyCheck;

    const expiryDate = new Date(expiresAt);
    if (!foodName || !Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
      return res.status(400).json({ message: 'foodName and a positive quantity are required' });
    }
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      return res.status(400).json({ message: 'expiresAt must be a valid future date/time' });
    }

    const parsedLng = lng !== undefined ? Number(lng) : req.user.location?.coordinates?.[0] ?? DEFAULT_CENTER[0];
    const parsedLat = lat !== undefined ? Number(lat) : req.user.location?.coordinates?.[1] ?? DEFAULT_CENTER[1];
    if (
      !Number.isFinite(parsedLng) ||
      !Number.isFinite(parsedLat) ||
      parsedLng < -180 ||
      parsedLng > 180 ||
      parsedLat < -90 ||
      parsedLat > 90
    ) {
      return res.status(400).json({ message: 'lng and lat must be valid geographic coordinates' });
    }

    let photoData = { photoUrl: req.body.photoUrl || '', photoPublicId: '' };
    const photoFile = req.file || req.files?.photo?.[0] || req.files?.image?.[0];
    if (photoFile) {
      photoData = await uploadListingPhoto(photoFile);
    }

    let parsedSafety;
    if (safetyCheck) {
      try {
        parsedSafety = typeof safetyCheck === 'string' ? JSON.parse(safetyCheck) : safetyCheck;
      } catch {
        return res.status(400).json({ message: 'safetyCheck must be valid JSON' });
      }
    }

    const listing = await Listing.create({
      donorId: req.user._id,
      foodName,
      description: description || '',
      foodType: foodType === 'non-veg' || req.body.dietaryType === 'non_veg' ? 'non-veg' : 'veg',
      quantity: Number(quantity),
      packaging: packaging || 'Food-grade covered containers',
      photoUrl: photoData.photoUrl,
      photoPublicId: photoData.photoPublicId,
      address: address || req.user.address || '',
      location: { type: 'Point', coordinates: [parsedLng, parsedLat] },
      preparedAt: preparedAt ? new Date(preparedAt) : new Date(),
      expiresAt: expiryDate,
      status: 'available',
      ...(parsedSafety ? { safetyCheck: parsedSafety } : {}),
    });

    const populated = await listing.populate(
      'donorId',
      'name organizationName phone address rating location'
    );

    const notifyReceivers = req.app.get('notifyReceiversInRadius');
    if (notifyReceivers) {
      try {
        notifyReceivers(populated);
      } catch (err) {
        console.error('[Socket.IO] Could not notify nearby receivers:', err);
      }
    }

    res.status(201).json({ listing: populated });
  } catch (err) {
    next(err);
  }
};

export const getNearbyListings = async (req, res, next) => {
  try {
    const { lat, lng, radius, foodType, q } = req.query;
    const parsedRadius = radius === undefined ? DEFAULT_RADIUS_KM : Number(radius);
    if (!Number.isFinite(parsedRadius) || parsedRadius <= 0) {
      return res.status(400).json({ message: 'radius must be a positive number of kilometers' });
    }
    const radiusKm = Math.min(parsedRadius, 100);

    const filter = {
      status: 'available',
      expiresAt: { $gt: new Date() },
    };

    if (foodType && foodType !== 'all') {
      if (!['veg', 'non-veg'].includes(foodType)) {
        return res.status(400).json({ message: 'foodType must be veg or non-veg' });
      }
      filter.foodType = foodType;
    }
    if (q !== undefined && (typeof q !== 'string' || q.length > 100)) {
      return res.status(400).json({ message: 'q must be a search string up to 100 characters' });
    }
    if (q && q.trim()) {
      const escapedQuery = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { foodName: { $regex: escapedQuery, $options: 'i' } },
        { description: { $regex: escapedQuery, $options: 'i' } },
        { address: { $regex: escapedQuery, $options: 'i' } },
      ];
    }

    if ((lat === undefined) !== (lng === undefined)) {
      return res.status(400).json({ message: 'lat and lng must be provided together' });
    }
    const hasCoords = lat !== undefined && lng !== undefined;
    if (
      hasCoords &&
      (!Number.isFinite(Number(lat)) ||
        !Number.isFinite(Number(lng)) ||
        Number(lng) < -180 ||
        Number(lng) > 180 ||
        Number(lat) < -90 ||
        Number(lat) > 90)
    ) {
      return res.status(400).json({ message: 'lat and lng must be valid geographic coordinates' });
    }

    const centerLng = hasCoords ? Number(lng) : DEFAULT_CENTER[0];
    const centerLat = hasCoords ? Number(lat) : DEFAULT_CENTER[1];

    filter.location = {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [centerLng, centerLat] },
        $maxDistance: radiusKm * 1000,
      },
    };

    const docs = await Listing.find(filter)
      .populate('donorId', 'name organizationName phone address rating location')
      .limit(100);

    const listings = docs.map((doc) => {
      const obj = doc.toObject();
      obj.distanceKm = haversineKm(
        centerLng,
        centerLat,
        obj.location.coordinates[0],
        obj.location.coordinates[1]
      );
      return obj;
    });

    res.json({ listings });
  } catch (err) {
    next(err);
  }
};

export const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ donorId: req.user._id })
      .populate('acceptedReceiverId', 'name organizationName phone rating')
      .sort({ createdAt: -1 });
    res.json({ listings });
  } catch (err) {
    next(err);
  }
};

export const getReceiverMatches = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid listing identifier' });
    }
    const listing = await Listing.findOne({
      _id: req.params.id,
      donorId: req.user._id,
      status: { $in: ['available', 'requested'] },
      expiresAt: { $gt: new Date() },
    });
    if (!listing) return res.status(404).json({ message: 'Active listing not found' });

    const radiusKm = req.query.radius === undefined ? DEFAULT_RADIUS_KM : Number(req.query.radius);
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > MAX_NOTIFICATION_RADIUS_KM) {
      return res.status(400).json({ message: `radius must be between 0 and ${MAX_NOTIFICATION_RADIUS_KM} km` });
    }

    const [lng, lat] = listing.location.coordinates;
    const receivers = await User.find({
      role: 'receiver',
      isVerified: true,
      location: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusKm * 1000,
        },
      },
    })
      .select('name organizationName phone address location rating ratingCount')
      .limit(50)
      .lean();

    const matches = receivers
      .map((receiver) => {
        const [receiverLng, receiverLat] = receiver.location.coordinates;
        const exactDistanceKm = haversineKmExact(lng, lat, receiverLng, receiverLat);
        const distanceKm = Number(exactDistanceKm.toFixed(2));
        const proximityScore = Math.max(0, 1 - exactDistanceKm / radiusKm);
        const reliabilityScore = receiver.ratingCount
          ? Math.max(0, Math.min(1, receiver.rating / 5))
          : 0.5;
        return {
          ...receiver,
          distanceKm,
          reliabilityScore: Number((reliabilityScore * 100).toFixed(0)),
          matchScore: Number(((proximityScore * 0.7 + reliabilityScore * 0.3) * 100).toFixed(1)),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    res.json({ matches, radiusKm });
  } catch (err) {
    next(err);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (listing.donorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this listing' });
    }
    if (!['available', 'requested'].includes(listing.status)) {
      return res.status(400).json({ message: `Cannot edit listing in '${listing.status}' state` });
    }

    const aliases = {
      foodName: req.body.foodName ?? req.body.title,
      description: req.body.description,
      foodType:
        req.body.foodType !== undefined || req.body.dietaryType !== undefined
          ? req.body.foodType ?? (req.body.dietaryType === 'non_veg' ? 'non-veg' : 'veg')
          : undefined,
      quantity: req.body.quantity ?? req.body.servings,
      packaging: req.body.packaging,
      address: req.body.address,
      expiresAt: req.body.expiresAt ?? req.body.safeUntil,
    };
    for (const [field, value] of Object.entries(aliases)) {
      if (value === undefined) continue;
      if (field === 'expiresAt') {
        const expiryDate = new Date(value);
        if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
          return res.status(400).json({ message: 'expiresAt must be a valid future date/time' });
        }
        listing.expiresAt = expiryDate;
      } else {
        listing[field] = value;
      }
    }
    if ((req.body.lng === undefined) !== (req.body.lat === undefined)) {
      return res.status(400).json({ message: 'lng and lat must be provided together' });
    }
    if (req.body.lng !== undefined && req.body.lat !== undefined) {
      const lng = Number(req.body.lng);
      const lat = Number(req.body.lat);
      if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) {
        return res.status(400).json({ message: 'lng and lat must be valid geographic coordinates' });
      }
      listing.location = {
        type: 'Point',
        coordinates: [lng, lat],
      };
    }

    await listing.save();
    res.json({ listing });
  } catch (err) {
    next(err);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (listing.donorId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }
    if (['accepted', 'picked'].includes(listing.status)) {
      return res.status(400).json({ message: 'Accepted or picked listings cannot be deleted' });
    }

    await Request.deleteMany({ listingId: listing._id });
    await Pickup.deleteMany({ listingId: listing._id });
    await deleteListingPhoto(listing.photoPublicId);
    await listing.deleteOne();

    const io = req.app.get('io');
    if (io) {
      io.emit('listing:expired', { listingId: listing._id });
    }

    res.json({ message: 'Listing deleted', listingId: listing._id });
  } catch (err) {
    next(err);
  }
};
