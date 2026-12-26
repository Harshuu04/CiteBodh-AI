# Verification record

The packaged application was exercised on Linux with Python 3.12 and an embedded Chromium browser. The test database was separate from the distributed source.

- The local integration suite passed 14 tests. It includes registration, login, session expiry and revocation, malformed uploads, owner isolation, PDF evidence and page rendering, document-scoped chat, comparisons, follow-ups, refusal, DOCX and Hindi text, real scanned-page OCR, editable notes, flashcards, quiz grading, analytics and deletion.
- Two of the tests isolate hybrid ranking and model quote validation with simulated objects. They do not run an embedding or language model.
- Browser checks used the bundled React client and FastAPI. They covered the demo, a page 2 reference, chat history, a five-question quiz, analytics, a flashcard review, saving edited notes, registration, uploading a new text file, a cited answer and logout. Dashboard widths of 350, 390, 830, 1024, 1280 and 1440 pixels were checked for horizontal overflow.
- The included sample benchmark records the observed BM25 result. No real semantic, hybrid or answer-quality scores are claimed.
- Docker, PostgreSQL, ChromaDB, Ollama model inference, the independent npm rebuild and the Windows launcher were not executed in the development environment. The Compose file was parsed as YAML. The supplied live AI test checks indexing and generated claims after Docker setup.

To repeat the local checks, follow the commands in the root README. The scan test requires Tesseract and the DejaVu Sans fixture font. It skips when either is absent. The live AI check is intentionally separate from the quick-start suite.
