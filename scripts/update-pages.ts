import fs from 'fs';
import path from 'path';
import * as dotenv from 'dotenv';

// 가장 먼저 환경 변수 로드
dotenv.config({ path: '.env.local' });

import pdfParse from 'pdf-parse';
import { createClient } from '@supabase/supabase-js';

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
        Update: {
          page_number?: number;
        };
      };
    };
  };
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey);

async function updatePageNumbers() {
  try {
    console.log('페이지 번호 업데이트 시작...');

    // 문서와 청크 가져오기
    const { data: documents } = await supabase
      .from('documents')
      .select('*');

    if (!documents?.length) {
      console.log('문서가 없습니다.');
      return;
    }

    for (const document of documents) {
      console.log(`\n${document.filename} 처리 중...`);

      // PDF 파일 다시 읽기
      const pdfPath = path.join('./pdfs', document.filename);
      if (!fs.existsSync(pdfPath)) {
        console.log(`PDF 파일을 찾을 수 없습니다: ${pdfPath}`);
        continue;
      }

      const fileBuffer = fs.readFileSync(pdfPath);
      const pdfData = await pdfParse(fileBuffer);
      
      const totalTextLength = pdfData.text.length;
      const totalPages = pdfData.numpages;

      console.log(`총 페이지 수: ${totalPages}, 텍스트 길이: ${totalTextLength}`);

      // 해당 문서의 청크들 가져오기
      const { data: chunks } = await supabase
        .from('document_chunks')
        .select('*')
        .eq('document_id', document.id)
        .order('chunk_index');

      if (!chunks?.length) {
        console.log('청크가 없습니다.');
        continue;
      }

      console.log(`${chunks.length}개 청크 페이지 번호 업데이트 중...`);

      // 각 청크의 페이지 번호 업데이트
      for (const chunk of chunks) {
        // 현재 청크의 전체 텍스트 내 위치를 기반으로 페이지 추정
        const chunkPosition = pdfData.text.indexOf(chunk.content.substring(0, 50));
        const estimatedPage = chunkPosition > 0 
          ? Math.max(1, Math.min(totalPages, Math.ceil((chunkPosition / totalTextLength) * totalPages)))
          : Math.ceil(((chunk.chunk_index + 1) / chunks.length) * totalPages);

        // 페이지 번호 업데이트
        const { error } = await supabase
          .from('document_chunks')
          .update({ page_number: estimatedPage })
          .eq('id', chunk.id);

        if (error) {
          console.error(`청크 ${chunk.id} 업데이트 실패:`, error);
        }

        // 진행상황 표시 (10개마다)
        if ((chunk.chunk_index + 1) % 10 === 0) {
          console.log(`${chunk.chunk_index + 1}/${chunks.length} 완료`);
        }
      }

      console.log(`${document.filename} 페이지 번호 업데이트 완료`);
    }

    console.log('\n모든 문서의 페이지 번호 업데이트 완료!');
  } catch (error) {
    console.error('페이지 번호 업데이트 중 오류:', error);
  }
}

// 스크립트 실행
updatePageNumbers().catch(console.error);