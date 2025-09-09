# 🚀 학교폭력 RAG 챗봇 배포 가이드

## 📋 배포 전 체크리스트

### ✅ 필수 준비사항
- [ ] Supabase 프로젝트 생성 및 설정 완료
- [ ] OpenAI API 키 준비
- [ ] PDF 문서 인덱싱 완료
- [ ] GitHub 계정 및 리포지토리 준비
- [ ] Vercel 계정 준비

## 🔧 1단계: GitHub 리포지토리 설정

### 1.1 Git 초기화 (아직 안 했다면)
```bash
cd school-violence-rag-chatbot
git init
git add .
git commit -m "Initial commit: School violence RAG chatbot"
```

### 1.2 GitHub에 리포지토리 생성
1. GitHub에서 새 리포지토리 생성
2. 리포지토리 이름: `school-violence-rag-chatbot`
3. Private 또는 Public 선택

### 1.3 원격 리포지토리 연결
```bash
git remote add origin https://github.com/YOUR_USERNAME/school-violence-rag-chatbot.git
git branch -M main
git push -u origin main
```

## ☁️ 2단계: Vercel 배포

### 2.1 Vercel 계정 생성
1. https://vercel.com 접속
2. GitHub 계정으로 로그인

### 2.2 프로젝트 배포
1. Vercel 대시보드에서 "New Project" 클릭
2. GitHub 리포지토리 선택
3. Framework: Next.js (자동 감지)
4. Build Command: `npm run build`
5. Install Command: `npm install`

### 2.3 환경 변수 설정
Vercel 프로젝트 Settings > Environment Variables에서 추가:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
OPENAI_API_KEY=sk-proj-your-openai-api-key
```

⚠️ **주의**: `SUPABASE_SERVICE_ROLE_KEY`는 배포에 필요하지 않습니다 (PDF 인덱싱용)

## 🗄️ 3단계: 데이터베이스 설정 확인

### 3.1 Supabase 설정 확인
1. Supabase 프로젝트 대시보드 접속
2. SQL Editor에서 테이블 존재 확인:
   - `documents` 테이블
   - `document_chunks` 테이블
   - `match_documents` 함수

### 3.2 인덱싱 데이터 확인
```sql
SELECT COUNT(*) FROM documents;
SELECT COUNT(*) FROM document_chunks;
SELECT filename, page_count FROM documents;
```

## 🔍 4단계: 배포 후 테스트

### 4.1 기본 동작 확인
1. Vercel URL 접속 (예: https://your-app.vercel.app)
2. 채팅 인터페이스 로딩 확인
3. 간단한 질문 테스트

### 4.2 성능 테스트
다음 질문들로 테스트:
- "학교폭력 신고 절차는?"
- "피해학생 보호조치는?"
- "가해학생 선도교육은?"

## 🐛 문제 해결

### 일반적인 문제들

#### 1. 환경 변수 오류
```
Error: Missing credentials
```
**해결**: Vercel 환경 변수 다시 확인 및 재배포

#### 2. API 응답 시간 초과
```
Error: Function execution timed out
```
**해결**: vercel.json에서 maxDuration 조정

#### 3. 데이터베이스 연결 오류
```
Error: Could not find table 'documents'
```
**해결**: Supabase 스키마 다시 실행

### 로그 확인 방법
1. Vercel 대시보드 > Functions 탭
2. 최근 실행 로그 확인
3. 에러 메시지 분석

## 📱 5단계: 도메인 설정 (선택사항)

### 5.1 커스텀 도메인 연결
1. Vercel 프로젝트 Settings > Domains
2. 도메인 추가 (예: chatbot.yourdomain.com)
3. DNS 설정 (A 레코드 또는 CNAME)

## 🔄 6단계: 지속적인 배포 (CI/CD)

### 자동 배포 설정
- GitHub에 푸시할 때마다 자동 배포
- Pull Request 시 미리보기 배포
- Production과 Preview 환경 분리

### 업데이트 방법
```bash
# 로컬에서 수정 후
git add .
git commit -m "Update: 기능 개선"
git push origin main
# Vercel에서 자동 배포됨
```

## 📊 7단계: 모니터링 설정

### Vercel Analytics 활성화
1. Vercel 프로젝트 > Analytics
2. 사용자 접속 및 성능 모니터링

### 에러 추적
1. Vercel > Functions > Logs
2. 실시간 에러 모니터링

## 🎉 배포 완료!

배포가 완료되면 다음 URL에서 접속 가능:
- **Production**: https://your-app.vercel.app
- **Custom Domain**: https://your-custom-domain.com

### 최종 확인사항
- [ ] 웹사이트 로딩 확인
- [ ] 채팅 기능 정상 동작
- [ ] 모바일에서도 정상 동작
- [ ] 응답 속도 acceptable 수준
- [ ] 에러 로그 없음

---

## 🆘 지원 및 문의

배포 중 문제가 발생하면:
1. Vercel 공식 문서 확인
2. Supabase 상태 페이지 확인  
3. GitHub Issues에 문제 보고

**축하합니다! 🎊 학교폭력 상담 챗봇이 성공적으로 배포되었습니다!**