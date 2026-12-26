import mongoose, { Schema, Document } from 'mongoose';

export interface IAssessment extends Document {
  userId: string;
  age: number;
  position: string;
  preferredFoot: 'Right' | 'Left' | 'Both';
  experienceLevel: 'Beginner' | 'Amateur' | 'Semi-Pro' | 'Professional';
  trainingAvailability: number; // days per week
  teamDays?: number[];
  equipment: string[];
  space: string[];
  location: string;
  strengths: string[];
  weaknesses: string[];
  customStrengths: string[];
  customWeaknesses: string[];
  skills: {
    name: string;
    level: number; // 1-10
    confidence: number; // 1-10
    comment?: string;
    testResult?: string;
  }[];
  goals: string[];
  createdAt: Date;
  updatedAt: Date;
}

const AssessmentSchema: Schema = new Schema({
  userId: { type: String, required: true, index: true },
  age: { type: Number, required: true },
  position: { type: String, required: true },
  preferredFoot: { type: String, enum: ['Right', 'Left', 'Both'], required: true },
  experienceLevel: { type: String, enum: ['Beginner', 'Amateur', 'Semi-Pro', 'Professional'], required: true },
  trainingAvailability: { type: Number, required: true },
  teamDays: [{ type: Number }],
  equipment: [{ type: String }],
  space: [{ type: String }],
  location: { type: String, required: true },
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  customStrengths: [{ type: String }],
  customWeaknesses: [{ type: String }],
  skills: [{
    name: { type: String, required: true },
    level: { type: Number, min: 1, max: 10, required: true },
    confidence: { type: Number, min: 1, max: 10, required: true },
    comment: { type: String },
    testResult: { type: String }
  }],
  goals: [{ type: String }]
}, { timestamps: true });

export default mongoose.models.Assessment || mongoose.model<IAssessment>('Assessment', AssessmentSchema);
