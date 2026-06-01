import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IHOD extends Document {
  userId: Types.ObjectId;
  employeeId: string;
  name: string;
  department: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const hodSchema = new Schema<IHOD>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, unique: true },
  },
  { timestamps: true }
);

export const HOD = mongoose.model<IHOD>('HOD', hodSchema);
