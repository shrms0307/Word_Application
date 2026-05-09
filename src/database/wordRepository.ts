import * as Crypto from 'expo-crypto';
import { getDatabase } from './database';
import {
  WordEntry,
  WordMeaning,
  WordForms,
  WordFormDetail,
  Recording,
  MemorizationStatus,
  WordListItem,
  WordFilter,
  AppStats,
} from '../types';

// ──────────────────────────────────────────────
// 내부 유틸
// ──────────────────────────────────────────────
function generateId(): string {
  return Crypto.randomUUID();
}

function nowISO(): string {
  return new Date().toISOString();
}

// ──────────────────────────────────────────────
// 중복 단어 확인
// ──────────────────────────────────────────────
export async function wordExists(
  word: string,
  excludeId?: string
): Promise<boolean> {
  const db = await getDatabase();
  const sql = excludeId
    ? 'SELECT id FROM words WHERE LOWER(TRIM(word)) = LOWER(TRIM(?)) AND id != ?'
    : 'SELECT id FROM words WHERE LOWER(TRIM(word)) = LOWER(TRIM(?))';
  const params = excludeId ? [word, excludeId] : [word];
  const row = await db.getFirstAsync<{ id: string }>(sql, params);
  return row !== null;
}

// 단어가 존재하지만 의미가 없으면 id 반환 (깨진 임포트 감지용)
export async function getWordIdWithNoMeanings(word: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT w.id FROM words w
     WHERE LOWER(TRIM(w.word)) = LOWER(TRIM(?))
       AND NOT EXISTS (SELECT 1 FROM meanings WHERE word_id = w.id)`,
    [word]
  );
  return row?.id ?? null;
}

// ──────────────────────────────────────────────
// 단어 목록 조회 (목록 화면용)
// ──────────────────────────────────────────────
export async function getAllWords(filter?: WordFilter): Promise<WordListItem[]> {
  const db = await getDatabase();

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  // 암기 상태 필터
  if (filter?.status && filter.status !== 'all') {
    conditions.push('w.memorization_status = ?');
    params.push(filter.status);
  }

  // 검색어 필터 (단어, 한국어 뜻, 영어 뜻 전체 검색)
  if (filter?.searchQuery && filter.searchQuery.trim()) {
    const q = `%${filter.searchQuery.trim()}%`;
    conditions.push(`(
      LOWER(w.word) LIKE LOWER(?)
      OR EXISTS (
        SELECT 1 FROM meanings m2
        WHERE m2.word_id = w.id
        AND (LOWER(m2.korean_meaning) LIKE LOWER(?) OR LOWER(m2.english_meaning) LIKE LOWER(?))
      )
    )`);
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // 정렬
  let orderClause = 'ORDER BY w.created_at DESC';
  switch (filter?.sortBy) {
    case 'oldest':
      orderClause = 'ORDER BY w.created_at ASC';
      break;
    case 'alphabetical':
      orderClause = 'ORDER BY LOWER(w.word) ASC';
      break;
    case 'mostWrong':
      orderClause = 'ORDER BY w.spelling_wrong_count DESC, w.created_at DESC';
      break;
    case 'confused':
      orderClause = `ORDER BY CASE w.memorization_status
        WHEN 'confused' THEN 0
        WHEN 'wrong' THEN 1
        WHEN 'notStarted' THEN 2
        WHEN 'memorized' THEN 3
        END, w.created_at DESC`;
      break;
  }

  const query = `
    SELECT
      w.id,
      w.word,
      w.pronunciation,
      w.memorization_status,
      (SELECT korean_meaning FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_korean,
      (SELECT english_meaning FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_english,
      (SELECT part_of_speech FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_pos
    FROM words w
    ${whereClause}
    ${orderClause}
  `;

  const rows = await db.getAllAsync<any>(query, params);

  return rows.map((row) => ({
    id: row.id,
    word: row.word,
    pronunciation: row.pronunciation || undefined,
    memorizationStatus: row.memorization_status as MemorizationStatus,
    firstKoreanMeaning: row.first_korean || undefined,
    firstEnglishMeaning: row.first_english || undefined,
    firstPartOfSpeech: row.first_pos || undefined,
  }));
}

// ──────────────────────────────────────────────
// 단어 상세 조회
// ──────────────────────────────────────────────
export async function getWord(id: string): Promise<WordEntry | null> {
  const db = await getDatabase();

  const wordRow = await db.getFirstAsync<any>(
    'SELECT * FROM words WHERE id = ?',
    [id]
  );
  if (!wordRow) return null;

  // 의미 조회
  const meaningRows = await db.getAllAsync<any>(
    'SELECT * FROM meanings WHERE word_id = ? ORDER BY sort_order ASC',
    [id]
  );

  const meanings: WordMeaning[] = await Promise.all(
    meaningRows.map(async (m: any) => {
      const sentences = await db.getAllAsync<any>(
        'SELECT * FROM example_sentences WHERE meaning_id = ?',
        [m.id]
      );
      return {
        id: m.id,
        partOfSpeech: m.part_of_speech,
        koreanMeaning: m.korean_meaning,
        englishMeaning: m.english_meaning,
        sortOrder: m.sort_order,
        exampleSentences: sentences.map((s: any) => ({
          id: s.id,
          english: s.english,
          korean: s.korean,
        })),
      };
    })
  );

  // 형태 변화 조회
  const formsRow = await db.getFirstAsync<any>(
    'SELECT * FROM word_forms WHERE word_id = ?',
    [id]
  );
  const forms: WordForms = formsRow
    ? {
        base: formsRow.base_form || undefined,
        verb: formsRow.verb_form || undefined,
        past: formsRow.past_form || undefined,
        pastParticiple: formsRow.past_participle || undefined,
        presentParticiple: formsRow.present_participle || undefined,
        noun: formsRow.noun_form || undefined,
        adjective: formsRow.adjective_form || undefined,
        adverb: formsRow.adverb_form || undefined,
        plural: formsRow.plural_form || undefined,
        otherForms: JSON.parse(formsRow.other_forms || '[]'),
      }
    : {};

  // 형태별 상세 (뜻 + 예문) 조회
  const formDetailRows = await db.getAllAsync<any>(
    'SELECT * FROM word_form_details WHERE word_id = ?',
    [id]
  );
  const formDetails: WordFormDetail[] = await Promise.all(
    formDetailRows.map(async (fd: any) => {
      const sentences = await db.getAllAsync<any>(
        'SELECT * FROM word_form_sentences WHERE form_detail_id = ?',
        [fd.id]
      );
      return {
        id: fd.id,
        formKey: fd.form_key,
        meaning: fd.meaning || '',
        exampleSentences: sentences.map((s: any) => ({
          id: s.id,
          english: s.english,
          korean: s.korean,
        })),
      };
    })
  );

  // 녹음 조회
  const recordingRows = await db.getAllAsync<any>(
    'SELECT * FROM recordings WHERE word_id = ? ORDER BY created_at DESC',
    [id]
  );
  const recordings: Recording[] = recordingRows.map((r: any) => ({
    id: r.id,
    wordId: r.word_id,
    targetText: r.target_text,
    filePath: r.file_path,
    createdAt: r.created_at,
  }));

  return {
    id: wordRow.id,
    word: wordRow.word,
    pronunciation: wordRow.pronunciation || undefined,
    meanings,
    forms,
    formDetails,
    synonyms: JSON.parse(wordRow.synonyms || '[]'),
    notes: wordRow.notes || '',
    memorizationStatus: wordRow.memorization_status as MemorizationStatus,
    recordings,
    createdAt: wordRow.created_at,
    updatedAt: wordRow.updated_at,
    studyStats: {
      spellingCorrectCount: wordRow.spelling_correct_count,
      spellingWrongCount: wordRow.spelling_wrong_count,
      lastStudiedAt: wordRow.last_studied_at || undefined,
    },
  };
}

// ──────────────────────────────────────────────
// 단어 생성
// ──────────────────────────────────────────────
export async function createWord(
  data: Omit<WordEntry, 'id' | 'createdAt' | 'updatedAt' | 'recordings' | 'studyStats'>
): Promise<string> {
  const db = await getDatabase();
  const id = generateId();
  const now = nowISO();

  await db.runAsync(
    `INSERT INTO words (id, word, pronunciation, synonyms, notes, memorization_status,
      spelling_correct_count, spelling_wrong_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
    [
      id,
      data.word.trim(),
      data.pronunciation || '',
      JSON.stringify(data.synonyms),
      data.notes,
      data.memorizationStatus,
      now,
      now,
    ]
  );

  // 형태 변화 저장
  await insertWordForms(db, id, data.forms);

  // 형태별 상세 저장
  await insertFormDetails(db, id, data.formDetails ?? []);

  // 의미 및 예문 저장
  await insertMeaningsAndSentences(db, id, data.meanings);

  return id;
}

// ──────────────────────────────────────────────
// 단어 수정
// ──────────────────────────────────────────────
export async function updateWord(
  id: string,
  data: Omit<WordEntry, 'id' | 'createdAt' | 'updatedAt' | 'recordings' | 'studyStats'>
): Promise<void> {
  const db = await getDatabase();
  const now = nowISO();

  await db.runAsync(
    `UPDATE words
     SET word = ?, pronunciation = ?, synonyms = ?, notes = ?,
         memorization_status = ?, updated_at = ?
     WHERE id = ?`,
    [
      data.word.trim(),
      data.pronunciation || '',
      JSON.stringify(data.synonyms),
      data.notes,
      data.memorizationStatus,
      now,
      id,
    ]
  );

  // 형태 변화 수정 (upsert)
  const existingForms = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM word_forms WHERE word_id = ?',
    [id]
  );
  if (existingForms) {
    const f = data.forms;
    await db.runAsync(
      `UPDATE word_forms
       SET base_form = ?, verb_form = ?, past_form = ?, past_participle = ?,
           present_participle = ?, noun_form = ?, adjective_form = ?,
           adverb_form = ?, plural_form = ?, other_forms = ?
       WHERE word_id = ?`,
      [
        f.base || '',
        f.verb || '',
        f.past || '',
        f.pastParticiple || '',
        f.presentParticiple || '',
        f.noun || '',
        f.adjective || '',
        f.adverb || '',
        f.plural || '',
        JSON.stringify(f.otherForms || []),
        id,
      ]
    );
  } else {
    await insertWordForms(db, id, data.forms);
  }

  // 의미 삭제 후 재삽입 (CASCADE로 예문도 삭제됨)
  await db.runAsync('DELETE FROM meanings WHERE word_id = ?', [id]);
  await insertMeaningsAndSentences(db, id, data.meanings);

  // 형태별 상세 삭제 후 재삽입
  await db.runAsync('DELETE FROM word_form_details WHERE word_id = ?', [id]);
  await insertFormDetails(db, id, data.formDetails ?? []);
}

// ──────────────────────────────────────────────
// 단어 삭제
// ──────────────────────────────────────────────
export async function deleteWord(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM words WHERE id = ?', [id]);
}

// ──────────────────────────────────────────────
// 암기 상태 업데이트
// ──────────────────────────────────────────────
export async function updateMemorizationStatus(
  id: string,
  status: MemorizationStatus
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE words SET memorization_status = ?, updated_at = ? WHERE id = ?',
    [status, nowISO(), id]
  );
}

// ──────────────────────────────────────────────
// 학습 통계 업데이트 (스펠링 연습 결과)
// ──────────────────────────────────────────────
export async function updateStudyStats(
  id: string,
  correct: boolean
): Promise<void> {
  const db = await getDatabase();
  const column = correct ? 'spelling_correct_count' : 'spelling_wrong_count';
  const now = nowISO();
  await db.runAsync(
    `UPDATE words SET ${column} = ${column} + 1, last_studied_at = ?, updated_at = ? WHERE id = ?`,
    [now, now, id]
  );
}

// ──────────────────────────────────────────────
// 녹음 추가
// ──────────────────────────────────────────────
export async function addRecording(
  wordId: string,
  targetText: string,
  filePath: string
): Promise<Recording> {
  const db = await getDatabase();
  const id = generateId();
  const now = nowISO();

  await db.runAsync(
    'INSERT INTO recordings (id, word_id, target_text, file_path, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, wordId, targetText, filePath, now]
  );

  return { id, wordId, targetText, filePath, createdAt: now };
}

// ──────────────────────────────────────────────
// 녹음 삭제
// ──────────────────────────────────────────────
export async function deleteRecording(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recordings WHERE id = ?', [id]);
}

// ──────────────────────────────────────────────
// 홈 화면 통계
// ──────────────────────────────────────────────
export async function getStats(): Promise<AppStats> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<any>(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN memorization_status = 'memorized'  THEN 1 ELSE 0 END) AS memorized,
      SUM(CASE WHEN memorization_status = 'confused'   THEN 1 ELSE 0 END) AS confused,
      SUM(CASE WHEN memorization_status = 'wrong'      THEN 1 ELSE 0 END) AS wrong,
      SUM(CASE WHEN memorization_status = 'notStarted' THEN 1 ELSE 0 END) AS not_started
    FROM words
  `);

  const today = new Date().toISOString().split('T')[0];
  const todayRow = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM words WHERE last_studied_at LIKE ?`,
    [`${today}%`]
  );

  return {
    total: row?.total ?? 0,
    memorized: row?.memorized ?? 0,
    confused: row?.confused ?? 0,
    wrong: row?.wrong ?? 0,
    notStarted: row?.not_started ?? 0,
    studiedToday: todayRow?.count ?? 0,
  };
}

