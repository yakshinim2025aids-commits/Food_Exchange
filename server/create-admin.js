import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const createFirstAdmin = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME?.trim() || !ADMIN_EMAIL?.trim() || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD before running this script');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL.trim())) {
    throw new Error('ADMIN_EMAIL must be a valid email address');
  }
  if (ADMIN_PASSWORD.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters');
  }

  await connectDB();
  if (await User.exists({ role: 'admin' })) {
    throw new Error('An admin account already exists; bootstrap only creates the first admin');
  }

  const user = await User.create({
    name: ADMIN_NAME.trim(),
    email: ADMIN_EMAIL.trim().toLowerCase(),
    passwordHash: await User.hashPassword(ADMIN_PASSWORD),
    role: 'admin',
    organizationName: 'FoodBridge Administration',
    isVerified: true,
    verificationStatus: 'verified',
    verifiedAt: new Date(),
  });
  console.log(`Created the first admin account: ${user.email}`);
};

createFirstAdmin()
  .catch((err) => {
    console.error('Admin bootstrap failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
