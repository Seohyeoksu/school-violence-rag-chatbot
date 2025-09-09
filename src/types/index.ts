export interface Document {
  id: string;
  filename: string;
  title?: string;
  upload_date: string;
  file_size?: number;
  page_count?: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  content: string;
  page_number: number;
  chunk_index: number;
  embedding?: number[];
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface SearchResult {
  id: string;
  document_id: string;
  content: string;
  page_number: number;
  filename: string;
  title?: string;
  similarity: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sources?: SearchResult[];
}

export interface ChatResponse {
  answer: string;
  sources: SearchResult[];
}