# RAG Application — Chat with Your Documents

A Retrieval-Augmented Generation (RAG) application that allows users to upload PDF documents, ask questions about their contents, and receive AI-generated answers grounded in retrieved document passages.

Instead of relying entirely on an LLM's pre-trained knowledge, the application retrieves relevant information from uploaded documents and uses that context to generate more relevant, source-supported responses.

The project demonstrates a practical implementation of document ingestion, text chunking, vector embeddings, semantic retrieval, and LLM-based response generation.

## Features

- **User Authentication:** Registration and login with password hashing and JWT-based authentication.
- **PDF Upload:** Upload PDF documents through the application.
- **Text Extraction:** Extract text and page information from PDF files.
- **Text Chunking:** Divide extracted content into smaller passages for retrieval.
- **Embedding Generation:** Convert document chunks into vector embeddings using Google's Gemini embedding model.
- **Vector Storage:** Store embeddings in PostgreSQL using pgvector.
- **Semantic Search:** Retrieve relevant document passages using vector similarity.
- **AI-Powered Chat:** Ask questions about uploaded documents and receive context-aware responses.
- **Source References:** Associate retrieved passages with their original documents and page numbers.
- **Streaming Responses:** Stream generated answers incrementally using Server-Sent Events (SSE).
- **Conversation History:** Store conversations and messages for later access.
- **User-specific Retrieval:** Scope document retrieval to the authenticated user.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| Vector Database Extension | pgvector |
| ORM | Prisma |
| AI / LLM | Google Gemini API |
| Embeddings | Gemini Embedding API |
| Authentication | JWT, bcrypt |
| PDF Processing | pdfjs-dist |
| Streaming | Server-Sent Events |
| Development | Docker, npm workspaces |

## System Architecture

The application follows a client-server architecture with a document ingestion pipeline and a retrieval-generation pipeline.

```text
                   USER
                     |
                     v
              Next.js Frontend
                     |
                     v
                 REST API
                     |
                     v
              Express Backend
                     |
          +----------+----------+
          |                     |
          v                     v
    Authentication         Chat Service
                                |
                                v
                         Query Embedding
                                |
                                v
                       PostgreSQL + pgvector
                                |
                                v
                        Similarity Search
                                |
                                v
                        Relevant Chunks
                                |
                                v
                           Gemini LLM
                                |
                                v
                       Generated Answer
                                |
                                v
                          SSE Stream
                                |
                                v
                         Frontend UI
```

## How It Works

The application has two primary workflows: document ingestion and question answering.

### 1. Document Ingestion Pipeline

When a user uploads a PDF document:

1. The backend validates the uploaded file.
2. PDF.js extracts the document's text and page information.
3. The extracted content is divided into smaller text chunks.
4. Each chunk is converted into a vector embedding using Google's Gemini embedding model.
5. Document metadata, versions, and chunks are stored in PostgreSQL.
6. The generated embeddings are stored using pgvector for similarity search.

**Ingestion workflow:**

```text
PDF Upload
    |
    v
File Validation
    |
    v
PDF Text Extraction
    |
    v
Text Chunking
    |
    v
Embedding Generation
    |
    v
Vector Storage
    |
    v
Document Ready
```

### 2. Question Answering Pipeline

When a user asks a question:

1. The backend receives the question and conversation information.
2. The question is converted into an embedding using the same embedding model.
3. pgvector performs similarity search against the user's available document chunks.
4. The most relevant passages are retrieved.
5. The retrieved context is supplied to Gemini along with instructions to answer using the provided information.
6. Gemini generates a response.
7. The response is streamed incrementally to the frontend using Server-Sent Events.
8. The conversation and completed assistant response are persisted.

**Retrieval and generation workflow:**

```text
User Question
      |
      v
Query Embedding
      |
      v
Vector Similarity Search
      |
      v
Relevant Document Chunks
      |
      v
Context Construction
      |
      v
Gemini Generation
      |
      v
Streaming Response
      |
      v
Answer + Source References
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js (compatible with the installed Next.js version)
- npm
- Docker Desktop
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git

cd YOUR_REPOSITORY
```

