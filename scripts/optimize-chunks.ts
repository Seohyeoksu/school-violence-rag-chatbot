import fs from 'fs';
import path from 'path';
import * as dotenv from 'dotenv';

// 가장 먼저 환경 변수 로드
dotenv.config({ path: '.env.local' });

import pdfParse from 'pdf-parse';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const openaiApiKey = process.env.OPENAI_API_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);
const openai = new OpenAI({ apiKey: openaiApiKey });

// 임베딩 생성 함수
async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  });
  
  return response.data[0].embedding;
}

// 개선된 청크 분할 함수
function optimizedChunkText(text: string, targetSize: number = 700): string[] {
  // 1. 문단 단위로 먼저 분할 (더 자연스러운 경계)
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    const cleanParagraph = paragraph.trim();
    
    // 현재 청크에 추가했을 때 목표 크기를 초과하면 새 청크 시작
    if (currentChunk.length + cleanParagraph.length > targetSize && currentChunk.length > 0) {
      // 현재 청크가 너무 작으면 문장 단위로 추가 분할 시도
      if (currentChunk.length < targetSize * 0.7) {
        const sentences = cleanParagraph.split(/[.!?]+/).filter(s => s.trim().length > 0);
        
        for (const sentence of sentences) {
          const trimmedSentence = sentence.trim();
          if (currentChunk.length + trimmedSentence.length > targetSize) {
            chunks.push(currentChunk.trim());
            currentChunk = trimmedSentence;
          } else {
            currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
          }
        }
      } else {
        chunks.push(currentChunk.trim());
        currentChunk = cleanParagraph;
      }
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + cleanParagraph;
    }
  }

  // 마지막 청크 추가
  if (currentChunk.trim()) {
    // 마지막 청크가 너무 작으면 이전 청크와 합치기
    if (currentChunk.trim().length < targetSize * 0.3 && chunks.length > 0) {
      chunks[chunks.length - 1] += '\n\n' + currentChunk.trim();
    } else {
      chunks.push(currentChunk.trim());
    }
  }

  // 너무 작은 청크들을 합치기
  const optimizedChunks: string[] = [];
  let tempChunk = '';

  for (const chunk of chunks) {
    if (tempChunk.length + chunk.length < targetSize * 1.2) {
      tempChunk += (tempChunk ? '\n\n' : '') + chunk;
    } else {
      if (tempChunk) {
        optimizedChunks.push(tempChunk);
      }
      tempChunk = chunk;
    }
  }
  
  if (tempChunk) {
    optimizedChunks.push(tempChunk);
  }

  return optimizedChunks;
}

async function optimizeExistingChunks() {
  try {
    console.log('🔧 청크 최적화 시작...');

    // 1. 기존 청크 삭제
    console.log('기존 청크 삭제 중...');
    const { error: deleteError } = await supabase
      .from('document_chunks')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // 모든 청크 삭제

    if (deleteError) {
      console.error('청크 삭제 실패:', deleteError);
      return;
    }

    // 2. 문서 다시 처리
    const { data: documents } = await supabase
      .from('documents')
      .select('*');

    if (!documents?.length) {
      console.log('문서가 없습니다.');
      return;
    }

    for (const document of documents) {
      console.log(`\n${document.filename} 최적화 중...`);

      // PDF 파일 다시 읽기
      const pdfPath = path.join('./pdfs', document.filename);
      if (!fs.existsSync(pdfPath)) {
        console.log(`PDF 파일을 찾을 수 없습니다: ${pdfPath}`);
        continue;
      }

      const fileBuffer = fs.readFileSync(pdfPath);
      const pdfData = await pdfParse(fileBuffer);
      
      // 개선된 청크 분할
      const optimizedChunks = optimizedChunkText(pdfData.text, 700);
      console.log(`최적화된 청크 수: ${optimizedChunks.length}개`);

      const totalTextLength = pdfData.text.length;
      const totalPages = pdfData.numpages;

      // 청크 크기 분석
      const chunkSizes = optimizedChunks.map(c => c.length);
      const avgSize = chunkSizes.reduce((a, b) => a + b) / chunkSizes.length;
      const minSize = Math.min(...chunkSizes);
      const maxSize = Math.max(...chunkSizes);
      
      console.log(`청크 크기 - 평균: ${Math.round(avgSize)}자, 최소: ${minSize}자, 최대: ${maxSize}자`);

      // 각 최적화된 청크를 데이터베이스에 저장
      for (let i = 0; i < optimizedChunks.length; i++) {
        const chunk = optimizedChunks[i];
        
        // 진행률 표시 (50개마다)
        if ((i + 1) % 50 === 0 || i === optimizedChunks.length - 1) {
          console.log(`청크 ${i + 1}/${optimizedChunks.length} 처리 중...`);
        }

        try {
          // 임베딩 생성
          const embedding = await createEmbedding(chunk);

          // 페이지 번호 추정
          const chunkPosition = pdfData.text.indexOf(chunk.substring(0, 50));
          const estimatedPage = chunkPosition > 0 
            ? Math.max(1, Math.min(totalPages, Math.ceil((chunkPosition / totalTextLength) * totalPages)))
            : Math.ceil(((i + 1) / optimizedChunks.length) * totalPages);

          // 청크를 데이터베이스에 저장
          const { error: chunkError } = await supabase
            .from('document_chunks')
            .insert({
              document_id: document.id,
              content: chunk,
              page_number: estimatedPage,
              chunk_index: i,
              embedding,
            });

          if (chunkError) {
            console.error(`청크 ${i} 저장 실패:`, chunkError);
            continue;
          }

          // API 제한을 피하기 위해 잠시 대기
          await new Promise(resolve => setTimeout(resolve, 50));
        } catch (embeddingError) {
          console.error(`청크 ${i} 임베딩 생성 실패:`, embeddingError);
        }
      }

      console.log(`${document.filename} 최적화 완료`);
    }

    console.log('\n✅ 모든 청크 최적화 완료!');
  } catch (error) {
    console.error('청크 최적화 중 오류:', error);
  }
}

// 스크립트 실행
optimizeExistingChunks().catch(console.error);