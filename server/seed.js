import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Listing from './models/Listing.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const center = [77.0048, 10.6609];
const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

const upsertUser = async (data) => {
  const passwordHash = await User.hashPassword('password123');
  return User.findOneAndUpdate(
    { email: data.email },
    {
      $setOnInsert: {
        ...data,
        passwordHash,
        verificationStatus: data.isVerified ? 'verified' : 'pending',
      },
    },
    { new: true, upsert: true, runValidators: true }
  );
};

const seed = async () => {
  try {
    await connectDB();
    const [donor, receiver, pendingReceiver, weddingHall] = await Promise.all([
      upsertUser({
        name: 'Priya Menon',
        email: 'donor@foodbridge.org',
        role: 'donor',
        organizationName: 'Spice Garden Kitchen',
        phone: '+91 98450 11101',
        address: 'Pollachi Main Road, Tamil Nadu',
        location: { type: 'Point', coordinates: center },
        isVerified: true,
      }),
      upsertUser({
        name: 'Ananya Rao',
        email: 'ngo@foodbridge.org',
        role: 'receiver',
        organizationName: 'HopeTable Community Shelter',
        phone: '+91 98450 22201',
        address: 'Pollachi, Tamil Nadu',
        location: { type: 'Point', coordinates: [77.01, 10.67] },
        isVerified: true,
      }),
      upsertUser({
        name: 'Kavya Sharma',
        email: 'pending@foodbridge.org',
        role: 'receiver',
        organizationName: 'Sunrise Volunteer Collective',
        phone: '+91 98450 22203',
        address: 'Pollachi, Tamil Nadu',
        location: { type: 'Point', coordinates: [77.02, 10.65] },
        isVerified: false,
      }),
      upsertUser({
        name: 'Meera Deshmukh',
        email: 'wedding@foodbridge.org',
        role: 'donor',
        organizationName: 'Pollachi Grand Wedding Hall',
        phone: '+91 98450 11108',
        address: 'Pollachi Main Road, Tamil Nadu',
        location: { type: 'Point', coordinates: [77.011, 10.666] },
        isVerified: true,
      }),
    ]);

    const sampleFoods = [
      { foodName: 'Fresh Veg Biryani & Raita', quantity: 45, foodType: 'veg', expiresInHours: 3 },
      { foodName: 'Chapati, Dal & Steamed Rice', quantity: 60, foodType: 'veg', expiresInHours: 5 },
      { foodName: 'Vegetable Sandwich Trays', quantity: 30, foodType: 'veg', expiresInHours: 8 },
    ];

    for (const food of sampleFoods) {
      await Listing.updateOne(
        { donorId: donor._id, foodName: food.foodName },
        {
          $setOnInsert: {
            donorId: donor._id,
            foodName: food.foodName,
            description: 'Fresh surplus food, packed in food-grade containers.',
            foodType: food.foodType,
            quantity: food.quantity,
            packaging: 'Covered food-grade containers',
            address: donor.address,
            location: { type: 'Point', coordinates: center },
            preparedAt: new Date(),
            expiresAt: hoursFromNow(food.expiresInHours),
            status: 'available',
          },
        },
        { upsert: true }
      );
    }

    await Listing.updateOne(
      { donorId: weddingHall._id, foodName: 'Wedding Feast Surplus - 80 Meals' },
      {
        $setOnInsert: {
          donorId: weddingHall._id,
          foodName: 'Wedding Feast Surplus - 80 Meals',
          description: 'Fresh vegetarian wedding meal surplus, covered and ready for nearby community pickup.',
          foodType: 'veg',
          quantity: 80,
          packaging: 'Covered catering trays',
          address: weddingHall.address,
          location: weddingHall.location,
          preparedAt: new Date(),
          expiresAt: hoursFromNow(5),
          status: 'available',
        },
      },
      { upsert: true }
    );

    await Promise.all([User.syncIndexes(), Listing.syncIndexes()]);
    console.log('Seed complete (existing records preserved):');
    console.log('  Donor:    donor@foodbridge.org / password123');
    console.log('  Wedding:  wedding@foodbridge.org / password123 (80-meal demo listing)');
    console.log('  Receiver: ngo@foodbridge.org / password123 (verified)');
    console.log('  Pending:  pending@foodbridge.org / password123 (pending verification)');
  } finally {
    await mongoose.disconnect();
  }
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exitCode = 1;
});
