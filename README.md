# 영어 단어장 앱 (WordApp)

iOS / Android 크로스플랫폼 영어 단어장 앱입니다.  
React Native + Expo SDK 51로 제작되었으며, 인터넷 없이 로컬 SQLite에 모든 데이터를 저장합니다.

---

## 주요 기능

| 카테고리 | 기능 |
|---|---|
| 단어 관리 | 단어 추가/수정/삭제, 발음 기호, 품사, 한국어/영어 뜻, 예문 |
| 학습 보조 | TTS 발음 듣기 (속도 조절), 녹음 및 재생, 암기 상태 관리 |
| 스펠링 연습 | 힌트 3단계, 문자별 채점 시각화, 세션 통계 |
| 단어 정보 | 형태 변화 (과거형/복수형 등), 동의어, 사용자 메모 |
| 데이터 | JSON 내보내기/가져오기, 전체 초기화 |
| 설정 | 뜻 표시 방식 선택, TTS 속도 조절 |

---

## 개발 환경 요구 사항

- **Node.js** 18 이상
- **npm** 9 이상
- **Expo CLI** (`npm install -g expo-cli`)
- **iOS** 테스트: Mac + Xcode 15 이상  
- **Android** 테스트: Android Studio + Android 10(API 29) 이상
- **Expo Go** 앱 (빠른 테스트용): [iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)

---

## 설치 및 실행

```bash
# 1. 프로젝트 폴더 이동
cd WordApp

# 2. 패키지 설치
npm install

# 3. 개발 서버 시작
npx expo start
```

실행 후 터미널에 QR 코드가 표시됩니다.  
스마트폰의 **Expo Go** 앱으로 QR 코드를 스캔하면 바로 실행됩니다.

### 시뮬레이터/에뮬레이터로 실행

```bash
# iOS 시뮬레이터 (Mac 전용)
npx expo start --ios

# Android 에뮬레이터
npx expo start --android
```

---

## 프로젝트 구조

```
WordApp/
├── app/                          # expo-router 기반 라우트
│   ├── _layout.tsx               # 루트 레이아웃, DB 초기화
│   ├── (tabs)/
│   │   ├── _layout.tsx           # 하단 탭 네비게이터
│   │   ├── index.tsx             # 홈 (학습 현황 대시보드)
│   │   ├── words.tsx             # 단어 목록 (검색/필터/정렬)
│   │   ├── spelling.tsx          # 스펠링 연습
│   │   └── settings.tsx          # 설정
│   └── word/
│       ├── [id].tsx              # 단어 상세
│       ├── add.tsx               # 단어 추가
│       └── edit/[id].tsx         # 단어 수정
│
├── src/
│   ├── types/index.ts            # 공통 TypeScript 타입
│   ├── constants/colors.ts       # 색상·폰트·간격 상수
│   ├── database/
│   │   ├── database.ts           # SQLite 싱글턴 초기화
│   │   └── wordRepository.ts     # CRUD 리포지토리
│   ├── hooks/
│   │   ├── useSettings.ts        # 설정 로드/저장
│   │   ├── useTTS.ts             # TTS 래퍼
│   │   └── useRecording.ts       # 녹음/재생 래퍼
│   ├── utils/
│   │   ├── spellingUtils.ts      # 스펠링 비교, 힌트 생성
│   │   └── exportUtils.ts        # JSON 내보내기/가져오기
│   └── components/
│       ├── StatusBadge.tsx       # 암기 상태 뱃지
│       ├── TTSButton.tsx         # TTS 버튼
│       ├── WordCard.tsx          # 단어 목록 카드
│       ├── SynonymTags.tsx       # 동의어 태그
│       ├── WordFormsSection.tsx  # 형태 변화 표시
│       ├── MeaningSection.tsx    # 의미 목록 표시
│       ├── RecordingSection.tsx  # 녹음 UI
│       └── MeaningForm.tsx       # 의미 입력 폼
│
├── app.json                      # Expo 설정
├── babel.config.js
├── tsconfig.json
└── package.json
```

---

## 데이터 모델

### 암기 상태 (MemorizationStatus)

| 값 | 의미 |
|---|---|
| `memorized` | 외움 |
| `confused` | 헷갈림 |
| `wrong` | 틀림 |
| `notStarted` | 미학습 |

### 단어(WordEntry) 주요 필드

```ts
{
  id: string                    // UUID
  word: string                  // 영어 단어
  pronunciation?: string        // 발음 기호
  meanings: WordMeaning[]       // 의미 목록 (품사, 한/영 뜻, 예문)
  forms: WordForms              // 형태 변화 (과거형 등)
  synonyms: string[]            // 동의어
  notes: string                 // 메모
  memorizationStatus: ...       // 암기 상태
  studyStats: StudyStats        // 스펠링 정답/오답 횟수
  recordings: Recording[]       // 녹음 파일 목록
}
```

---

## 주요 라이브러리

| 라이브러리 | 용도 |
|---|---|
| `expo-router ~3.5.23` | 파일 기반 네비게이션 |
| `expo-sqlite ~14.0.6` | 로컬 SQLite 저장소 |
| `expo-speech ~12.0.2` | TTS 발음 |
| `expo-av ~14.0.6` | 녹음 및 오디오 재생 |
| `expo-file-system ~17.0.4` | 녹음 파일 저장 |
| `expo-crypto ~13.0.2` | UUID 생성 |
| `@react-native-async-storage/async-storage` | 앱 설정 저장 |
| `expo-sharing + expo-document-picker` | JSON 내보내기/가져오기 |

---

## 권한 안내

앱 실행 시 아래 권한을 요청합니다.

- **마이크 (Microphone)**: 단어 발음 녹음 기능에 사용
- **미디어 라이브러리 (Android)**: 녹음 파일 저장에 사용

---

## 자주 묻는 질문

**Q. 데이터가 어디에 저장되나요?**  
앱의 로컬 SQLite 데이터베이스에 저장됩니다. 서버나 클라우드에 전송되지 않습니다.

**Q. 앱을 삭제하면 데이터도 삭제되나요?**  
네. 앱 삭제 전에 설정 → 데이터 내보내기로 JSON 백업을 권장합니다.

**Q. 오프라인에서 사용할 수 있나요?**  
예, 모든 기능이 인터넷 없이 동작합니다.

---

## 라이선스

MIT
