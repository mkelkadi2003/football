import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Assessment from '@/models/Assessment';
import TrainingProgram from '@/models/TrainingProgram';
import { generateProgramForAssessment } from '@/lib/generate-program';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'demo-user';

    const program = await TrainingProgram.findOne({ userId, active: true }).sort({ createdAt: -1 });
    if (!program) {
      return NextResponse.json({ success: false, message: 'No active program found. Please complete assessment.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: program });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const userId = body.userId || 'demo-user';

    // Fetch latest assessment
    const assessment = await Assessment.findOne({ userId }).sort({ createdAt: -1 });
    if (!assessment) {
      return NextResponse.json({ success: false, error: 'Please complete your player assessment first.' }, { status: 400 });
    }

    // Deactivate previous programs
    await TrainingProgram.updateMany({ userId }, { active: false });

    // Generate new program
    const programData = generateProgramForAssessment(assessment);
    const newProgram = await TrainingProgram.create({
      userId,
      ...programData
    });

    return NextResponse.json({ success: true, data: newProgram });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
