import fs from 'fs';
import path from 'path';
import * as dotenv from 'dotenv';

// 가장 먼저 환경 변수 로드
dotenv.config({ path: '.env.local' });

import pdfParse from 'pdf-parse';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

// 타입 정의
interface Database {
  public: {
    Tables: {
      documents: {
        Row: {
          id: string;
          filename: string;
          title: string | null;
          upload_date: string;
          file_size: number | null;
          page_count: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          filename: string;
          title?: string | null;
          upload_date?: string;
          file_size?: number | null;
          page_count?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          filename?: string;
          title?: string | null;
          upload_date?: string;
          file_size?: number | null;
          page_count?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      document_chunks: {
        Row: {
          id: string;
          document_id: string;
          content: string;
          page_number: number;
          chunk_index: number;
          embedding: number[] | null;
          metadata: Record<string, any> | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          content: string;
          page_number: number;
          chunk_index: number;
          embedding?: number[] | null;
          metadata?: Record<string, any> | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          content?: string;
          page_number?: number;
          chunk_index?: number;
          embedding?: number[] | null;
          metadata?: Record<string, any> | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const openaiApiKey = process.env.OPENAI_API_KEY!;

const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);
const openai = new OpenAI({ apiKey: openaiApiKey });

// 임베딩 생성 함수
async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  });
  
  return response.data[0].embedding;
}

// 텍스트 청크 분할 함수
function chunkText(text: string, chunkSize: number = 500): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim();
    if (currentChunk.length + trimmedSentence.length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = trimmedSentence;
    } else {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

interface PDFIndexingOptions {
  pdfDirectory: string;
  chunkSize?: number;
}

async function indexPDFs({ pdfDirectory, chunkSize = 500 }: PDFIndexingOptions) {
  try {
    console.log(`PDF 인덱싱 시작: ${pdfDirectory}`);
    
    if (!fs.existsSync(pdfDirectory)) {
      console.error(`디렉토리를 찾을 수 없습니다: ${pdfDirectory}`);
      return;
    }

    const pdfFiles = fs.readdirSync(pdfDirectory)
      .filter(file => file.toLowerCase().endsWith('.pdf'));

    console.log(`발견된 PDF 파일: ${pdfFiles.length}개`);

    for (const filename of pdfFiles) {
      console.log(`\n처리 중: ${filename}`);
      
      const filePath = path.join(pdfDirectory, filename);
      const fileStats = fs.statSync(filePath);
      const fileBuffer = fs.readFileSync(filePath);

      try {
        const pdfData = await pdfParse(fileBuffer);
        
        // 문서를 데이터베이스에 저장
        const { data: document, error: docError } = await supabase
          .from('documents')
          .insert({
            filename,
            title: filename.replace('.pdf', ''),
            file_size: fileStats.size,
            page_count: pdfData.numpages,
          })
          .select()
          .single();

        if (docError) {
          console.error(`문서 저장 실패 (${filename}):`, docError);
          continue;
        }

        console.log(`문서 저장 완료: ${filename} (ID: ${document.id})`);

        // 텍스트를 청크로 분할
        const chunks = chunkText(pdfData.text, chunkSize);
        console.log(`생성된 청크 수: ${chunks.length}`);
        
        // 전체 텍스트 길이 대비 페이지 수로 페이지 번호 추정
        const totalTextLength = pdfData.text.length;
        const totalPages = pdfData.numpages;

        // 각 청크를 처리
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          console.log(`청크 ${i + 1}/${chunks.length} 처리 중...`);

          try {
            // 임베딩 생성
            const embedding = await createEmbedding(chunk);

            // 현재 청크의 전체 텍스트 내 위치를 기반으로 페이지 추정
            const chunkPosition = pdfData.text.indexOf(chunk.substring(0, 50));
            const estimatedPage = chunkPosition > 0 
              ? Math.max(1, Math.min(totalPages, Math.ceil((chunkPosition / totalTextLength) * totalPages)))
              : Math.ceil(((i + 1) / chunks.length) * totalPages);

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
              console.error(`청크 저장 실패 (${filename}, 청크 ${i}):`, chunkError);
              continue;
            }

            // API 제한을 피하기 위해 잠시 대기
            await new Promise(resolve => setTimeout(resolve, 100));
          } catch (embeddingError) {
            console.error(`임베딩 생성 실패 (${filename}, 청크 ${i}):`, embeddingError);
          }
        }

        console.log(`${filename} 인덱싱 완료`);
      } catch (pdfError) {
        console.error(`PDF 파싱 실패 (${filename}):`, pdfError);
      }
    }

    console.log('\nPDF 인덱싱 작업 완료');
  } catch (error) {
    console.error('인덱싱 중 오류 발생:', error);
  }
}

// 스크립트 실행
async function main() {
  const pdfDirectory = process.argv[2];
  
  if (!pdfDirectory) {
    console.error('사용법: npm run index-pdfs <PDF_디렉토리_경로>');
    console.error('예시: npm run index-pdfs ./pdfs');
    process.exit(1);
  }

  await indexPDFs({ pdfDirectory });
}

// 스크립트가 직접 실행된 경우에만 main 함수 실행
if (require.main === module) {
  main().catch(console.error);
}