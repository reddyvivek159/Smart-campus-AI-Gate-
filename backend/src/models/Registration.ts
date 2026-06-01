import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRegistration extends Document {
  student: Types.ObjectId;
  slot: Types.ObjectId;
  course: Types.ObjectId;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const registrationSchema = new Schema<IRegistration>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    slot: { type: Schema.Types.ObjectId, ref: 'CourseSlot', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'Faculty' },
    reviewedAt: { type: Date },
    remarks: { type: String },
  },
  { timestamps: true }
);

registrationSchema.index({ student: 1, slot: 1 }, { unique: true });

export const Registration = mongoose.model<IRegistration>('Registration', registrationSchema);
