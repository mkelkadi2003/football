import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Assessment from '@/models/Assessment';
import TrainingProgram from '@/models/TrainingProgram';
import { generatePlan, type AssessmentData } from '@/lib/planning';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const userId = new URL(request.url).searchParams.get('userId') || 'demo-user';
    const program = await TrainingProgram.findOne({ userId, active: true }).sort({ createdAt: -1 });
    if (!program) return NextResponse.json({ success: false, message: 'No active program found.' }, { status: 404 });
    return NextResponse.json({ success: true, data: program });
  } catch {
    return NextResponse.json({ success: false, error: 'Database unavailable.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const userId = body.userId || 'demo-user';
    const assessment = await Assessment.findOne({ userId }).sort({ createdAt: -1 }).lean();
    if (!assessment) return NextResponse.json({ success: false, error: 'Complete the assessment first.' }, { status: 400 });
    const data = assessment as unknown as AssessmentData;
    const plan = generatePlan(data, 'pending', new Date().toISOString());
    const { _id, ...fields } = plan;
    void _id;
    const program = await TrainingProgram.create({ ...fields, userId, active: true });
    await TrainingProgram.updateMany({ userId, _id: { $ne: program._id } }, { active: false });
    return NextResponse.json({ success: true, data: program });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unable to generate plan.' }, { status: 400 });
  }
}
