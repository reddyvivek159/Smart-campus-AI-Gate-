import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITimetableEntry {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';
  startTime: string;
  endTime: string;
  course: Types.ObjectId;
  classroom: string;
}

export interface ITimetable extends Document {
  department: Types.ObjectId;
  program: Types.ObjectId;
  year: number;
  semester: number;
  section: string;
  entries: ITimetableEntry[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const timetableEntrySchema = new Schema<ITimetableEntry>(
  {
    day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    classroom: { type: String, required: true },
  },
  { _id: false }
);

const timetableSchema = new Schema<ITimetable>(
  {
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    program: { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    year: { type: Number, required: true },
    semester: { type: Number, required: true },
    section: { type: String, required: true },
    entries: [timetableEntrySchema],
    createdBy: { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
  },
  { timestamps: true }
);

export const Timetable = mongoose.model<ITimetable>('Timetable', timetableSchema);
