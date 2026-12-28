import type { Exercise } from "./models";
export const equipment = [
  "Barbell",
  "Dumbbell",
  "Cable",
  "Machine",
  "Bodyweight",
  "Assisted",
  "Kettlebell",
  "Band",
  "Other",
];
export const modes = ["weighted", "bodyweight", "assisted", "timed"] as const;
const catalog: Exercise[] = [];
function group(
  primaryMuscle: string,
  secondaryMuscles: string[],
  variants: Record<string, string>,
) {
  for (const [key, names] of Object.entries(variants)) {
    const [equipment, variant] = key.split("/");
    for (const name of names.split("|")) {
      catalog.push({
        id: "forge/" + equipment + "/" + name,
        name,
        equipment,
        primaryMuscle,
        secondaryMuscles,
        createdAt: 0,
        archived: false,
        mode:
          variant === "time"
            ? "timed"
            : equipment === "Bodyweight"
              ? "bodyweight"
              : equipment === "Assisted"
                ? "assisted"
                : "weighted",
        pair: equipment === "Dumbbell" && variant !== "single",
      });
    }
  }
}
group("Chest", ["Triceps", "Shoulders"], {
  Barbell: "Bench Press|Incline Bench Press|Decline Bench Press|Floor Press",
  Dumbbell:
    "Bench Press|Incline Bench Press|Decline Bench Press|Floor Press|Chest Fly|Incline Fly|Squeeze Press",
  Cable: "Cable Crossover|Low to High Fly|Standing Chest Press|High to Low Fly",
  Machine:
    "Chest Press|Incline Chest Press|Pec Deck|Smith Bench Press|Smith Incline Press",
  Bodyweight: "Push-up|Incline Push-up|Decline Push-up|Chest Dip|Wide Push-up",
  Assisted: "Assisted Chest Dip",
});
group("Back", ["Biceps", "Forearms"], {
  Barbell: "Bent Over Row|Pendlay Row|T-Bar Row|Underhand Row",
  Dumbbell: "Chest Supported Row|Bent Over Row|Incline Row",
  "Dumbbell/single": "Single Arm Row|Pullover",
  Cable:
    "Seated Row|Lat Pulldown|Close Grip Pulldown|Straight Arm Pulldown|Single Arm Row|Wide Grip Row|Kneeling Pulldown",
  Machine:
    "Lat Pulldown|High Row|Low Row|Chest Supported Row|Pullover|T-Bar Row",
  Bodyweight:
    "Pull-up|Chin-up|Inverted Row|Neutral Grip Pull-up|Scapular Pull-up",
  Assisted: "Assisted Pull-up|Assisted Chin-up",
  Other: "Weighted Pull-up|Weighted Chin-up",
});
group("Shoulders", ["Triceps"], {
  Barbell: "Overhead Press|Push Press|Upright Row|Seated Military Press",
  Dumbbell:
    "Shoulder Press|Arnold Press|Lateral Raise|Front Raise|Reverse Fly|Seated Shoulder Press|Y Raise",
  Cable: "Lateral Raise|Front Raise|Face Pull|Rear Delt Fly|Upright Row",
  Machine: "Shoulder Press|Reverse Pec Deck|Lateral Raise|Smith Shoulder Press",
  Bodyweight: "Pike Push-up|Handstand Push-up",
});
group("Traps", ["Forearms"], {
  Barbell: "Shrug",
  Dumbbell: "Shrug",
  Machine: "Shrug",
  Cable: "Shrug",
});
group("Biceps", ["Forearms"], {
  Barbell: "Biceps Curl|EZ Bar Curl|Preacher Curl|Reverse Curl",
  Dumbbell: "Biceps Curl|Hammer Curl|Incline Curl|Spider Curl|Zottman Curl",
  "Dumbbell/single": "Concentration Curl|Single Arm Preacher Curl",
  Cable: "Rope Hammer Curl|Cable Curl|Bayesian Curl|High Curl",
  Machine: "Preacher Curl|Biceps Curl",
});
group("Triceps", [], {
  Barbell: "Close Grip Bench Press|Skull Crusher",
  Dumbbell: "Kickback|Skull Crusher",
  "Dumbbell/single": "Overhead Extension",
  Cable:
    "Rope Pushdown|Straight Bar Pushdown|Overhead Extension|Single Arm Pushdown|Kickback",
  Machine: "Triceps Extension|Seated Dip",
  Bodyweight: "Diamond Push-up|Bench Dip|Triceps Dip",
  Assisted: "Assisted Dip",
  Other: "Weighted Dip",
});
group("Forearms", [], {
  Barbell: "Wrist Curl|Reverse Wrist Curl",
  "Dumbbell/single": "Wrist Curl|Reverse Wrist Curl",
  "Bodyweight/time": "Dead Hang",
  "Dumbbell/time": "Farmer Carry",
});
group("Quads", ["Glutes"], {
  Barbell:
    "Back Squat|Front Squat|High Bar Squat|Pause Squat|Box Squat|Walking Lunge|Split Squat",
  Dumbbell:
    "Bulgarian Split Squat|Walking Lunge|Reverse Lunge|Step-up|Front Squat",
  "Dumbbell/single": "Goblet Squat",
  Machine:
    "Leg Press|Hack Squat|Leg Extension|Smith Squat|Pendulum Squat|Single Leg Press|Belt Squat",
  Bodyweight: "Squat|Split Squat|Lunge|Step-up|Pistol Squat|Jump Squat",
  "Bodyweight/time": "Wall Sit",
  Kettlebell: "Goblet Squat",
});
group("Hamstrings", ["Glutes", "Back"], {
  Barbell:
    "Romanian Deadlift|Stiff Leg Deadlift|Good Morning|Deadlift|Sumo Deadlift",
  Dumbbell: "Romanian Deadlift|Stiff Leg Deadlift",
  "Dumbbell/single": "Single Leg Romanian Deadlift",
  Machine:
    "Lying Leg Curl|Seated Leg Curl|Standing Leg Curl|Smith Romanian Deadlift",
  Bodyweight: "Nordic Curl|Glute Ham Raise|Back Extension",
  Other: "Trap Bar Deadlift",
});
group("Glutes", ["Hamstrings"], {
  Barbell: "Hip Thrust|Glute Bridge|Reverse Lunge",
  "Dumbbell/single": "Hip Thrust|Sumo Squat",
  Machine: "Hip Abduction|Glute Kickback|Hip Thrust",
  Cable: "Glute Kickback|Pull Through|Hip Abduction",
  Bodyweight: "Glute Bridge|Single Leg Bridge|Donkey Kick|Fire Hydrant",
  Kettlebell: "Swing",
});
group("Adductors", [], {
  Machine: "Hip Adduction",
  Cable: "Hip Adduction",
  "Bodyweight/time": "Copenhagen Plank",
});
group("Calves", [], {
  Barbell: "Standing Calf Raise",
  Dumbbell: "Calf Raise",
  Machine: "Standing Calf Raise|Seated Calf Raise|Leg Press Calf Raise",
  Bodyweight: "Single Leg Calf Raise|Calf Raise",
});
group("Core", [], {
  Bodyweight:
    "Crunch|Reverse Crunch|Hanging Leg Raise|Hanging Knee Raise|Bicycle Crunch|Sit-up|Dead Bug|Bird Dog|V-up|Ab Wheel Rollout|Mountain Climber",
  "Bodyweight/time": "Plank|Side Plank|Hollow Hold|L-sit|Superman Hold",
  Cable: "Cable Crunch|Wood Chop|Pallof Press",
  Machine: "Ab Crunch|Torso Rotation",
  "Dumbbell/single": "Side Bend|Russian Twist",
});
export const library = catalog.sort((a, b) => a.name.localeCompare(b.name));
export const muscles = [...new Set(library.map((e) => e.primaryMuscle))].sort();
