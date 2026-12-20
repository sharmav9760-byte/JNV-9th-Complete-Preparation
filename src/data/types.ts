export type Sub = "math" | "sci" | "hin" | "eng";

export type Tag = "match" | "assertion" | "statement" | "exception" | "numeric" | "passage" | "3d";

export type SceneId = "solar" | "earth" | "flame" | "solids";
export type SolidId = "cube" | "cuboid" | "cylinder" | "cone";

export interface QDef {
  /** topic / chapter */
  t: string;
  tag?: Tag;
  q: string;
  o: [string, string, string, string];
  /** correct option index 0..3 */
  a: 0 | 1 | 2 | 3;
  /** step-by-step Hindi explanation */
  e: string;
  match?: { l: string[]; r: string[] };
  passage?: string;
  model?: { scene: SceneId; solid?: SolidId };
}

export interface Q extends QDef {
  id: number;
  sub: Sub;
}

export const SUBJECTS: { id: Sub; name: string; en: string; count: number; icon: string; color: string }[] = [
  { id: "math", name: "गणित", en: "Mathematics", count: 35, icon: "➗", color: "#38bdf8" },
  { id: "sci", name: "सामान्य विज्ञान", en: "Science", count: 35, icon: "🔬", color: "#34d399" },
  { id: "hin", name: "हिंदी", en: "Hindi", count: 15, icon: "📖", color: "#fb923c" },
  { id: "eng", name: "अंग्रेज़ी", en: "English", count: 15, icon: "🔤", color: "#c084fc" },
];

export const TAG_LABEL: Record<Tag, string> = {
  match: "कॉलम मिलान",
  assertion: "कथन–कारण",
  statement: "कथन आधारित",
  exception: "अपवाद / ट्रैप",
  numeric: "संख्यात्मक",
  passage: "अपठित गद्यांश",
  "3d": "3D मॉडल आधारित प्रश्न",
};

export const AR_OPTS: [string, string, string, string] = [
  "(A) और (R) दोनों सही हैं तथा (R), (A) की सही व्याख्या है",
  "(A) और (R) दोनों सही हैं, परंतु (R), (A) की सही व्याख्या नहीं है",
  "(A) सही है, किंतु (R) गलत है",
  "(A) गलत है, किंतु (R) सही है",
];
