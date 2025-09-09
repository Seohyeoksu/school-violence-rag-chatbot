-- Enable the pgvector extension to handle vector operations
create extension if not exists vector;

-- Create documents table to store PDF metadata
create table documents (
  id uuid default gen_random_uuid() primary key,
  filename text not null,
  title text,
  upload_date timestamp with time zone default now(),
  file_size integer,
  page_count integer,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create document_chunks table to store chunked content with embeddings
create table document_chunks (
  id uuid default gen_random_uuid() primary key,
  document_id uuid references documents(id) on delete cascade,
  content text not null,
  page_number integer not null,
  chunk_index integer not null,
  embedding vector(1536), -- OpenAI embeddings are 1536 dimensions
  metadata jsonb default '{}',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create index on document_id for faster queries
create index idx_document_chunks_document_id on document_chunks(document_id);

-- Create index on page_number for faster page-based queries
create index idx_document_chunks_page_number on document_chunks(page_number);

-- Create index on embedding using ivfflat for vector similarity search
create index idx_document_chunks_embedding on document_chunks 
using ivfflat (embedding vector_cosine_ops) 
with (lists = 100);

-- Create function to automatically update the updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers to automatically update updated_at
create trigger update_documents_updated_at
  before update on documents
  for each row execute function update_updated_at_column();

create trigger update_document_chunks_updated_at
  before update on document_chunks
  for each row execute function update_updated_at_column();

-- Create function for similarity search
create or replace function match_documents(
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  page_number int,
  filename text,
  title text,
  similarity float
)
language sql stable
as $$
  select
    dc.id,
    dc.document_id,
    dc.content,
    dc.page_number,
    d.filename,
    d.title,
    1 - (dc.embedding <=> query_embedding) as similarity
  from document_chunks dc
  join documents d on dc.document_id = d.id
  where 1 - (dc.embedding <=> query_embedding) > match_threshold
  order by dc.embedding <=> query_embedding
  limit match_count;
$$;