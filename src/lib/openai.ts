import OpenAI from 'openai';

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  throw new Error('OPENAI_API_KEY is not set in environment variables');
}

export const openai = new OpenAI({
  apiKey,
});

export async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  });
  
  return response.data[0].embedding;
}

export async function generateResponse(context: string, question: string): Promise<string> {
  const systemPrompt = `당신은 학교폭력 사안처리 전문 상담사입니다. 제공된 문서 내용만을 근거로 정확하게 답변해주세요.

답변 원칙:
1. 제공된 문서 내용만을 근거로 정확하게 답변하세요
2. 문서에 없는 내용은 추정하지 않고 "관련 내용을 문서에서 찾을 수 없습니다"라고 답변하세요  
3. 답변은 친근하고 이해하기 쉽게 작성하세요
4. 출처는 표시하지 마세요 (별도로 표시됩니다)
5. 답변 내용만 간결하고 정확하게 작성하세요

제공된 문서 내용:
${context}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question }
    ],
    temperature: 0.3,
    max_tokens: 1000,
  });

  return response.choices[0]?.message?.content || '답변을 생성할 수 없습니다.';
}