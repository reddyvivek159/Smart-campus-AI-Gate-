import mongoose, { Schema, Document, Types } from 'mongoose';
import { AnnouncementAudience } from '../types';

export interface IAnnouncement extends Document {
  title: string;
  content: string;
  type: 'text' | 'image' | 'pdf';
  imageUrl?: string;
  pdfUrl?: string;
  audience: AnnouncementAudience;
  createdBy: Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    type: { type: String, enum: ['text', 'image', 'pdf'], default: 'text' },
    imageUrl: { type: String },
    pdfUrl: { type: String },
    audience: { type: String, enum: Object.values(AnnouncementAudience), default: AnnouncementAudience.EVERYONE },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Announcement = mongoose.model<IAnnouncement>('Announcement', announcementSchema);
