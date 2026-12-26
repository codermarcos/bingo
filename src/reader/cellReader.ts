import { ballsOfColumn, TOTAL_BALLS } from '../domain/bingo.ts';
import { boxHeight, boxWidth } from './boxes.ts';
import { mostLikely } from './classifier.ts';
import { findDigits, splitDigits } from './digits.ts';
import { toInk } from './ink.ts';
import type { DigitClassifier, Raster } from './types.ts';

const IMPOSSIBLE = -30;
const UNREADABLE = -12;
const CONFIDENT = -0.7;
const CLEAR_LEAD = 1.5;
const CANDIDATES = 6;

export interface CellReading {
  /** Nota de cada bola, de 1 a 75. Quanto maior, mais parecida com a casa. */
  scores: Float32Array;
  /** O que a rede leu, sem aplicar as regras do bingo. */
  text: string;
}

export interface CellResult {
  number: number | null;
  uncertain: boolean;
}

/** Lê os dígitos de uma casa já recortada e reta. */
export function readCell(gray: Raster, classify: DigitClassifier): CellReading {
  const ink = toInk(gray);
  let boxes = findDigits(ink);
  if (boxes.length === 1 && boxWidth(boxes[0]) > boxHeight(boxes[0]) * 0.98) boxes = splitDigits(ink, boxes[0], 2);
  const scores = new Float32Array(TOTAL_BALLS + 1).fill(IMPOSSIBLE);
  if (boxes.length === 0 || boxes.length > 2) return { scores, text: '' };

  const digits = boxes.map((box) => classify(ink, box));
  for (let ball = 1; ball <= TOTAL_BALLS; ball++) {
    const wanted = String(ball);
    if (wanted.length === digits.length)
      scores[ball] = digits.reduce((sum, digit, i) => sum + digit[Number(wanted[i])], 0);
  }
  return { scores, text: digits.map(mostLikely).join('') };
}

interface Candidate {
  ball: number;
  score: number;
}

/** Testa as combinações sem número repetido e fica com a de maior nota. */
function bestCombination(options: readonly Candidate[][]): Candidate[] {
  let best: Candidate[] = [];
  let bestScore = -Infinity;
  const explore = (chosen: Candidate[], score: number) => {
    if (chosen.length === options.length) {
      if (score > bestScore) [best, bestScore] = [chosen, score];
      return;
    }
    for (const candidate of options[chosen.length]) {
      const repeated = chosen.some(({ ball }) => ball === candidate.ball);
      if (!repeated) explore([...chosen, candidate], score + candidate.score);
    }
  };
  explore([], 0);
  return best;
}

export interface ColumnResult {
  cells: CellResult[];
  score: number;
}

/** Decide os números de uma coluna em conjunto: só valem as 15 bolas dela, sem repetir. */
export function resolveColumn(readings: readonly CellReading[], column: number): ColumnResult {
  const options = readings.map(({ scores }) =>
    ballsOfColumn(column)
      .map((ball) => ({ ball, score: scores[ball] }))
      .toSorted((a, b) => b.score - a.score)
      .slice(0, CANDIDATES),
  );
  const chosen = bestCombination(options);
  const cells = chosen.map(({ ball, score }, i) => {
    const runnerUp = Math.max(...options[i].filter((option) => option.ball !== ball).map((option) => option.score));
    const agrees = readings[i].text === String(ball);
    const uncertain = !agrees || score < CONFIDENT || score - runnerUp < CLEAR_LEAD;
    return { number: score < UNREADABLE ? null : ball, uncertain };
  });
  return { cells, score: chosen.reduce((sum, { score }) => sum + score, 0) };
}
