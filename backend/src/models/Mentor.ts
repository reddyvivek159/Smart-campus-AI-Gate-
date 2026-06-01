import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IMentor extends Document {
  userId: Types.ObjectId;
  employeeId: string;
  name: string;
  department: Types.ObjectId;
  assignedStudents: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const mentorSchema = new Schema<IMentor>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    assignedStudents: [{ type: Schema.Types.ObjectId, ref: 'Student' }],
  },
  { timestamps: true }
);

export const Mentor = mongoose.model<IMentor>('Mentor', mentorSchema);