Replace `YOUR_USERNAME` and `YOUR_REPOSITORY` with your GitHub details.

### 2. Install Dependencies

The project uses npm workspaces.

```bash
npm install
```

### 3. Start PostgreSQL

Start the PostgreSQL database using Docker Compose:

```bash
docker compose up -d
```

The local database configuration uses port `5433` to avoid conflicts with a locally installed PostgreSQL instance.

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=8000

DATABASE_URL="postgresql://virallens:virallens_dev_password@127.0.0.1:5433/virallens?schema=public"

GEMINI_API_KEY=your_gemini_api_key

GEMINI_CHAT_MODEL=your_supported_gemini_chat_model

JWT_SECRET=your_long_random_secret

STORAGE_DIR=./uploads
```

Create a `.env.local` file inside the `frontend` directory.

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

**Important:** These are local development examples. Use your own secure database credentials and secrets. Never commit actual environment files or API keys to GitHub.

### 5. Set Up the Database

Run the following commands:

```bash
cd backend

npx prisma generate

npx prisma migrate dev

cd ..
```

The Prisma schema is located at:

```text
backend/prisma/schema.prisma
```

The PostgreSQL database must support the pgvector extension.

### 6. Run the Application

From the project root:

```bash
npm run dev
```

The application should be available at:

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |

## Engineering Decisions and Trade-offs

### 1. PostgreSQL with pgvector

**Decision:** Use PostgreSQL with pgvector instead of introducing a separate vector database.

**Why:**
- Store relational application data and vector embeddings together.
- Manage document ownership and conversation relationships using relational constraints.
- Reduce infrastructure complexity.
- Perform vector similarity search directly within PostgreSQL.

**Trade-off:** A dedicated vector database may provide more specialized indexing and scaling capabilities for larger workloads.

### 2. Gemini for Embeddings and Generation

**Decision:** Use Google's Gemini API for embedding generation and answer generation.

**Why:**
- A single AI provider simplifies integration.
- Embedding and generation workflows share a common provider configuration.
- Fewer external integrations are required.

**Trade-off:** The application depends on one provider's availability, pricing, quotas, and model lifecycle.

### 3. Chunk-based Document Retrieval

**Decision:** Divide documents into smaller passages before generating embeddings.

**Why:**
- Embedding entire documents can reduce retrieval precision.
- Smaller passages allow more focused semantic search.
- Page information helps identify where retrieved information originated.

**Trade-off:** Chunk size and boundaries influence retrieval quality. Poor chunking can separate related information or remove important context.

### 4. Server-Sent Events for Streaming

**Decision:** Use Server-Sent Events instead of waiting for a complete response.

**Why:**
- Users see generated content incrementally.
- SSE is suitable for one-way server-to-client communication.
- It improves the perceived responsiveness of the chat experience.

**Trade-off:** Streaming requires additional handling for connection failures, partial responses, cancellation, and errors.

### 5. Context-grounded Generation

**Decision:** Instruct the LLM to answer using retrieved document context and treat document content as untrusted input.

**Why:**
- Helps reduce unsupported answers.
- Separates document evidence from general model knowledge.
- Provides a foundation for source-based responses.

**Trade-off:** Prompt instructions alone cannot guarantee factual accuracy or completely prevent prompt injection.

## What I Chose Not to Build

The initial implementation focuses on demonstrating the core RAG pipeline instead of building a complete enterprise document management platform.

The following capabilities were intentionally left outside the initial scope:

### OCR for Scanned Documents

The initial ingestion pipeline focuses on extracting text from PDFs. Scanned documents require an additional OCR processing pipeline.

### Multi-format Document Support

Word documents, spreadsheets, images, and other formats were not prioritized. PDF ingestion keeps the initial processing workflow focused.

### Hybrid Search

The current retrieval approach uses vector similarity. Combining semantic search with keyword-based retrieval could improve results for exact names, identifiers, and technical terminology.

### Advanced Reranking

Retrieved chunks are not passed through a dedicated reranking model. This could improve the relevance of context supplied to the LLM.

### Enterprise Collaboration

Team workspaces, shared documents, organization-level permissions, and collaborative conversations were not included in the initial scope.

### Advanced Document Version Management

A complete document replacement and re-indexing lifecycle requires additional handling for processing failures, storage cleanup, and version consistency.

### Production Observability

Distributed tracing, detailed performance metrics, AI evaluation dashboards, and centralized logging were not prioritized during initial development.

These decisions helped keep the implementation focused on the complete document-to-answer workflow.

## Biggest Risks and Limitations

### 1. Retrieval Quality

The quality of generated answers depends heavily on retrieving the correct passages.

Poor chunk boundaries, ambiguous queries, and irrelevant matches can lead to incomplete or inaccurate answers.

**Potential improvement:**
- Experiment with chunk sizes and overlap.
- Introduce similarity thresholds.
- Add hybrid search.
- Evaluate reranking strategies.

### 2. LLM Hallucinations

Even when relevant context is supplied, an LLM may generate unsupported information.

**Potential improvement:**
- Evaluate answers against retrieved evidence.
- Require source references for factual claims.
- Provide explicit insufficient-context responses.
- Measure answer faithfulness.

### 3. Prompt Injection Through Documents

Uploaded documents may contain instructions designed to manipulate the model.

Treating retrieved content as untrusted input and separating it from system instructions reduces risk, but prompt-based defenses are not a complete security boundary.

**Potential improvement:**
- Test with adversarial documents.
- Keep document content isolated from system instructions.
- Validate generated responses.
- Avoid allowing retrieved content to trigger privileged application actions.

### 4. Data Privacy and User Isolation

Documents and conversations may contain sensitive information. An authorization or retrieval-filtering bug could expose one user's data to another.

**Potential improvement:**
- Enforce ownership checks across every protected operation.
- Scope retrieval queries to the authenticated user.
- Secure uploaded files and storage.
- Test cross-user access boundaries.
- Apply data retention and deletion policies.

### 5. API Quotas and Provider Dependency

Gemini API rate limits, quotas, outages, and model changes can interrupt document ingestion or answer generation.

**Potential improvement:**
- Add rate limiting.
- Use exponential backoff for transient failures.
- Monitor API usage.
- Handle quota exhaustion separately.
- Introduce a provider abstraction if multiple providers become necessary.

### 6. Large Document Processing

Large PDFs can increase memory consumption, processing time, and embedding API usage.

**Potential improvement:**
- Introduce background processing.
- Use job queues.
- Batch embedding requests.
- Apply file-size and page-count limits.
- Make ingestion jobs retryable.

### 7. Lack of Automated RAG Evaluation

A successful API response does not necessarily indicate a good answer.

**Potential improvement:**

Create a test dataset containing representative questions, expected answers, and relevant source passages. Evaluate retrieval relevance, citation accuracy, and answer faithfulness.

## Future Improvements

- OCR support for scanned PDFs.
- Hybrid semantic and keyword search.
- Reranking retrieved passages.
- Improved citation accuracy with clickable page references.
- Background document ingestion jobs.
- Robust document replacement and re-indexing.
- Conversation-aware retrieval.
- Automated RAG evaluation.
- Production monitoring and rate limiting.
- Improved handling of large documents.

## Project Structure

```text
project/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── server.ts
│
├── frontend/
│   └── src/
│       ├── app/
│       ├── components/
│       └── lib/
│
├── docker-compose.yml
├── package.json
├── package-lock.json
└── .gitignore
```

## Security Considerations

- Keep API keys and database credentials on the backend.
- Never expose private environment variables in frontend code.
- Exclude environment files from version control.
- Authenticate protected API routes.
- Validate uploaded file types and sizes.
- Scope document retrieval to the authenticated user.
- Treat uploaded document content as untrusted input.
- Use HTTPS and secure secrets in production.
- Ensure document deletion also removes associated stored files and database records.

## Author

**Prabhat Gautam**

Built as a hands-on project to explore Retrieval-Augmented Generation, vector databases, semantic search, document processing, and the integration of LLMs into full-stack applications.

---

**Turning documents into searchable knowledge.**
