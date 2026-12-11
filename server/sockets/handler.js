import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { DEFAULT_RADIUS_KM, MAX_NOTIFICATION_RADIUS_KM } from '../config/constants.js';
import { haversineKmExact } from '../utils/geo.js';

export const initializeSockets = (io) => {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id).select('_id role location');
      if (!user) return next(new Error('User account no longer exists'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user._id}`);
    socket.on('receiver:search', (location, acknowledge) => {
      const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
      if (socket.user.role !== 'receiver') {
        reply({ error: 'Only receivers can subscribe to nearby listings' });
        return;
      }
      const lng = Number(location?.lng);
      const lat = Number(location?.lat);
      const radiusKm = Number(location?.radiusKm);
      if (
        !Number.isFinite(lng) ||
        !Number.isFinite(lat) ||
        lng < -180 ||
        lng > 180 ||
        lat < -90 ||
        lat > 90 ||
        !Number.isFinite(radiusKm) ||
        radiusKm <= 0 ||
        radiusKm > MAX_NOTIFICATION_RADIUS_KM
      ) {
        reply({ error: `Provide valid coordinates and a radius up to ${MAX_NOTIFICATION_RADIUS_KM} km` });
        return;
      }
      socket.data.receiverSearch = { lng, lat, radiusKm };
      reply({ ok: true });
    });
  });
};

export const notifyReceiversInRadius = (io, listing) => {
  const [lng, lat] = listing.location.coordinates;
  const listingPayload = listing.toObject ? listing.toObject() : listing;
  const legacyListing = {
    ...listingPayload,
    title: listingPayload.foodName,
    servings: listingPayload.quantity,
  };
  for (const socket of io.sockets.sockets.values()) {
    if (socket.user?.role !== 'receiver') continue;
    const savedLocation = socket.user.location?.coordinates || [];
    const search = socket.data.receiverSearch || {
      lng: savedLocation[0],
      lat: savedLocation[1],
      radiusKm: DEFAULT_RADIUS_KM,
    };
    if (
      Number.isFinite(search.lng) &&
      Number.isFinite(search.lat) &&
      haversineKmExact(search.lng, search.lat, lng, lat) <= search.radiusKm
    ) {
      socket.emit('listing:new', { listing: listingPayload });
      socket.emit('food:created', { listing: legacyListing });
    }
  }
};
