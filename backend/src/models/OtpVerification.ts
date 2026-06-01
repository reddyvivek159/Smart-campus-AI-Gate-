import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IOtpVerification extends Document {
  email: string;
  otp: string;
  type: 'student_email' | 'parent_email' | 'staff_email' | 'password_reset';
  userId?: Types.ObjectId;
  expiresAt: Date;
  isUsed: boolean;
  createdAt: Date;
}

const otpSchema = new Schema<IOtpVerification>(
  {
    email: { type: String, required: true, lowercase: true },
    otp: { type: String, required: true },
    type: { type: String, enum: ['student_email', 'parent_email', 'staff_email', 'password_reset'], required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    expiresAt: { type: Date, required: true },
    isUsed: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

otpSchema.index({ email: 1, type: 1 });

export const OtpVerification = mongoose.model<IOtpVerification>('OtpVerification', otpSchema);
