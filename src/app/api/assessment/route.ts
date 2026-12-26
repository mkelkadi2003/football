import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Assessment from '@/models/Assessment';

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'demo-user';

    const assessment = await Assessment.findOne({ userId }).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: assessment });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unable to load assessment.' }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const userId = body.userId || 'demo-user';

    // Deactivate previous or create/update
    const assessment = await Assessment.findOneAndUpdate(
      { userId },
      { ...body, userId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({ success: true, data: assessment });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Unable to save assessment.' }, { status: 400 });
  }
}