// ──────────────────────────────────────────────
// 스펠링 연습용 단어 조회 (무작위)
// ──────────────────────────────────────────────
export async function getWordsForSpelling(
  excludeMemorized = false
): Promise<WordListItem[]> {
  const db = await getDatabase();

  const where = excludeMemorized
    ? "WHERE w.memorization_status != 'memorized'"
    : '';

  const query = `
    SELECT
      w.id, w.word, w.pronunciation, w.memorization_status,
      (SELECT korean_meaning FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_korean,
      (SELECT english_meaning FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_english,
      (SELECT part_of_speech FROM meanings WHERE word_id = w.id ORDER BY sort_order ASC LIMIT 1) AS first_pos
    FROM words w
    ${where}
    ORDER BY RANDOM()
  `;

  const rows = await db.getAllAsync<any>(query);
  return rows.map((row) => ({
    id: row.id,
    word: row.word,
    pronunciation: row.pronunciation || undefined,
    memorizationStatus: row.memorization_status as MemorizationStatus,
    firstKoreanMeaning: row.first_korean || undefined,
    firstEnglishMeaning: row.first_english || undefined,
    firstPartOfSpeech: row.first_pos || undefined,
  }));
}

// ──────────────────────────────────────────────
// 전체 데이터 내보내기
// ──────────────────────────────────────────────
export async function exportAllData(): Promise<WordEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM words ORDER BY created_at ASC'
  );
  const words: WordEntry[] = [];
  for (const row of rows) {
    const word = await getWord(row.id);
    if (word) words.push(word);
  }
  return words;
}

