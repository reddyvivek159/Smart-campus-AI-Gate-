import mongoose, { Schema, Document, Types } from 'mongoose';
import { LeaveStatus, LeaveType } from '../types';

export interface ILeaveRequest extends Document {
  student: Types.ObjectId;
  course: Types.ObjectId;
  leaveType: LeaveType;
  reason: string;
  fromDate: Date;
  toDate: Date;
  isEmergency: boolean;
  documentUrl?: string;
  documentPublicId?: string;
  status: LeaveStatus;
  facultyApproved: boolean;
  mentorApproved: boolean;
  principalApproved: boolean;
  facultyApprovedBy?: Types.ObjectId;
  mentorApprovedBy?: Types.ObjectId;
  principalApprovedBy?: Types.ObjectId;
  rejectedBy?: Types.ObjectId;
  rejectionReason?: string;
  aiReviewId?: Types.ObjectId;
  qrPassId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const leaveRequestSchema = new Schema<ILeaveRequest>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    leaveType: { type: String, enum: Object.values(LeaveType), required: true },
    reason: { type: String, required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    isEmergency: { type: Boolean, default: false },
    documentUrl: { type: String },
    documentPublicId: { type: String },
    status: { type: String, enum: Object.values(LeaveStatus), default: LeaveStatus.PENDING },
    facultyApproved: { type: Boolean, default: false },
    mentorApproved: { type: Boolean, default: false },
    principalApproved: { type: Boolean, default: false },
    facultyApprovedBy: { type: Schema.Types.ObjectId, ref: 'Faculty' },
    mentorApprovedBy: { type: Schema.Types.ObjectId, ref: 'Mentor' },
    principalApprovedBy: { type: Schema.Types.ObjectId, ref: 'Principal' },
    rejectedBy: { type: Schema.Types.ObjectId },
    rejectionReason: { type: String },
    aiReviewId: { type: Schema.Types.ObjectId, ref: 'AIReview' },
    qrPassId: { type: Schema.Types.ObjectId, ref: 'QRPass' },
  },
  { timestamps: true }
);

leaveRequestSchema.index({ student: 1, status: 1 });           // student leave list
leaveRequestSchema.index({ status: 1, createdAt: -1 });        // pending/approved filters
leaveRequestSchema.index({ fromDate: 1, toDate: 1 });          // date overlap check
leaveRequestSchema.index({ course: 1, status: 1 });            // faculty leave review

export const LeaveRequest = mongoose.model<ILeaveRequest>('LeaveRequest', leaveRequestSchema);
