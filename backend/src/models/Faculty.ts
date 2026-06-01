import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IFaculty extends Document {
  userId: Types.ObjectId;
  employeeId: string;
  name: string;
  department: Types.ObjectId;
  designation: string;
  createdAt: Date;
  updatedAt: Date;
}

const facultySchema = new Schema<IFaculty>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Faculty = mongoose.model<IFaculty>('Faculty', facultySchema);
