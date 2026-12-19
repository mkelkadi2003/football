import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import TrainingProgram from '@/models/TrainingProgram';

export async function PATCH(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { userId = 'demo-user', programId, dayNumber, feedback } = body;

    const program = await TrainingProgram.findOne({ _id: programId, userId });
    if (!program) {
      return NextResponse.json({ success: false, error: 'Program not found' }, { status: 404 });
    }

    const session = program.sessions.find((s: any) => s.dayNumber === dayNumber);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    session.completed = feedback.completed;
    session.feedback = feedback;

    // Dynamic Adaptation: if user reported 'difficult' or 'easy', we can log or adjust future session hints if needed
    await program.save();

    return NextResponse.json({ success: true, data: program });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
