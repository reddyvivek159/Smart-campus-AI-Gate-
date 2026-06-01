import mongoose, { Schema, Document, Types } from 'mongoose';
import { RiskLevel } from '../types';

export interface IRiskScore extends Document {
  student: Types.ObjectId;
  riskLevel: RiskLevel;
  attendanceScore: number;
  leaveFrequencyScore: number;
  missedClassesScore: number;
  overallScore: number;
  factors: string[];
  aiAnalysis?: string;
  calculatedAt: Date;
  createdAt: Date;
}

const riskScoreSchema = new Schema<IRiskScore>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    riskLevel: { type: String, enum: Object.values(RiskLevel), required: true },
    attendanceScore: { type: Number, default: 0 },
    leaveFrequencyScore: { type: Number, default: 0 },
    missedClassesScore: { type: Number, default: 0 },
    overallScore: { type: Number, default: 0 },
    factors: [{ type: String }],
    aiAnalysis: { type: String },
    calculatedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const RiskScore = mongoose.model<IRiskScore>('RiskScore', riskScoreSchema);
