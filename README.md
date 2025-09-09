# 학교폭력 사안처리 RAG 챗봇

학교폭력 사안처리 매뉴얼 PDF를 기반으로 답변하는 RAG(Retrieval-Augmented Generation) 챗봇입니다.

## 주요 기능

- 📚 PDF 문서 기반 질의응답
- 🔍 벡터 유사도 검색으로 관련 내용 찾기
- 💬 카카오톡 스타일의 채팅 UI
- 📝 답변에 정확한 출처 표시
- 🤖 GPT-4o-mini를 활용한 자연스러운 답변

## 기술 스택

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL + pgvector)
- **AI**: OpenAI API (임베딩 + GPT-4o-mini)
- **배포**: Vercel

## 설치 및 설정

### 1. 프로젝트 클론 및 의존성 설치

```bash
git clone <repository-url>
cd school-violence-rag-chatbot
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일에 다음 환경 변수를 설정하세요:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key
```

### 3. Supabase 데이터베이스 설정

1. Supabase 프로젝트를 생성합니다.
2. `database/schema.sql` 파일의 내용을 Supabase SQL 에디터에서 실행합니다.

### 4. PDF 문서 인덱싱

PDF 문서를 데이터베이스에 인덱싱하려면:

```bash
# PDF 파일들이 있는 디렉토리를 지정
npm run index-pdfs ./path/to/pdf/directory
```

### 5. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000에서 애플리케이션을 확인할 수 있습니다.

## 프로젝트 구조

```
school-violence-rag-chatbot/
├── src/app/                  # Next.js 앱 라우터
│   ├── api/ask/             # 질문 처리 API
│   ├── globals.css          # 글로벌 스타일
│   ├── layout.tsx           # 루트 레이아웃
│   └── page.tsx             # 메인 페이지
├── components/              # React 컴포넌트
│   ├── ChatInterface.tsx    # 채팅 인터페이스
│   └── MessageBubble.tsx    # 메시지 말풍선
├── lib/                     # 유틸리티 라이브러리
│   ├── supabase.ts         # Supabase 클라이언트
│   ├── openai.ts           # OpenAI 클라이언트
│   └── embeddings.ts       # 임베딩 관련 함수
├── scripts/                 # 유틸리티 스크립트
│   └── index-pdfs.ts       # PDF 인덱싱 스크립트
├── types/                   # TypeScript 타입 정의
│   └── index.ts            # 공통 타입들
└── database/               # 데이터베이스 스키마
    └── schema.sql          # Supabase 테이블 스키마
```

## API 엔드포인트

### POST /api/ask

사용자의 질문을 받아 AI 답변을 반환합니다.

**요청:**
```json
{
  "question": "학교폭력 신고는 어떻게 하나요?"
}
```

**응답:**
```json
{
  "answer": "AI가 생성한 답변",
  "sources": [
    {
      "id": "chunk_id",
      "document_id": "document_id",
      "content": "관련 문서 내용",
      "page_number": 15,
      "filename": "manual.pdf",
      "title": "학교폭력 매뉴얼",
      "similarity": 0.85
    }
  ]
}
```

## 답변 원칙

1. **PDF 문서 내용만을 근거로 답변**: 문서에 없는 내용은 추정하지 않습니다.
2. **출처 명시**: 모든 답변에 [문서명 p.페이지번호] 형식으로 출처를 표시합니다.
3. **관련 내용 부재 시**: "관련 내용을 찾을 수 없습니다"라고 명확히 안내합니다.

## 배포

Vercel을 사용한 배포:

```bash
npm run build
# Vercel CLI를 사용하거나 GitHub 연동으로 배포
```

## 라이선스

MIT License