import mongoose from 'mongoose';
import { config } from './index';

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 15000,
    });
    console.log('MongoDB connected successfully');
  } catch (error) {
    const err = error as Error & { code?: string };
    console.error('MongoDB connection error:', err.message);

    if (err.message.includes('querySrv ECONNREFUSED')) {
      console.error('\nTip: Node.js SRV DNS failed on Windows. Use a standard mongodb:// URI instead of mongodb+srv://');
      console.error('In Atlas: Connect → Drivers → copy the "Standard connection string".\n');
    }
    if (err.message.includes('bad auth') || err.message.includes('Authentication failed')) {
      console.error('\nTip: Check Database Access in MongoDB Atlas — verify username/password and reset if needed.\n');
    }
    if (err.message.includes('Server selection timed out')) {
      console.error('\nTip: Whitelist your IP in Atlas → Network Access → Add IP Address (or 0.0.0.0/0 for dev).\n');
    }

    process.exit(1);
  }
};

export default connectDB;
