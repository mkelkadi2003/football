import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import TrainingProgram, { type ITrainingSession } from '@/models/TrainingProgram';

export async function PATCH(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { userId = 'demo-user', programId, dayNumber, feedback } = body;

    const program = await TrainingProgram.findOne({ _id: programId, userId });
    if (!program) {
      return NextResponse.json({ success: false, error: 'Program not found' }, { status: 404 });
    }

    const session = (program.sessions as ITrainingSession[]).find(s => s.dayNumber === dayNumber);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    session.completed = feedback.completed;
    session.feedback = feedback;

    await program.save();

    return NextResponse.json({ success: true, data: program });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unable to save session.' }, { status: 400 });
  }
}
