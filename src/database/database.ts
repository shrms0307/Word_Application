import * as SQLite from 'expo-sqlite';

// 싱글톤 DB 인스턴스
let dbInstance: SQLite.SQLiteDatabase | null = null;

/**
 * DB 인스턴스를 반환합니다.
 * 최초 호출 시 DB를 열고 테이블을 초기화합니다.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('wordapp.db');
    await initializeDatabase(dbInstance);
  }
  return dbInstance;
}

async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  // WAL 모드 활성화 및 외래 키 제약 활성화
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  // 단어 테이블
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS words (
      id TEXT PRIMARY KEY,
      word TEXT NOT NULL,
      pronunciation TEXT DEFAULT '',
      synonyms TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      memorization_status TEXT DEFAULT 'notStarted',
      spelling_correct_count INTEGER DEFAULT 0,
      spelling_wrong_count INTEGER DEFAULT 0,
      last_studied_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // 의미 테이블
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS meanings (
      id TEXT PRIMARY KEY,
      word_id TEXT NOT NULL,
      part_of_speech TEXT DEFAULT '',
      korean_meaning TEXT DEFAULT '',
      english_meaning TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // 예문 테이블
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS example_sentences (
      id TEXT PRIMARY KEY,
      meaning_id TEXT NOT NULL,
      english TEXT DEFAULT '',
      korean TEXT DEFAULT '',
      FOREIGN KEY (meaning_id) REFERENCES meanings(id) ON DELETE CASCADE
    );
  `);

  // 단어 형태 변화 테이블
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS word_forms (
      id TEXT PRIMARY KEY,
      word_id TEXT NOT NULL UNIQUE,
      base_form TEXT DEFAULT '',
      verb_form TEXT DEFAULT '',
      past_form TEXT DEFAULT '',
      past_participle TEXT DEFAULT '',
      present_participle TEXT DEFAULT '',
      noun_form TEXT DEFAULT '',
      adjective_form TEXT DEFAULT '',
      adverb_form TEXT DEFAULT '',
      plural_form TEXT DEFAULT '',
      other_forms TEXT DEFAULT '[]',
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // 녹음 테이블
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS recordings (
      id TEXT PRIMARY KEY,
      word_id TEXT NOT NULL,
      target_text TEXT DEFAULT '',
      file_path TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // 단어 형태별 상세 (뜻)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS word_form_details (
      id TEXT PRIMARY KEY,
      word_id TEXT NOT NULL,
      form_key TEXT NOT NULL,
      meaning TEXT DEFAULT '',
      FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
    );
  `);

  // 단어 형태별 예문
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS word_form_sentences (
      id TEXT PRIMARY KEY,
      form_detail_id TEXT NOT NULL,
      english TEXT DEFAULT '',
      korean TEXT DEFAULT '',
      FOREIGN KEY (form_detail_id) REFERENCES word_form_details(id) ON DELETE CASCADE
    );
  `);

  // 인덱스
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_words_status ON words(memorization_status);
    CREATE INDEX IF NOT EXISTS idx_words_word ON words(word);
    CREATE INDEX IF NOT EXISTS idx_meanings_word_id ON meanings(word_id);
    CREATE INDEX IF NOT EXISTS idx_sentences_meaning_id ON example_sentences(meaning_id);
    CREATE INDEX IF NOT EXISTS idx_recordings_word_id ON recordings(word_id);
    CREATE INDEX IF NOT EXISTS idx_form_details_word_id ON word_form_details(word_id);
    CREATE INDEX IF NOT EXISTS idx_form_sentences_detail_id ON word_form_sentences(form_detail_id);
  `);
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
}
