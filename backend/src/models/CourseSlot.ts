import mongoose, { Schema, Document, Types } from 'mongoose';
import { SlotStatus } from '../types';

export interface ICourseSlot extends Document {
  slotName: string;
  course: Types.ObjectId;
  capacity: number;
  enrolled: number;
  registrationStartDate: Date;
  registrationEndDate: Date;
  status: SlotStatus;
  createdAt: Date;
  updatedAt: Date;
}

const courseSlotSchema = new Schema<ICourseSlot>(
  {
    slotName: { type: String, required: true, trim: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    capacity: { type: Number, required: true, min: 1 },
    enrolled: { type: Number, default: 0 },
    registrationStartDate: { type: Date, required: true },
    registrationEndDate: { type: Date, required: true },
    status: { type: String, enum: Object.values(SlotStatus), default: SlotStatus.OPEN },
  },
  { timestamps: true }
);

export const CourseSlot = mongoose.model<ICourseSlot>('CourseSlot', courseSlotSchema);
