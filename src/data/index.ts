import { MATH } from "./math";
import { SCIENCE } from "./science";
import { HINDI } from "./hindi";
import { ENGLISH } from "./english";
import { Q, QDef, Sub } from "./types";

function tag(list: QDef[], sub: Sub, startId: number): Q[] {
  return list.map((d, i) => ({
    ...d,
    sub,
    id: startId + i,
    tag: d.tag ?? (d.model ? "3d" : undefined),
  }));
}

export const QUESTIONS: Q[] = [
  ...tag(MATH, "math", 1),
  ...tag(SCIENCE, "sci", 36),
  ...tag(HINDI, "hin", 71),
  ...tag(ENGLISH, "eng", 86),
];

export const TOTAL_Q = QUESTIONS.length;
export const EXAM_SECONDS = 150 * 60;

export * from "./types";
