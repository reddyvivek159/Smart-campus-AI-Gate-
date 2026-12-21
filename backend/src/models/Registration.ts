import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRegistration extends Document {
  student: Types.ObjectId;
  slot?: Types.ObjectId;   // optional — not needed for direct course registration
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
    student:    { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    slot:       { type: Schema.Types.ObjectId, ref: 'CourseSlot' },   // optional
    course:     { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    status:     { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'Faculty' },
    reviewedAt: { type: Date },
    remarks:    { type: String },
  },
  { timestamps: true }
);

// Prevent duplicate active direct registrations is handled in controller;
// only enforce unique (student, slot) when a slot is actually present (slot-based registration).
registrationSchema.index({ student: 1, course: 1 }, { unique: false });
registrationSchema.index(
  { student: 1, slot: 1 },
  {
    unique: true,
    partialFilterExpression: { slot: { $type: 'objectId' } },
    name: 'student_1_slot_1',
  }
);

export const Registration = mongoose.model<IRegistration>('Registration', registrationSchema);
