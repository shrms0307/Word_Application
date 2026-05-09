// ──────────────────────────────────────────────
// 스펠링 비교 결과 타입
// ──────────────────────────────────────────────
export interface CharDiff {
  char: string;
  status: 'correct' | 'wrong' | 'missing' | 'extra';
  correctChar?: string;
}

export interface SpellingResult {
  isCorrect: boolean;
  score: number; // 0–100
  diffs: CharDiff[];
}

// ──────────────────────────────────────────────
// 스펠링 채점
// ──────────────────────────────────────────────
export function checkSpelling(
  input: string,
  correct: string
): SpellingResult {
  const normalInput = input.trim();
  const normalCorrect = correct.trim();
  const isCorrect =
    normalInput.toLowerCase() === normalCorrect.toLowerCase();

  const diffs = buildDiffs(normalInput, normalCorrect);
  const correctCount = diffs.filter((d) => d.status === 'correct').length;
  const score = normalCorrect.length > 0
    ? Math.round((correctCount / normalCorrect.length) * 100)
    : 0;

  return { isCorrect, score, diffs };
}

function buildDiffs(input: string, correct: string): CharDiff[] {
  const diffs: CharDiff[] = [];
  const maxLen = Math.max(input.length, correct.length);

  for (let i = 0; i < maxLen; i++) {
    const inp = input[i];
    const cor = correct[i];

    if (inp === undefined) {
      // 입력이 짧음 → missing
      diffs.push({ char: cor, status: 'missing', correctChar: cor });
    } else if (cor === undefined) {
      // 입력이 김 → extra
      diffs.push({ char: inp, status: 'extra' });
    } else if (inp.toLowerCase() === cor.toLowerCase()) {
      diffs.push({ char: cor, status: 'correct' });
    } else {
      diffs.push({ char: inp, status: 'wrong', correctChar: cor });
    }
  }
  return diffs;
}

// ──────────────────────────────────────────────
// 힌트 생성
// ──────────────────────────────────────────────
export function getHint(word: string, level: 1 | 2 | 3): string {
  switch (level) {
    case 1:
      return `글자 수: ${word.length}자`;
    case 2:
      // 첫 글자 + 나머지 _
      return `${word[0] ?? ''}${'_'.repeat(Math.max(0, word.length - 1))}`;
    case 3:
      // 짝수 인덱스만 노출
      return word
        .split('')
        .map((c, i) => (i % 2 === 0 ? c : '_'))
        .join('');
    default:
      return '';
  }
}
