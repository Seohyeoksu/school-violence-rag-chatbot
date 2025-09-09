'use client';

import { useState } from 'react';
import { ChatMessage } from '@/types';

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [showAllSources, setShowAllSources] = useState(false);

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[70%] px-4 py-3 rounded-2xl ${
          isUser
            ? 'bg-yellow-400 text-gray-800 rounded-br-md'
            : 'bg-white text-gray-800 border border-gray-200 rounded-bl-md shadow-sm'
        }`}
      >
        <div className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
        
        {/* AI 응답의 출처 표시 */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-gray-500 font-medium">
                📚 참고 문서 ({message.sources?.length || 0}개)
              </div>
              {(message.sources?.length || 0) > 3 && (
                <button
                  onClick={() => setShowAllSources(!showAllSources)}
                  className="text-xs text-blue-500 hover:text-blue-700 underline"
                >
                  {showAllSources ? '접기' : '모두 보기'}
                </button>
              )}
            </div>
            
            <div className="text-xs text-gray-400">
              {(showAllSources ? message.sources : message.sources?.slice(0, 3) || []).map((source, index) => (
                <div key={source.id} className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-start justify-between mb-2">
                    <div className="font-medium text-gray-700 text-sm">
                      📄 {source.filename.replace('.pdf', '')} p.{source.page_number}
                    </div>
                    <div className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded">
                      유사도 {Math.round(source.similarity * 100)}%
                    </div>
                  </div>
                  
                  <div className="mb-2">
                    <div className="text-xs text-gray-500 font-medium mb-1">📋 참고 내용:</div>
                    <div className="text-xs text-gray-600 leading-relaxed bg-white p-2 rounded border-l-2 border-blue-200">
                      "{source.content}"
                    </div>
                  </div>
                  
                  {index < (showAllSources ? message.sources : message.sources?.slice(0, 3) || []).length - 1 && (
                    <div className="border-b border-gray-200 mt-2"></div>
                  )}
                </div>
              ))}
              
              {!showAllSources && (message.sources?.length || 0) > 3 && (
                <div className="text-center py-2">
                  <div className="text-xs text-gray-400">
                    ... 그 외 {(message.sources?.length || 0) - 3}개 문서 더 있음
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        
        <div className="mt-2 text-xs text-gray-400">
          {message.timestamp.toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  );
}