// ──────────────────────────────────────────────
// 전체 데이터 초기화
// ──────────────────────────────────────────────
export async function clearAllData(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync('DELETE FROM words;');
}

// ──────────────────────────────────────────────
// 내부 헬퍼: 형태별 상세 삽입
// ──────────────────────────────────────────────
async function insertFormDetails(
  db: any,
  wordId: string,
  formDetails: WordFormDetail[]
): Promise<void> {
  for (const detail of formDetails) {
    const meaning = detail.meaning ?? '';
    if (!meaning.trim() && (detail.exampleSentences?.length ?? 0) === 0) continue;
    const detailId = detail.id || generateId();
    await db.runAsync(
      'INSERT INTO word_form_details (id, word_id, form_key, meaning) VALUES (?, ?, ?, ?)',
      [detailId, wordId, detail.formKey, meaning]
    );
    for (const s of (detail.exampleSentences ?? [])) {
      const sid = s.id || generateId();
      await db.runAsync(
        'INSERT INTO word_form_sentences (id, form_detail_id, english, korean) VALUES (?, ?, ?, ?)',
        [sid, detailId, s.english, s.korean]
      );
    }
  }
}

// ──────────────────────────────────────────────
// 내부 헬퍼: 형태 변화 삽입
// ──────────────────────────────────────────────
async function insertWordForms(
  db: any,
  wordId: string,
  forms: WordForms
): Promise<void> {
  const formsId = generateId();
  await db.runAsync(
    `INSERT INTO word_forms (
      id, word_id, base_form, verb_form, past_form, past_participle,
      present_participle, noun_form, adjective_form, adverb_form, plural_form, other_forms
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      formsId,
      wordId,
      forms.base || '',
      forms.verb || '',
      forms.past || '',
      forms.pastParticiple || '',
      forms.presentParticiple || '',
      forms.noun || '',
      forms.adjective || '',
      forms.adverb || '',
      forms.plural || '',
      JSON.stringify(forms.otherForms || []),
    ]
  );
}

// ──────────────────────────────────────────────
// 내부 헬퍼: 의미 및 예문 삽입
// ──────────────────────────────────────────────
async function insertMeaningsAndSentences(
  db: any,
  wordId: string,
  meanings: WordMeaning[]
): Promise<void> {
  for (let i = 0; i < meanings.length; i++) {
    const meaning = meanings[i];
    const meaningId = meaning.id || generateId();

    await db.runAsync(
      `INSERT INTO meanings (id, word_id, part_of_speech, korean_meaning, english_meaning, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        meaningId,
        wordId,
        meaning.partOfSpeech,
        meaning.koreanMeaning,
        meaning.englishMeaning,
        i,
      ]
    );

    for (const sentence of (meaning.exampleSentences ?? [])) {
      const sentenceId = sentence.id || generateId();
      await db.runAsync(
        'INSERT INTO example_sentences (id, meaning_id, english, korean) VALUES (?, ?, ?, ?)',
        [sentenceId, meaningId, sentence.english, sentence.korean]
      );
    }
  }
}
