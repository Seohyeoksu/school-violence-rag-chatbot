import { createEmbedding } from './openai';
import { supabase } from './supabase';

export async function searchSimilarDocuments(
  query: string, 
  matchThreshold: number = 0.75, // 임계값을 75%로 상향 조정 (더 정확한 결과)
  matchCount: number = 3 // 결과 수를 3개로 줄여 속도 향상
) {
  try {
    console.log(`검색 중: "${query}" (임계값: ${matchThreshold}, 결과수: ${matchCount})`);
    const startTime = Date.now();
    
    const queryEmbedding = await createEmbedding(query);
    const embeddingTime = Date.now() - startTime;
    
    const { data, error } = await supabase.rpc('match_documents', {
      query_embedding: queryEmbedding,
      match_threshold: matchThreshold,
      match_count: matchCount,
    });

    const totalTime = Date.now() - startTime;
    console.log(`검색 완료: ${totalTime}ms (임베딩: ${embeddingTime}ms, DB검색: ${totalTime - embeddingTime}ms)`);

    if (error) {
      console.error('Error searching documents:', error);
      return [];
    }

    // 결과를 유사도 순으로 정렬 (이미 정렬되어 있지만 확실히)
    const results = (data || []).sort((a, b) => b.similarity - a.similarity);
    console.log(`검색 결과 ${results.length}개, 최고 유사도: ${Math.round((results[0]?.similarity || 0) * 100)}%`);
    
    return results;
  } catch (error) {
    console.error('Error in searchSimilarDocuments:', error);
    return [];
  }
}

export function chunkText(text: string, chunkSize: number = 500): string[] {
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