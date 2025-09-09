import { NextRequest, NextResponse } from 'next/server';
import { searchSimilarDocuments } from '@/lib/embeddings';
import { generateResponse } from '@/lib/openai';
import { ChatResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: '질문을 입력해주세요.' },
        { status: 400 }
      );
    }

    // 유사한 문서 검색
    console.log('문서 검색 중:', question);
    const searchResults = await searchSimilarDocuments(question, 0.7, 5);

    if (searchResults.length === 0) {
      return NextResponse.json<ChatResponse>({
        answer: '죄송합니다. 질문과 관련된 내용을 문서에서 찾을 수 없습니다. 다른 키워드로 질문해주세요.',
        sources: []
      });
    }

    // 컨텍스트 생성
    const context = searchResults
      .map((result: any, index: number) => 
        `[${index + 1}] ${result.filename} p.${result.page_number}: ${result.content}`
      )
      .join('\n\n');

    console.log('AI 응답 생성 중...');
    
    // AI 응답 생성
    const answer = await generateResponse(context, question);

    // 출처 정보 포함하여 응답
    const response: ChatResponse = {
      answer,
      sources: searchResults
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('API 에러:', error);
    
    return NextResponse.json(
      { error: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 500 }
    );
  }
}