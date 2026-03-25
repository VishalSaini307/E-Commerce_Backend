import mongoose from 'mongoose';

import env from './env';

const connectDatabase = async (): Promise<void> => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);
  console.log('Database connected successfully');
};

export default connectDatabase;
