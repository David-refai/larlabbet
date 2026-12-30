/* What the face can do, in the order in which a recorded clip keeps it (`e` in clip.ts, written by tools/avatar/motion.py). 1 = as much as one sees in a face that shows it clearly.
   The muscles move the skin (mimic.ts): the jaw opens; each corner of the mouth goes up and out; the upper lip goes up, the lower lip up against the jaw; the cheeks rise;
   the brows go up in the middle, at their inner ends and at their tails. Then the lids: how far each upper lid is shut (below 0 = wide open), how far each lower lid rises.
   Last the eyes: how far they are turned to the figure's left and upwards (radians, in the head's own direction). L = the figure's left */
export const MUSCLES = ["jaw", "upL", "upR", "outL", "outR", "upper", "lower", "cheekL", "cheekR", "mid", "inL", "inR", "tailL", "tailR"] as const;
export const FACE = [...MUSCLES, "lidL", "lidR", "underL", "underR", "side", "rise"] as const;
export type Muscle = (typeof MUSCLES)[number];
export type Part = (typeof FACE)[number];
/* a face at one moment: one number for each of FACE */
export type Mood = Float32Array;
export const mood = (o: Partial<Record<Part, number>> = {}): Mood => Float32Array.from(FACE, k => o[k] || 0);
export const PART = Object.fromEntries(FACE.map((k, i) => [k, i])) as Record<Part, number>;
