import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPrincipal extends Document {
  userId: Types.ObjectId;
  employeeId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const principalSchema = new Schema<IPrincipal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Principal = mongoose.model<IPrincipal>('Principal', principalSchema);
