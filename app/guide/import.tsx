import React, { useState } from 'react';
import {
  Clipboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Colors,
  FontSizes,
  Radius,
  Shadow,
  Spacing,
} from '../../src/constants/colors';
import { useTheme } from '../../src/context/ThemeContext';

// ── JSON 예시
const JSON_EXAMPLE = `{
  "version": 1,
  "words": [
    {
      "word": "run",
      "pronunciation": "rʌn",
      "memorizationStatus": "notStarted",
      "meanings": [
        {
          "partOfSpeech": "동사",
          "koreanMeaning": "달리다, 운영하다",
          "englishMeaning": "to move quickly on foot",
          "exampleSentences": [
            {
              "english": "She runs every morning.",
              "korean": "그녀는 매일 아침 달린다."
            }
          ]
        }
      ],
      "forms": {
        "past": "ran",
        "pastParticiple": "run",
        "presentParticiple": "running"
      },
      "formDetails": [
        {
          "formKey": "past",
          "meaning": "달렸다 (과거)",
          "exampleSentences": [
            {
              "english": "He ran to the store.",
              "korean": "그는 가게로 달려갔다."
            }
          ]
        }
      ],
      "synonyms": ["sprint", "jog"],
      "notes": "run의 과거형은 ran, 과거분사는 run으로 원형과 같음"
    }
  ]
}`;

// ── AI 프롬프트 예시
const AI_PROMPT = `아래 형식의 JSON을 생성해줘. 영어 단어장 앱에 가져오기할 파일이야.

규칙:
1. 최상위에 "version": 1 과 "words": [] 배열이 있어야 해
2. 각 단어 객체의 필수 필드: word, memorizationStatus, meanings
3. memorizationStatus는 반드시 "notStarted", "memorized", "confused", "wrong" 중 하나
4. meanings 배열의 각 항목에 partOfSpeech, koreanMeaning, englishMeaning, exampleSentences가 있어야 해
5. exampleSentences는 english / korean 쌍으로 작성
6. forms 객체에는 past, pastParticiple, presentParticiple, noun, adjective, adverb, plural 등 해당하는 것만 포함
7. formDetails 배열로 각 형태의 뜻과 예문을 추가로 작성 (formKey는 forms의 키와 일치)
8. synonyms는 문자열 배열
9. notes는 단어 학습에 도움이 될 메모

만들어줄 단어 목록:
[여기에 단어 목록을 입력하세요. 예: run, make, take, have, give]

각 단어마다 의미, 예문, 단어 형태 변화를 영어 원어민 수준으로 상세하게 작성해줘.
결과는 파싱 가능한 JSON만 출력하고 다른 설명은 넣지 마.`;

// ── 필드 설명 데이터
const FIELDS = [
  { name: 'word', type: 'string', required: true, desc: '영어 단어 (필수)' },
  { name: 'pronunciation', type: 'string', required: false, desc: '발음 기호 (예: rʌn)' },
  {
    name: 'memorizationStatus',
    type: 'string',
    required: true,
    desc: '"notStarted" | "memorized" | "confused" | "wrong"',
  },
  { name: 'meanings', type: 'array', required: true, desc: '뜻 목록 (필수). 각 항목에 partOfSpeech, koreanMeaning, englishMeaning, exampleSentences' },
  { name: 'forms', type: 'object', required: false, desc: '형태 변화: past, pastParticiple, presentParticiple, noun, adjective, adverb, plural' },
  { name: 'formDetails', type: 'array', required: false, desc: '형태별 뜻 + 예문. formKey는 forms의 키와 일치' },
  { name: 'synonyms', type: 'array', required: false, desc: '동의어 문자열 배열' },
  { name: 'notes', type: 'string', required: false, desc: '메모' },
];

