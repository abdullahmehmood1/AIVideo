import scenesJson from '../data/scenes.json';
import timingsJson from '../data/timings.json';

export interface ActInfo {
  id: string;
  actNumber: number;
  name: string;
  startTime: number;
  endTime: number;
  duration: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  text: string;
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
  probability: number;
}

export const SCENES_DATA = scenesJson as {
  fps: number;
  width: number;
  height: number;
  totalDuration: number;
  totalFrames: number;
  acts: ActInfo[];
};

export const TIMINGS_DATA = timingsJson as {
  model: string;
  language: string;
  duration: number;
  fps: number;
  wordCount: number;
  words: WordTiming[];
};

export function getAct(id: string): ActInfo {
  const found = SCENES_DATA.acts.find((a) => a.id === id);
  if (!found) {
    throw new Error(`Act not found in scenes.json: ${id}`);
  }
  return found;
}

/**
 * Find global frame for a target spoken word inside [minFrame, maxFrame],
 * returning local frame offset relative to act.startFrame.
 */
export function getLocalWordFrame(
  actId: string,
  targetWord: string,
  fallbackProgress: number,
  searchAfterLocalFrame = 0
): number {
  const act = getAct(actId);
  const needle = targetWord.toLowerCase();
  const minGlobal = act.startFrame + searchAfterLocalFrame;
  for (const w of TIMINGS_DATA.words) {
    if (w.startFrame >= minGlobal && w.startFrame < act.endFrame) {
      if (w.word.toLowerCase().includes(needle)) {
        return Math.max(0, w.startFrame - act.startFrame);
      }
    }
  }
  return Math.round(act.durationInFrames * fallbackProgress);
}

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
};
