type Row = { id: string };
type Dated = Row & { localDate: string; notes?: string };
export type Unit = "lb" | "kg";
export type Exercise = Row & {
  name: string;
  pair?: boolean;
  equipment: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  mode: "weighted" | "bodyweight" | "assisted" | "timed";
  archived: boolean;
  createdAt: number;
};
export type Routine = Row & {
  program: import("./programs").Program;
  muscles?: string[];
  name: string;
  position: number;
  items: {
    exercise: Exercise;
    supersetGroupId?: string;
    exerciseId: string;
    targetSets: number;
    repRange: [number, number];
    restSeconds?: number;
    trainingGoal?: string;
    notes?: string;
  }[];
};
export type Workout = Dated & {
  name: string;
  cardio?: Cardio[];
  timer?: RestTimer;
  entries?: Entry[];
  revision?: number;
  state: "draft" | "completed";
  routineId?: string;
  startedAt: number;
  finishedAt?: number;
  sessionEffort?: number;
};
export type WorkoutExercise = Row & {
  workoutId: string;
  exerciseId: string;
  sortOrder: number;
  notes?: string;
  supersetGroupId?: string;
};
export type WorkoutSet = Row & {
  workoutExerciseId: string;
  sortOrder: number;
  load?: number;
  unit?: Unit;
  reps?: number;
  durationSeconds?: number;
  assistance?: number;
  rpe?: number;
  type: "working" | "warm-up" | "drop" | "failure";
  dropGroupId?: string;
  segmentIndex?: number;
  completed: boolean;
  completedAt?: number;
};
export const activities = [
  "Treadmill",
  "Outdoor run",
  "Outdoor walk",
  "Cycling",
  "Stair climber",
  "Elliptical",
  "Rower",
  "Other",
] as const;
export type Cardio = Dated & {
  revision?: number;
  customName?: string;
  treadmillMode?: "Run" | "Walk";
  type: (typeof activities)[number];
  durationSeconds: number;
  workoutId?: string;
  distance?: number;
  distanceUnit?: "mi" | "km";
  speed?: number;
  incline?: number;
  level?: number;
  heartRate?: number;
  effort?: number;
};
type PersonalEntry = Dated & { revision?: number; createdAt?: number };
export type Measurement = PersonalEntry & {
  kind: string;
  value: number;
  unit: string;
};
export type ProgressPhoto = PersonalEntry & {
  view?: string;
  mimeType: string;
  imageBlob: Blob;
};
export type Recovery = PersonalEntry & {
  motivation?: number;
  readiness?: number;
  energy?: number;
  sleepQuality?: number;
  soreness?: number;
  muscleGroups?: string[];
};
export type StrengthGoal = Row & {
  exerciseId: string;
  variant?: string;
  targetLoad: number;
  unit: Unit;
  targetReps: number;
  targetDate?: string;
  archived: boolean;
};
export type Settings = Row & {
  autoRest: boolean;
  roundRest: boolean;
  vibrate: boolean;
  schemaVersion: number;
  weight: Unit;
  distance: "mi" | "km";
  weeklyGoal: number;
  routineId: string;
  restSeconds: number;
  goalRestPresets: number[];
  theme: "dark";
  favorites?: string[];
  discomfort?: boolean;
  rules?: Record<
    string,
    { step: number; unit: Unit; reps: number; ceiling?: number }
  >;
  progressionIncrement: number;
  rpeCeiling?: number;
  backupTimestamp?: number;
  reminderDays?: number;
};
export type RestTimer = {
  seconds: number;
  startedAt: number;
  endsAt: number;
  pausedMs?: number;
};
export type Entry = {
  restSeconds?: number;
  supersetGroupId?: string;
  repRange?: [number, number];
  id: string;
  exercise: Exercise;
  sets: WorkoutSet[];
};
