import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Assessment from '@/models/Assessment';
import TrainingProgram, { ITrainingSession, IExercise } from '@/models/TrainingProgram';

// Smart Program Generator Logic based on assessment
function generateProgramForAssessment(assessment: any) {
  const position = assessment.position || 'Midfielder';
  const experience = assessment.experienceLevel || 'Amateur';
  const availability = assessment.trainingAvailability || 3;
  const weaknesses = [...(assessment.weaknesses || []), ...(assessment.customWeaknesses || [])];
  const strengths = [...(assessment.strengths || []), ...(assessment.customStrengths || [])];
  const equipment = assessment.equipment || ['Cone', 'Ball'];
  const space = assessment.space || ['Pitch'];

  // Determine difficulty
  let difficulty: 'Easy' | 'Moderate' | 'Hard' | 'Expert' = 'Moderate';
  if (experience === 'Beginner') difficulty = 'Easy';
  if (experience === 'Semi-Pro' || experience === 'Professional') difficulty = 'Hard';

  // Priorities analysis
  const priorities = [];
  if (weaknesses.length > 0) {
    priorities.push(`Targeting key growth areas: ${weaknesses.slice(0, 3).join(', ')}`);
  }
  priorities.push(`Maintaining and sharpening core strengths: ${strengths.slice(0, 2).join(', ')}`);
  priorities.push(`Position-specific mastery for ${position}`);
  priorities.push(`Athletic conditioning & injury prevention`);

  const sessions: ITrainingSession[] = [];
  const focusAreas = ['Technical Mastery & First Touch', 'Position-Specific Tactical & Agility', 'Physical Endurance & Strength', 'Weak-Foot & Finishing Precision', 'Match Simulation & Recovery'];

  for (let i = 1; i <= Math.min(availability, 5); i++) {
    const focus = focusAreas[(i - 1) % focusAreas.length];
    const exercises: IExercise[] = [];

    // Warm-up
    exercises.push({
      title: 'Dynamic Mobility & Neuromuscular Warm-up',
      category: 'warm-up',
      description: 'Prepare joints, elevate heart rate, and activate football-specific movement patterns.',
      whySelected: 'Essential injury prevention and prime nervous system readiness.',
      targetsWeakness: 'Improves overall mobility and reduces muscle stiffness.',
      developsStrength: 'Maintains baseline agility and flexibility.',
      howToPerform: 'Perform high knees, lateral shuffles, dynamic lunges, and light skipping.',
      sets: '1 set',
      reps: '8-10 mins',
      restInterval: '60s',
      difficulty: 'Easy',
      equipment: equipment.includes('Cone') ? ['Cones'] : ['Bodyweight']
    });

    // Technical exercise
    exercises.push({
      title: weaknesses.some(w => w.toLowerCase().includes('first touch')) ? 'Advanced Wall-Rebound First Touch Circuit' : 'Precision Passing & Ball Control Drills',
      category: 'technical',
      description: 'High-intensity ball reception using inside, outside, and sole under varied angles.',
      whySelected: weaknesses.some(w => w.toLowerCase().includes('first touch')) ? 'Directly targets weak first touch identified in self-assessment.' : 'Maintains pristine technical baseline and sharpens decision speed.',
      targetsWeakness: weaknesses.some(w => w.toLowerCase().includes('first touch')) ? 'Weak first touch' : 'Consistency under pressure',
      developsStrength: strengths.length > 0 ? strengths[0] : 'Ball control',
      howToPerform: 'Pass ball firmly against wall or rebounder; control with alternate feet into directed space.',
      sets: '4 sets',
      reps: '12 reps per foot',
      restInterval: '45s',
      difficulty: difficulty,
      equipment: ['Football', 'Wall or Rebounder']
    });

    // Position-specific exercise
    exercises.push({
      title: `${position} Match-Realistic Decision & Action Drill`,
      category: 'position-specific',
      description: `Simulates high-pressure game scenarios specific to a ${position} role with rapid transitions.`,
      whySelected: `Develops essential spatial awareness and tactical sharpness required for ${position}.`,
      targetsWeakness: 'Position-specific positioning and tactical awareness',
      developsStrength: strengths.length > 1 ? strengths[1] : 'Game vision',
      howToPerform: 'Set up gate cones; receive simulated pass on the half-turn, drive through gates, and execute precise distribution.',
      sets: '3 sets',
      reps: '5 mins continuous',
      restInterval: '90s',
      difficulty: difficulty,
      equipment: equipment
    });

    // Physical development
    exercises.push({
      title: 'Agility Ladder & Explosive Acceleration Sprints',
      category: 'physical',
      description: 'Multi-directional footwork combined with 10-meter maximal acceleration bursts.',
      whySelected: 'Enhances quick change of direction and explosive first-step speed.',
      targetsWeakness: weaknesses.some(w => w.toLowerCase().includes('agility')) ? 'Poor agility' : 'Explosive power endurance',
      developsStrength: strengths.includes('Fast acceleration') ? 'Fast acceleration' : 'Athletic endurance',
      howToPerform: 'Execute quick in-out ladder steps immediately followed by a maximal 10m sprint.',
      sets: '4 sets',
      reps: '6 reps',
      restInterval: '60s',
      difficulty: difficulty,
      equipment: equipment.includes('Agility Ladder') ? ['Agility Ladder', 'Cones'] : ['Cones']
    });

    // Cool-down
    exercises.push({
      title: 'Static Stretching & Recovery Flush',
      category: 'cool-down',
      description: 'Targeted stretching for hamstrings, hip flexors, calves, and quads.',
      whySelected: 'Promotes rapid muscle lactate clearance and flexibility gains.',
      targetsWeakness: 'Muscle tightness and recovery lag',
      developsStrength: 'Long-term flexibility and injury resistance',
      howToPerform: 'Hold each static stretch for 30 seconds focusing on deep diaphragmatic breathing.',
      sets: '1 set',
      reps: '5-7 mins',
      restInterval: 'None',
      difficulty: 'Easy',
      equipment: ['Mat (optional)']
    });

    sessions.push({
      dayNumber: i,
      dayName: `Day ${i}: ${focus}`,
      focus: focus,
      exercises,
      completed: false
    });
  }

  return {
    title: `${position} Personalized Development Program (${experience})`,
    description: `Tailored weekly program designed to boost your weaknesses, maintain your strengths, and elevate your ${position} performance.`,
    priorities,
    mainFocus: `Elevating ${position} performance by fixing key weaknesses while maintaining elite strengths.`,
    difficulty: `${difficulty} (${experience} level)`,
    volumeAndRecovery: `${availability} training days per week with structured 48-hour recovery cycling.`,
    sessions,
    active: true
  };
}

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
