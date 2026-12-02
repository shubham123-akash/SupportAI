# SupportAI - AI-Powered Customer Support Copilot

A RAG-based support dashboard. Agents upload policy PDFs, customers' questions become tickets,
and the app drafts a cited reply that a human edits and approves.

**Stack:** React (Vite) · Node/Express · MongoDB · ChromaDB · Gemini API · JWT

## Run it

```bash
# 1. Databases (MongoDB + ChromaDB)
docker compose up -d

# 2. Backend
cd server
cp .env.example .env        # add GEMINI_API_KEY and a JWT_SECRET
npm install
npm run dev

# 3. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

## First demo (the milestone)

1. Register an account.
2. Knowledge base -> upload a PDF (e.g. a refund policy).
3. Use "Test a question": *Can I get a refund after 5 days?*
4. Tickets -> New ticket -> open it -> Draft reply with AI -> edit -> Approve.

## How it works

**Ingestion:** PDF -> text per page -> overlapping chunks (page number kept) -> Gemini embeddings -> ChromaDB
(metadata: documentId, fileName, page, tenantId).

**Answering:** question -> query embedding -> top-K search filtered by `tenantId` -> drop chunks above
`MAX_DISTANCE` -> Gemini answers using only that context, with [n] citations -> if nothing relevant,
returns "not found" without calling the LLM.

**Why MongoDB and ChromaDB:** MongoDB holds app data (users, tickets, document records);
ChromaDB holds vectors and does similarity search.

**Tenant isolation:** `tenantId` is read from the verified JWT, never the request body, and is used in
every Mongo query and Chroma `where` filter.

## Evaluate retrieval quality

Put ~30 questions in `server/eval/questions.json` (`expectedFile: null` = should be unanswerable), then:

```bash
cd server
EVAL_TENANT_ID=<tenantId from the users collection> npm run eval
```

It prints Recall@K, answer correctness, citation accuracy and correct-refusal rate.
Use it to tune `CHUNK_SIZE`, `CHUNK_OVERLAP`, `TOP_K` and `MAX_DISTANCE`. Put the numbers on your resume.

## Notes

- Model names are in `.env`. Check Google's docs if one is retired and change the value.
- Scanned (image-only) PDFs have no text layer and need OCR first.
- Replies are not emailed automatically. The agent copies the approved reply (a good "future work" item).

## API

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Auth |
| POST | /api/documents/upload | Upload and index a PDF |
| GET / DELETE | /api/documents, /api/documents/:id | List / delete |
| POST | /api/knowledge/ask | Ask the knowledge base |
| POST / GET | /api/tickets | Create / list |
| GET | /api/tickets/:id, /api/tickets/stats | Detail / counts |
| POST | /api/tickets/:id/draft | Generate AI draft |
| PATCH | /api/tickets/:id/approve, /close | Approve edited reply / close |
