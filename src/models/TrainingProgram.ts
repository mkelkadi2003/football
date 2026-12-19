import mongoose, { Schema, Document } from 'mongoose';

export interface IExercise {
  title: string;
  category: 'warm-up' | 'technical' | 'position-specific' | 'physical' | 'tactical' | 'cool-down';
  description: string;
  whySelected: string;
  targetsWeakness: string;
  developsStrength: string;
  howToPerform: string;
  sets?: string;
  reps?: string;
  restInterval: string;
  difficulty: 'Easy' | 'Moderate' | 'Hard' | 'Expert';
  equipment: string[];
}

export interface ITrainingSession {
  dayNumber: number;
  dayName: string;
  focus: string;
  exercises: IExercise[];
  completed: boolean;
  feedback?: {
    completed: boolean;
    rating: 'easy' | 'appropriate' | 'difficult';
    challengingExercises: string[];
    discomfort: string;
    improvementNoticed: string;
  };
}

export interface ITrainingProgram extends Document {
  userId: string;
  title: string;
  description: string;
  priorities: string[];
  mainFocus: string;
  difficulty: string;
  volumeAndRecovery: string;
  sessions: ITrainingSession[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ExerciseSchema = new Schema({
  title: { type: String, required: true },
  category: { type: String, enum: ['warm-up', 'technical', 'position-specific', 'physical', 'tactical', 'cool-down'], required: true },
  description: { type: String, required: true },
  whySelected: { type: String, required: true },
  targetsWeakness: { type: String, required: true },
  developsStrength: { type: String, required: true },
  howToPerform: { type: String, required: true },
  sets: { type: String },
  reps: { type: String },
  restInterval: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Moderate', 'Hard', 'Expert'], required: true },
  equipment: [{ type: String }]
});

const TrainingSessionSchema = new Schema({
  dayNumber: { type: Number, required: true },
  dayName: { type: String, required: true },
  focus: { type: String, required: true },
  exercises: [ExerciseSchema],
  completed: { type: Boolean, default: false },
  feedback: {
    completed: { type: Boolean },
    rating: { type: String, enum: ['easy', 'appropriate', 'difficult'] },
    challengingExercises: [{ type: String }],
    discomfort: { type: String },
    improvementNoticed: { type: String }
  }
});

const TrainingProgramSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  priorities: [{ type: String }],
  mainFocus: { type: String, required: true },
  difficulty: { type: String, required: true },
  volumeAndRecovery: { type: String, required: true },
  sessions: [TrainingSessionSchema],
  active: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.models.TrainingProgram || mongoose.model<ITrainingProgram>('TrainingProgram', TrainingProgramSchema);
