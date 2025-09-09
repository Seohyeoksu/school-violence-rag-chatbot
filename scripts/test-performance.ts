import fs from 'fs';
import * as dotenv from 'dotenv';

// 가장 먼저 환경 변수 로드
dotenv.config({ path: '.env.local' });

import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

// 임베딩 생성 함수 (독립)
async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  });
  return response.data[0].embedding;
}

// 검색 함수 (독립)
async function searchSimilarDocuments(
  query: string, 
  matchThreshold: number = 0.7, 
  matchCount: number = 5
) {
  try {
    const queryEmbedding = await createEmbedding(query);
    
    const { data, error } = await supabase.rpc('match_documents', {
      query_embedding: queryEmbedding,
      match_threshold: matchThreshold,
      match_count: matchCount,
    });

    if (error) {
      console.error('Error searching documents:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in searchSimilarDocuments:', error);
    return [];
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const testQueries = [
  "학교폭력 신고 절차는 어떻게 되나요?",
  "피해학생 보호조치에는 어떤 것이 있나요?",
  "가해학생 선도교육은 언제 실시하나요?",
  "학교폭력심의위원회는 언제 열리나요?",
  "분쟁조정 신청은 어떻게 하나요?"
];

async function testSearchPerformance() {
  console.log('🔍 RAG 성능 테스트 시작...\n');

  // 1. 데이터베이스 통계
  console.log('📊 데이터베이스 통계:');
  const { data: docs } = await supabase.from('documents').select('*');
  const { data: chunks } = await supabase.from('document_chunks').select('*');
  
  console.log(`- 문서 수: ${docs?.length || 0}개`);
  console.log(`- 청크 수: ${chunks?.length || 0}개`);
  
  if (chunks && chunks.length > 0) {
    const avgChunkLength = chunks.reduce((sum, chunk) => sum + chunk.content.length, 0) / chunks.length;
    console.log(`- 평균 청크 크기: ${Math.round(avgChunkLength)}자`);
  }

  console.log('\n🧪 검색 성능 테스트:');
  
  let totalSearchTime = 0;
  let totalResults = 0;
  let totalRelevantResults = 0;

  for (const [index, query] of testQueries.entries()) {
    console.log(`\n${index + 1}. "${query}"`);
    
    const startTime = Date.now();
    
    // 여러 임계값으로 테스트
    const results = await searchSimilarDocuments(query, 0.7, 5);
    
    const searchTime = Date.now() - startTime;
    totalSearchTime += searchTime;
    totalResults += results.length;
    
    // 유사도 0.8 이상을 고품질로 간주
    const highQualityResults = results.filter(r => r.similarity > 0.8);
    totalRelevantResults += highQualityResults.length;
    
    console.log(`   ⏱️  검색 시간: ${searchTime}ms`);
    console.log(`   📄 결과 수: ${results.length}개`);
    console.log(`   ⭐ 고품질 결과: ${highQualityResults.length}개 (유사도 > 80%)`);
    
    if (results.length > 0) {
      console.log(`   🎯 최고 유사도: ${Math.round(results[0].similarity * 100)}%`);
      console.log(`   📖 최고 결과 페이지: p.${results[0].page_number}`);
    } else {
      console.log(`   ❌ 검색 결과 없음`);
    }
  }

  console.log('\n📈 전체 통계:');
  console.log(`- 평균 검색 시간: ${Math.round(totalSearchTime / testQueries.length)}ms`);
  console.log(`- 평균 결과 수: ${Math.round(totalResults / testQueries.length)}개`);
  console.log(`- 평균 고품질 결과: ${Math.round(totalRelevantResults / testQueries.length)}개`);
  console.log(`- 고품질 비율: ${Math.round((totalRelevantResults / totalResults) * 100)}%`);

  // 3. 다양한 임계값으로 테스트
  console.log('\n🎛️  임계값별 성능 비교:');
  const testQuery = "학교폭력 신고 절차";
  
  for (const threshold of [0.5, 0.6, 0.7, 0.8]) {
    const results = await searchSimilarDocuments(testQuery, threshold, 10);
    console.log(`   임계값 ${threshold}: ${results.length}개 결과`);
  }

  console.log('\n✅ 성능 테스트 완료');
}

// 성능 개선 제안
async function suggestImprovements() {
  console.log('\n💡 성능 개선 제안:');
  
  const { data: chunks } = await supabase.from('document_chunks').select('*').limit(100);
  
  if (chunks) {
    const chunkSizes = chunks.map(c => c.content.length);
    const avgSize = chunkSizes.reduce((a, b) => a + b) / chunkSizes.length;
    const minSize = Math.min(...chunkSizes);
    const maxSize = Math.max(...chunkSizes);
    
    console.log(`\n📏 청크 크기 분석:`);
    console.log(`- 평균: ${Math.round(avgSize)}자`);
    console.log(`- 최소: ${minSize}자`);
    console.log(`- 최대: ${maxSize}자`);
    
    if (avgSize < 300) {
      console.log('⚠️  청크가 너무 작습니다. 600-800자로 늘리는 것을 권장합니다.');
    }
    if (avgSize > 1000) {
      console.log('⚠️  청크가 너무 큽니다. 600-800자로 줄이는 것을 권장합니다.');
    }
    if (maxSize - minSize > 500) {
      console.log('⚠️  청크 크기 편차가 큽니다. 일관된 크기로 조정을 권장합니다.');
    }
  }
}

async function main() {
  try {
    await testSearchPerformance();
    await suggestImprovements();
  } catch (error) {
    console.error('테스트 중 오류:', error);
  }
}

main().catch(console.error);