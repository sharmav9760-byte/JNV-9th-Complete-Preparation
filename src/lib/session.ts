import { EXAM_SECONDS, TOTAL_Q } from "../data";

export interface Session {
  name: string;
  answers: number[]; // -1 = unattempted
  marked: boolean[];
  visited: boolean[];
  cur: number;
  remaining: number; // seconds
}

export interface Result {
  name: string;
  answers: number[];
  marked: boolean[];
  timeTaken: number;
  auto: boolean;
  at: number;
}

const K_SESSION = "jnv9_session_v1";
const K_RESULT = "jnv9_result_v1";
const K_NAME = "jnv9_name";

function read<T>(k: string): T | null {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function newSession(name: string): Session {
  return {
    name,
    answers: Array(TOTAL_Q).fill(-1),
    marked: Array(TOTAL_Q).fill(false),
    visited: Array(TOTAL_Q).fill(false).map((_, i) => i === 0),
    cur: 0,
    remaining: EXAM_SECONDS,
  };
}

export function loadSession(): Session | null {
  const s = read<Session>(K_SESSION);
  if (!s || !Array.isArray(s.answers) || s.answers.length !== TOTAL_Q || typeof s.remaining !== "number") return null;
  if (!s.name) return null;
  s.cur = Math.min(Math.max(0, s.cur | 0), TOTAL_Q - 1);
  if (!Array.isArray(s.marked) || s.marked.length !== TOTAL_Q) s.marked = Array(TOTAL_Q).fill(false);
  if (!Array.isArray(s.visited) || s.visited.length !== TOTAL_Q) s.visited = Array(TOTAL_Q).fill(false);
  return s;
}

export function saveSession(s: Session) {
  try {
    localStorage.setItem(K_SESSION, JSON.stringify(s));
    localStorage.setItem(K_NAME, s.name);
  } catch {
    /* ignore quota */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(K_SESSION);
  } catch {
    /* ignore */
  }
}

export function loadResult(): Result | null {
  const r = read<Result>(K_RESULT);
  if (!r || !Array.isArray(r.answers) || r.answers.length !== TOTAL_Q) return null;
  return r;
}

export function saveResult(r: Result) {
  try {
    localStorage.setItem(K_RESULT, JSON.stringify(r));
  } catch {
    /* ignore */
  }
}

export function clearResult() {
  try {
    localStorage.removeItem(K_RESULT);
  } catch {
    /* ignore */
  }
}

export function lastName(): string {
  try {
    return localStorage.getItem(K_NAME) ?? "";
  } catch {
    return "";
  }
}
