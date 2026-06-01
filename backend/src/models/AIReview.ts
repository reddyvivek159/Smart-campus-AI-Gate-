import mongoose, { Schema, Document, Types } from 'mongoose';
import { AIRecommendation } from '../types';

export interface IAIReview extends Document {
  leaveRequest: Types.ObjectId;
  recommendation: AIRecommendation;
  confidenceScore: number;
  explanation: string;
  abuseDetected: boolean;
  abuseReasons: string[];
  rawResponse?: string;
  createdAt: Date;
}

const aiReviewSchema = new Schema<IAIReview>(
  {
    leaveRequest: { type: Schema.Types.ObjectId, ref: 'LeaveRequest', required: true },
    recommendation: { type: String, enum: Object.values(AIRecommendation), required: true },
    confidenceScore: { type: Number, required: true, min: 0, max: 100 },
    explanation: { type: String, required: true },
    abuseDetected: { type: Boolean, default: false },
    abuseReasons: [{ type: String }],
    rawResponse: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AIReview = mongoose.model<IAIReview>('AIReview', aiReviewSchema);