export default function ImportGuideScreen() {
  const { theme } = useTheme();
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [jsonExpanded, setJsonExpanded] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);

  const copyJson = async () => {
    Clipboard.setString(JSON_EXAMPLE);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const copyPrompt = async () => {
    Clipboard.setString(AI_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── 소개 */}
        <View style={[styles.infoCard, { backgroundColor: theme.primaryBg, borderColor: theme.primaryLight }]}>
          <Ionicons name="information-circle-outline" size={22} color={theme.primary} />
          <Text style={[styles.infoText, { color: theme.text.secondary }]}>
            JSON 파일을 만들어 단어를 한꺼번에 가져올 수 있습니다.{'\n'}
            ChatGPT, Claude 등 AI에게 아래 프롬프트를 붙여넣어 JSON을 생성한 뒤
            설정 화면의 <Text style={[styles.bold, { color: theme.primary }]}>가져오기</Text> 버튼을 사용하세요.
          </Text>
        </View>

        {/* ── 진행 단계 */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <Text style={[styles.cardTitle, { color: theme.text.primary }]}>사용 방법</Text>
          {[
            { step: '1', icon: 'copy-outline', text: '아래 AI 프롬프트를 복사하세요' },
            { step: '2', icon: 'chatbubble-ellipses-outline', text: 'ChatGPT / Claude 등에 붙여넣고 원하는 단어 목록을 추가하세요' },
            { step: '3', icon: 'document-text-outline', text: 'AI가 생성한 JSON을 파일(.json)로 저장하세요' },
            { step: '4', icon: 'settings-outline', text: '앱 설정 → 데이터 가져오기로 파일을 불러오세요' },
          ].map(({ step, icon, text }) => (
            <View key={step} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: theme.primary }]}>
                <Text style={styles.stepNum}>{step}</Text>
              </View>
              <Ionicons name={icon as any} size={18} color={theme.primary} style={styles.stepIcon} />
              <Text style={[styles.stepText, { color: theme.text.secondary }]}>{text}</Text>
            </View>
          ))}
        </View>

        {/* ── AI 프롬프트 */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setPromptExpanded((v) => !v)}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text.primary }]}>AI 프롬프트 복사</Text>
            <Ionicons name={promptExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.text.light} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.copyBtn, { borderColor: theme.primary, backgroundColor: theme.primaryBg }, copiedPrompt && styles.copyBtnSuccess]}
            onPress={copyPrompt}
          >
            <Ionicons name={copiedPrompt ? 'checkmark-circle' : 'copy-outline'} size={18} color={copiedPrompt ? '#fff' : theme.primary} />
            <Text style={[styles.copyBtnText, { color: theme.primary }, copiedPrompt && styles.copyBtnTextSuccess]}>
              {copiedPrompt ? '복사됨!' : '프롬프트 클립보드 복사'}
            </Text>
          </TouchableOpacity>
          {promptExpanded && (
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{AI_PROMPT}</Text>
            </View>
          )}
        </View>

        {/* ── JSON 구조 설명 */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <Text style={[styles.cardTitle, { color: theme.text.primary }]}>JSON 필드 설명</Text>
          <View style={[styles.table, { borderColor: theme.border }]}>
            <View style={[styles.tableRow, styles.tableHeader, { borderBottomColor: theme.borderLight }]}>
              <Text style={[styles.tableCell, styles.tableCellKey, styles.tableHeaderText, { color: theme.text.secondary }]}>필드</Text>
              <Text style={[styles.tableCell, styles.tableCellType, styles.tableHeaderText, { color: theme.text.secondary }]}>타입</Text>
              <Text style={[styles.tableCell, styles.tableCellReq, styles.tableHeaderText, { color: theme.text.secondary }]}>필수</Text>
              <Text style={[styles.tableCell, styles.tableCellDesc, styles.tableHeaderText, { color: theme.text.secondary }]}>설명</Text>
            </View>
            {FIELDS.map((f) => (
              <View key={f.name} style={[styles.tableRow, { borderBottomColor: theme.borderLight }]}>
                <Text style={[styles.tableCell, styles.tableCellKey, styles.fieldName, { color: theme.primary }]}>{f.name}</Text>
                <Text style={[styles.tableCell, styles.tableCellType, styles.fieldType, { color: theme.text.light }]}>{f.type}</Text>
                <View style={[styles.tableCell, styles.tableCellReq]}>
                  {f.required ? (
                    <View style={styles.reqBadge}>
                      <Text style={styles.reqText}>필수</Text>
                    </View>
                  ) : (
                    <Text style={[styles.optText, { color: theme.text.light }]}>선택</Text>
                  )}
                </View>
                <Text style={[styles.tableCell, styles.tableCellDesc, styles.fieldDesc, { color: theme.text.secondary }]}>{f.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── JSON 예시 */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.borderLight }]}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setJsonExpanded((v) => !v)}>
            <Ionicons name="code-outline" size={18} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text.primary }]}>JSON 예시 보기</Text>
            <Ionicons name={jsonExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.text.light} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.copyBtn, { borderColor: theme.primary, backgroundColor: theme.primaryBg }, copiedJson && styles.copyBtnSuccess]}
            onPress={copyJson}
          >
            <Ionicons name={copiedJson ? 'checkmark-circle' : 'copy-outline'} size={18} color={copiedJson ? '#fff' : theme.primary} />
            <Text style={[styles.copyBtnText, { color: theme.primary }, copiedJson && styles.copyBtnTextSuccess]}>
              {copiedJson ? '복사됨!' : '예시 JSON 복사'}
            </Text>
          </TouchableOpacity>
          {jsonExpanded && (
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{JSON_EXAMPLE}</Text>
            </View>
          )}
        </View>

        {/* ── 주의사항 */}
        <View style={[styles.card, styles.warningCard]}>
          <Text style={[styles.cardTitle, styles.warningTitle]}>⚠️ 주의사항</Text>
          {[
            '이미 등록된 단어(동일 철자)는 자동으로 건너뜁니다.',
            'memorizationStatus 값이 잘못된 경우 해당 단어는 오류로 처리됩니다.',
            'JSON 파일은 반드시 UTF-8 인코딩으로 저장하세요.',
            'AI가 생성한 JSON에 설명 텍스트가 포함되어 있다면 JSON 부분만 따로 저장하세요.',
          ].map((note, i) => (
            <View key={i} style={styles.warningRow}>
              <Text style={styles.warningBullet}>•</Text>
              <Text style={styles.warningText}>{note}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.base,
    paddingBottom: 40,
    gap: Spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  bold: { fontWeight: '700' },
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    ...Shadow.sm,
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: FontSizes.base,
    fontWeight: '700',
  },
  // 단계
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepNum: {
    fontSize: FontSizes.xs,
    color: '#fff',
    fontWeight: '700',
  },
  stepIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  stepText: {
    flex: 1,
    fontSize: FontSizes.sm,
    lineHeight: 22,
  },
  // 복사 버튼
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  copyBtnSuccess: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  copyBtnText: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
  },
  copyBtnTextSuccess: {
    color: '#fff',
  },
  // 코드 박스
  codeBox: {
    backgroundColor: '#1e1e2e',
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  codeText: {
    fontFamily: 'Courier New',
    fontSize: 11,
    color: '#cdd6f4',
    lineHeight: 18,
  },
  // 테이블
  table: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tableHeader: {},
  tableHeaderText: {
    fontWeight: '700',
  },
  tableCell: {
    paddingVertical: 7,
    paddingHorizontal: 6,
    fontSize: 11,
    alignSelf: 'center',
  },
  tableCellKey: { width: 90 },
  tableCellType: { width: 50 },
  tableCellReq: { width: 38, alignItems: 'center' },
  tableCellDesc: { flex: 1 },
  fieldName: {
    fontWeight: '600',
    fontFamily: 'Courier New',
  },
  fieldType: {
    fontStyle: 'italic',
    fontSize: 10,
  },
  fieldDesc: {
    fontSize: 11,
    lineHeight: 16,
  },
  reqBadge: {
    backgroundColor: Colors.error,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  reqText: { fontSize: 9, color: '#fff', fontWeight: '700' },
  optText: { fontSize: 10 },
  // 주의사항
  warningCard: {
    borderColor: '#f5c542',
    backgroundColor: '#fffbea',
  },
  warningTitle: { color: '#b8860b' },
  warningRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
  },
  warningBullet: {
    fontSize: FontSizes.sm,
    color: '#b8860b',
    marginTop: 1,
  },
  warningText: {
    flex: 1,
    fontSize: FontSizes.sm,
    color: '#8b6914',
    lineHeight: 20,
  },
});
