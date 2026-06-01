import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISecurity extends Document {
  userId: Types.ObjectId;
  securityId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const securitySchema = new Schema<ISecurity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    securityId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Security = mongoose.model<ISecurity>('Security', securitySchema);
