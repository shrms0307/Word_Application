import { MemorizationStatus } from '../types';

// ──────────────────────────────────────────────
// 앱 주요 색상
// ──────────────────────────────────────────────
export const Colors = {
  primary: '#5C6BC0',
  primaryDark: '#3949AB',
  primaryLight: '#9FA8DA',
  primaryBg: '#E8EAF6',

  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8F9FF',
  border: '#E2E6F0',
  borderLight: '#EEF0F8',
  shadow: 'rgba(92, 107, 192, 0.12)',

  text: {
    primary: '#1A1D2E',
    secondary: '#5A6070',
    light: '#9CA3AF',
    inverse: '#FFFFFF',
    link: '#5C6BC0',
  },

  // ── 암기 상태별 색상 ──
  status: {
    memorized: {
      bg: '#E8F5E9',
      text: '#2E7D32',
      border: '#81C784',
      badge: '#4CAF50',
      icon: '#388E3C',
    },
    confused: {
      bg: '#FFF8E1',
      text: '#E65100',
      border: '#FFB74D',
      badge: '#FF9800',
      icon: '#F57C00',
    },
    wrong: {
      bg: '#FFEBEE',
      text: '#B71C1C',
      border: '#EF9A9A',
      badge: '#F44336',
      icon: '#D32F2F',
    },
    notStarted: {
      bg: '#F5F5F5',
      text: '#546E7A',
      border: '#B0BEC5',
      badge: '#90A4AE',
      icon: '#78909C',
    },
  },

  // ── 품사별 색상 ──
  pos: {
    verb: '#7B1FA2',
    noun: '#1565C0',
    adjective: '#2E7D32',
    adverb: '#E65100',
    pronoun: '#00838F',
    preposition: '#558B2F',
    conjunction: '#6D4C41',
    interjection: '#AD1457',
    article: '#37474F',
    other: '#455A64',
  },

  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  info: '#2196F3',

  // ── 스펠링 채점 색상 ──
  spelling: {
    correct: '#4CAF50',
    wrong: '#F44336',
    missing: '#FF9800',
    extra: '#9C27B0',
  },
};

// ──────────────────────────────────────────────
// 레이블 맵핑
// ──────────────────────────────────────────────
export const StatusLabels: Record<MemorizationStatus, string> = {
  memorized: '외움',
  confused: '헷갈림',
  wrong: '틀림',
  notStarted: '미학습',
};

export const StatusEmoji: Record<MemorizationStatus, string> = {
  memorized: '✅',
  confused: '🤔',
  wrong: '❌',
  notStarted: '📖',
};

export const PartOfSpeechList = [
  { key: 'verb', label: '동사 (Verb)' },
  { key: 'noun', label: '명사 (Noun)' },
  { key: 'adjective', label: '형용사 (Adjective)' },
  { key: 'adverb', label: '부사 (Adverb)' },
  { key: 'pronoun', label: '대명사 (Pronoun)' },
  { key: 'preposition', label: '전치사 (Preposition)' },
  { key: 'conjunction', label: '접속사 (Conjunction)' },
  { key: 'interjection', label: '감탄사 (Interjection)' },
  { key: 'article', label: '관사 (Article)' },
  { key: 'other', label: '기타 (Other)' },
];

export const PartOfSpeechLabels: Record<string, string> = {
  verb: '동사',
  noun: '명사',
  adjective: '형용사',
  adverb: '부사',
  pronoun: '대명사',
  preposition: '전치사',
  conjunction: '접속사',
  interjection: '감탄사',
  article: '관사',
  other: '기타',
};

// ──────────────────────────────────────────────
// 폰트 크기
// ──────────────────────────────────────────────
export const FontSizes = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 30,
};

// ──────────────────────────────────────────────
// 공간 / 반경
// ──────────────────────────────────────────────
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

// ──────────────────────────────────────────────
// 그림자
// ──────────────────────────────────────────────
export const Shadow = {
  sm: {
    shadowColor: '#5C6BC0',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#5C6BC0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#5C6BC0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
};
