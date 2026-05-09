import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { WordEntry } from '../types';
import * as WordRepository from '../database/wordRepository';

// ──────────────────────────────────────────────
// JSON 내보내기
// ──────────────────────────────────────────────
export async function exportToJSON(): Promise<void> {
  const words = await WordRepository.exportAllData();
  const json = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), words }, null, 2);

  const path = `${FileSystem.documentDirectory}wordapp_export_${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(path, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(path, {
      mimeType: 'application/json',
      dialogTitle: '단어장 데이터 내보내기',
    });
  }
}

// ──────────────────────────────────────────────
// JSON 가져오기 — 새 단어로 병합 (중복 건너뜀)
// ──────────────────────────────────────────────
export async function importFromJSON(): Promise<{
  imported: number;
  skipped: number;
  errors: number;
}> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });

  if (result.canceled || result.assets.length === 0) {
    return { imported: 0, skipped: 0, errors: 0 };
  }

  const fileUri = result.assets[0].uri;
  const content = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  let parsed: { words?: WordEntry[] };
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('올바른 JSON 파일이 아닙니다.');
  }

  const words: WordEntry[] = parsed.words ?? [];
  let imported = 0;
  let skipped = 0;
  let errors = 0;

  for (const w of words) {
    try {
      const brokenId = await WordRepository.getWordIdWithNoMeanings(w.word);
      if (brokenId) {
        // 이전에 의미 없이 삽입된 깨진 단어 → 삭제 후 재삽입
        await WordRepository.deleteWord(brokenId);
      } else {
        const exists = await WordRepository.wordExists(w.word);
        if (exists) {
          skipped++;
          continue;
        }
      }
      await WordRepository.createWord({
        word: w.word,
        pronunciation: w.pronunciation,
        meanings: w.meanings ?? [],
        forms: w.forms ?? {},
        formDetails: (w.formDetails ?? []).map((fd: any) => ({
          id: fd.id ?? '',
          formKey: fd.formKey ?? '',
          meaning: fd.meaning ?? fd.koreanMeaning ?? fd.englishMeaning ?? '',
          exampleSentences: (fd.exampleSentences ?? []).map((s: any) => ({
            id: s.id ?? '',
            english: s.english ?? '',
            korean: s.korean ?? '',
          })),
        })),
        synonyms: w.synonyms ?? [],
        notes: w.notes ?? '',
        memorizationStatus: w.memorizationStatus ?? 'notStarted',
      });
      imported++;
    } catch {
      errors++;
    }
  }

  return { imported, skipped, errors };
}
