# Architecture and data flow

## Runtime components

```mermaid
flowchart TD
    UI["React study workspace"] --> API["FastAPI and session verification"]
    API --> Ingest["Upload and extract"]
    API --> Search["Scope documents to student"]
    API --> Study["Notes, quizzes and review"]
    Ingest --> Page["PyPDF, DOCX and OCR"]
    Page --> Store[("PostgreSQL or SQLite")]
    Store --> Search
    Store --> Study
    Page --> Embed["EmbeddingGemma"]
    Embed --> Vec[("ChromaDB")]
    Search --> BM["BM25"]
    Search --> V["Cosine search"]
    Vec --> V
    V --> Rank["Rank passages"]
    BM --> Rank
    Rank --> Extract["Rank source sentences"]
    Rank --> Model["Qwen via Ollama"]
    Model --> Verify["Verify quoted spans"]
    Verify --> Reply["Answer and citation links"]
    Extract --> Reply
    Reply --> UI
```

The diagram includes the optional model path. In quick start, retrieval proceeds through BM25 and extraction. In AI mode the application builds a vector index and sends retrieved text to the selected Ollama server. Original files remain in the relational database.

## Relational design

| Table | Main fields and relationships |
| --- | --- |
| users | ID, display name, unique email, salted password hash, language and demo flag |
| sessions | JWT identifier, user and expiration time |
| subjects | Owner and title, unique within an account |
| documents | Owner, subject, filename, kind, original bytes, page count and index state |
| chunks | Document, page, sequence and extracted passage |
| conversations | Owner, title, document scope and update time |
| messages | Conversation, role, content, engine and timestamp |
| citations | Message, position, document, physical page or section, evidence quote |
| materials | Document, kind, title and JSON payload for notes, summaries, questions or cards |
| results | Quiz set, selected indices, raw score and total |
| reviews | Card set, item index, current recall status and timestamp |
| activity | Owner, action type and event time |

IDs are randomly generated. JSON in materials keeps each generated set together. Quiz answer keys are excluded from student responses until submission. The server records every completed attempt. A flashcard review replaces the previous status for that card. The source schema and foreign keys are in app/db.py.

## How retrieval works

1. Extract each PDF page, then split it into chunks of roughly 1,100 characters with sentence boundaries where possible. A chunk never crosses a PDF page. Use numbered logical sections for text and DOCX. Preserve the original bytes for downloads and render PDF pages on demand.
2. Restrict search to the signed-in owner and the selected sources. An empty document list means the student's entire current library. A saved chat keeps its original selection. For short follow-up questions with pronouns, include the previous question in the query.
3. Compute BM25 with k1 of 1.5 and b of 0.75. Remove common question words and apply light English plural normalization. In AI mode embed passages with EmbeddingGemma. Store chunk IDs, user IDs, document IDs, page numbers, texts and vectors in a persistent Chroma collection.
4. Query Chroma with both owner and document filters. Reject returned IDs absent from the allowed relational rows. Combine normalized BM25 scores at weight 0.55 with cosine similarity at 0.45. In the absence of vectors use BM25 alone.
5. Pass up to five candidate chunks to Qwen for targeted questions. For general summaries sample across the reading. Request structured claims with an extract ID and supporting quote. Check source bounds and exact quotation after whitespace normalization. Use the stored page number instead of a model-generated page number. A verified quote proves the text was present. A reviewer still needs to check whether the claim follows from it.
6. If generation or quote validation fails, use the local extractive engine. Rank sentence candidates using matched terms, consecutive terms, definition cues and passage rank. Prefer distinct definitions for comparisons. If the engine cannot find enough evidence, show a refusal with no citations.
7. Commit the conversation, messages and ordered citation records. Clicking a reference uses a separate authenticated page request.

## Learning and analytics

The summary generator measures term salience and picks representative sentences from evenly spaced parts of a reading. Notes allow up to 12 points and summaries up to four. Students can edit and export their notes. Edits are explicitly marked.

Practice sets hide a single content word in a sentence and select distractors from the same document. Easy questions favor frequent terms. Hard questions prioritize less frequent terms and similar word endings. Flashcards use the same source-derived prompts. The original sentence is the explanation.

The dashboard counts questions, notes or summaries generated, completed quiz attempts and card reviews. It groups timestamps using the browser's current time offset. Overall and per-subject accuracy use total correct answers divided by total questions attempted. The weakest subject is the lowest aggregate score. Its most recently attempted document is proposed for another quiz. Until an attempt exists, the dashboard offers practice with the newest upload.

## API outline

All paths below start with /api. Authentication uses an HTTP-only SameSite cookie. The API uses 1-based document pages and 0-based option and card indices.

| Operation | Routes |
| --- | --- |
| Accounts | POST register, login, logout, demo. GET or PATCH me |
| Library | POST upload with multipart file and subject. GET documents. PATCH or DELETE documents/{id} |
| Viewer | GET documents/{id}/file or documents/{id}/pages/{page}. Add ?image=true for rendered PDF pages |
| Embeddings | POST documents/{id}/index |
| Chat | POST chat with question, documents, optional thread, style and language. GET history. GET or DELETE history/{id} |
| Study | POST summary, quiz or flashcards with document_id. Use detailed=true for notes |
| Saved sets | GET materials. GET, PATCH or DELETE materials/{id} |
| Results | POST quiz/{id}/submit with choices. POST flashcards/{id}/review with pos and known |
| Analytics | GET analytics with a UTC offset in minutes |

Use the running API's OpenAPI schema for the exact request and response fields.
