import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IQRPass extends Document {
  leaveRequest: Types.ObjectId;
  student: Types.ObjectId;
  token: string;
  expiresAt: Date;
  isUsed: boolean;
  usedAt?: Date;
  exitTime?: Date;
  entryTime?: Date;
  durationOutside?: number;
  isLateReturn: boolean;
  verifiedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const qrPassSchema = new Schema<IQRPass>(
  {
    leaveRequest: { type: Schema.Types.ObjectId, ref: 'LeaveRequest', required: true, unique: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    isUsed: { type: Boolean, default: false },
    usedAt: { type: Date },
    exitTime: { type: Date },
    entryTime: { type: Date },
    durationOutside: { type: Number },
    isLateReturn: { type: Boolean, default: false },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'Security' },
  },
  { timestamps: true }
);

qrPassSchema.index({ token: 1 });                         // scan lookup — CRITICAL
qrPassSchema.index({ expiresAt: 1, isUsed: 1 });         // active pass queries
qrPassSchema.index({ student: 1, expiresAt: 1 });        // student active passes

export const QRPass = mongoose.model<IQRPass>('QRPass', qrPassSchema);
