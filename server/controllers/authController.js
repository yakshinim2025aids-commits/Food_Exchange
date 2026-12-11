import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { DEFAULT_CENTER } from '../config/constants.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      organizationName,
      phone,
      address,
      lng,
      lat,
      location,
    } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const allowedRole = role === 'receiver' ? 'receiver' : 'donor';
    const passwordHash = await User.hashPassword(password);

    let coordinates = DEFAULT_CENTER;
    if (location?.coordinates?.length === 2) {
      coordinates = [Number(location.coordinates[0]), Number(location.coordinates[1])];
    } else if (lng !== undefined && lat !== undefined) {
      coordinates = [Number(lng), Number(lat)];
    }

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: allowedRole,
      organizationName: organizationName || name,
      phone: phone || '',
      address: address || '',
      location: { type: 'Point', coordinates },
      isVerified: false, // Admin approves donor & receiver accounts (Section 7e)
      verificationStatus: 'pending',
    });

    const token = signToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  res.json({ user: req.user });
};
