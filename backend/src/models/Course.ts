import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICourse extends Document {
  courseCode: string;
  courseName: string;
  credits: number;
  department: Types.ObjectId;
  program: Types.ObjectId;
  semester: number;
  year: number;
  section: string;
  description?: string;
  courseType?: string;
  subjectCategory?: string;
  courseCategory?: string;
  facultyId: Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    courseCode:      { type: String, required: true, uppercase: true, trim: true },
    courseName:      { type: String, required: true, trim: true },
    credits:         { type: Number, required: true, min: 1 },
    department:      { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    program:         { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    semester:        { type: Number, required: true },
    year:            { type: Number, required: true },
    section:         { type: String, required: true, trim: true },
    description:     { type: String },
    courseType:      { type: String, trim: true },
    subjectCategory: { type: String, trim: true },
    courseCategory:  { type: String, trim: true },
    facultyId:       { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
    isActive:        { type: Boolean, default: true },
  },
  { timestamps: true }
);

courseSchema.index({ courseCode: 1, section: 1, year: 1, semester: 1 });
courseSchema.index({ facultyId: 1, isActive: 1 });      // faculty course list
courseSchema.index({ department: 1, isActive: 1 });     // department courses

export const Course = mongoose.model<ICourse>('Course', courseSchema);
