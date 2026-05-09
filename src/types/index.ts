// ──────────────────────────────────────────────
// 암기 상태 타입
// ──────────────────────────────────────────────
export type MemorizationStatus =
  | 'memorized'   // 외움
  | 'confused'    // 헷갈림
  | 'wrong'       // 틀림
  | 'notStarted'; // 아직 안 외움

// 뜻 표시 모드
export type MeaningDisplayMode = 'english' | 'korean' | 'both';

// 정렬 옵션
export type SortOption = 'newest' | 'oldest' | 'alphabetical' | 'mostWrong' | 'confused';

// ──────────────────────────────────────────────
// 예문
// ──────────────────────────────────────────────
export interface ExampleSentence {
  id: string;
  english: string;
  korean: string;
}

// ──────────────────────────────────────────────
// 단어 의미
// ──────────────────────────────────────────────
export interface WordMeaning {
  id: string;
  partOfSpeech: string;      // 품사
  koreanMeaning: string;     // 한국어 뜻
  englishMeaning: string;    // 영어 뜻
  exampleSentences: ExampleSentence[];
  sortOrder: number;
}

// ──────────────────────────────────────────────
// 단어 형태 변화
// ──────────────────────────────────────────────
export interface WordForms {
  base?: string;             // 기본형
  verb?: string;             // 동사형
  past?: string;             // 과거형
  pastParticiple?: string;   // 과거분사
  presentParticiple?: string;// 현재분사
  noun?: string;             // 명사형
  adjective?: string;        // 형용사형
  adverb?: string;           // 부사형
  plural?: string;           // 복수형
  otherForms?: string[];     // 기타 형태
}

// ──────────────────────────────────────────────
// 녹음
// ──────────────────────────────────────────────
export interface Recording {
  id: string;
  wordId: string;
  targetText: string;  // 녹음 대상 텍스트
  filePath: string;    // 로컬 파일 경로
  createdAt: string;
}

// ──────────────────────────────────────────────
// 학습 통계
// ──────────────────────────────────────────────
export interface StudyStats {
  spellingCorrectCount: number;
  spellingWrongCount: number;
  lastStudiedAt?: string;
}

// ──────────────────────────────────────────────
// 단어 형태별 상세 (뜻 + 예문)
// ──────────────────────────────────────────────
export interface WordFormDetail {
  id: string;
  formKey: string;           // 'past', 'pastParticiple', etc.
  meaning: string;           // 해당 형태의 뜻
  exampleSentences: ExampleSentence[];
}

// ──────────────────────────────────────────────
// 단어 전체 데이터
// ──────────────────────────────────────────────
export interface WordEntry {
  id: string;
  word: string;
  pronunciation?: string;
  meanings: WordMeaning[];
  forms: WordForms;
  formDetails: WordFormDetail[];
  synonyms: string[];
  notes: string;
  memorizationStatus: MemorizationStatus;
  recordings: Recording[];
  createdAt: string;
  updatedAt: string;
  studyStats: StudyStats;
}

// ──────────────────────────────────────────────
// 목록용 간략 단어 데이터
// ──────────────────────────────────────────────
export interface WordListItem {
  id: string;
  word: string;
  pronunciation?: string;
  memorizationStatus: MemorizationStatus;
  firstKoreanMeaning?: string;
  firstEnglishMeaning?: string;
  firstPartOfSpeech?: string;
}

// ──────────────────────────────────────────────
// 단어 목록 필터
// ──────────────────────────────────────────────
export interface WordFilter {
  status?: MemorizationStatus | 'all';
  searchQuery?: string;
  sortBy?: SortOption;
}

// ──────────────────────────────────────────────
// 앱 설정
// ──────────────────────────────────────────────
export interface AppSettings {
  meaningDisplayMode: MeaningDisplayMode;
  ttsRate: number;       // 0.1 ~ 2.0
  ttsVoice?: string;     // 음성 식별자
}

// ──────────────────────────────────────────────
// 통계
// ──────────────────────────────────────────────
export interface AppStats {
  total: number;
  memorized: number;
  confused: number;
  wrong: number;
  notStarted: number;
  studiedToday: number;
}
