import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Verify Bearer JWT and attach req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized: missing token' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'User belonging to token no longer exists' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }
};

/**
 * Restrict route to specific roles.
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role '${req.user?.role || 'guest'}' is not authorized for this resource`,
      });
    }
    next();
  };
};

export const requireAdmin = authorize('admin');

/**
 * Enforce admin verification for donors posting and receivers requesting (Section 7e).
 */
export const requireVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  if (
    req.user.role === 'admin' ||
    (req.user.isVerified && (req.user.verificationStatus || 'verified') === 'verified')
  ) {
    return next();
  }
  return res.status(403).json({
    message:
      req.user.verificationStatus === 'rejected'
        ? `Account verification was rejected: ${req.user.rejectionReason || 'Please contact FoodBridge support.'}`
        : `Account pending admin verification. Verified ${req.user.role} status is required.`,
  });
};
