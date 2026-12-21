import mongoose from 'mongoose';
import { config } from './index';

export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS:         10000,
      socketTimeoutMS:          45000,
      // Connection pool — prevents API-142 / API-015 timeouts under load
      maxPoolSize:  20,
      minPoolSize:   5,
      // Retry transient failures automatically
      retryWrites: true,
      retryReads:  true,
    });

    // Monitor pool for debugging (non-blocking)
    mongoose.connection.on('connected',    () => console.log('MongoDB connected'));
    mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected — retrying…'));
    mongoose.connection.on('error',        (err) => console.error('MongoDB error:', err.message));

    console.log('MongoDB connected successfully');
  } catch (error) {
    const err = error as Error & { code?: string };
    console.error('MongoDB connection error:', err.message);

    if (err.message.includes('querySrv ECONNREFUSED')) {
      console.error('\nTip: Node.js SRV DNS failed on Windows. Use a standard mongodb:// URI.\n');
    }
    if (err.message.includes('bad auth') || err.message.includes('Authentication failed')) {
      console.error('\nTip: Check Database Access in MongoDB Atlas — verify username/password.\n');
    }
    if (err.message.includes('Server selection timed out')) {
      console.error('\nTip: Whitelist your IP in Atlas → Network Access.\n');
    }

    process.exit(1);
  }
};

export default connectDB;
