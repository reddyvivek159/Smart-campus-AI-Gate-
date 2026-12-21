import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISecurityLog extends Document {
  securityId: Types.ObjectId;
  qrPassId?: Types.ObjectId;
  studentId?: Types.ObjectId;
  action: 'scan_valid' | 'scan_invalid' | 'scan_duplicate' | 'exit' | 'entry' | 'violation';
  result: 'granted' | 'denied';
  details?: string;
  ipAddress?: string;
  createdAt: Date;
}

const securityLogSchema = new Schema<ISecurityLog>(
  {
    securityId: { type: Schema.Types.ObjectId, ref: 'Security', required: true },
    qrPassId: { type: Schema.Types.ObjectId, ref: 'QRPass' },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student' },
    action: { type: String, enum: ['scan_valid', 'scan_invalid', 'scan_duplicate', 'exit', 'entry', 'violation'], required: true },
    result: { type: String, enum: ['granted', 'denied'], required: true },
    details: { type: String },
    ipAddress: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const SecurityLog = mongoose.model<ISecurityLog>('SecurityLog', securityLogSchema);
