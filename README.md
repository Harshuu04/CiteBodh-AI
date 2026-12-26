# CiteBodh AI

A study workspace for asking questions about course readings, checking the cited pages and practising with quizzes and flashcards. The app serves a React client and a FastAPI backend from the same address. Four original computer science PDFs are included.

## Quick start on Windows

1. Install **Python 3.12** from [python.org](https://www.python.org/downloads/windows/) if needed. Include the Python launcher and select **Add Python to PATH**.
2. Extract the entire ZIP to a writable folder, such as your Downloads folder. Open the extracted **CiteBodh-AI** folder.
3. Double-click **Start-Windows.bat**. The first run creates a project-only Python environment and installs the packages from PyPI. Keep the terminal open.
4. Visit [http://127.0.0.1:8000](http://127.0.0.1:8000) if your browser does not open. Press Ctrl+C in the terminal to stop the server.
5. Try the sample workspace. Choose **Create account** before adding private readings. The demo and registered accounts are separate.

If scripts are disabled on your computer, open Command Prompt in the extracted folder and use the manual commands below.

```bat
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe launch.py
```

## Quick start on macOS or Linux

Use Python 3.11 or 3.12 with pip and venv. Run the following in the extracted folder.

```sh
sh start.sh
```

If port 8000 is busy, run `sh start.sh --port 8001` or `Start-Windows.bat --port 8001`. The optional `--no-browser` flag suppresses automatic browser launch.

## Choose a study engine

| Capability | Quick start | Full Docker configuration |
| --- | --- | --- |
| User accounts, saved work, document viewer | SQLite | PostgreSQL |
| Retrieval | BM25 keyword scoring | BM25 plus EmbeddingGemma vectors in ChromaDB |
| Chat | Ranked excerpts with citations | Qwen 2.5 through LangChain and Ollama, with quoted evidence |
| Languages | Source-language excerpts, including Hindi text | Adds generated answers in the preferred language |
| Summaries, notes, quizzes, flashcards | Extractive NLP and cloze questions | Same source-based tools |
| Scanned pages | Tesseract if installed | English and Hindi Tesseract included |
| API key | None | None |

The quick start runs **without a language model**. Once the Python packages are installed, no model download or JavaScript package installation is needed. Both modes store data locally by default. They use independent databases and accounts. Choose your preferred mode before building up a large library.

## Run the full AI stack

Install Docker Desktop or Docker Engine with the Compose plugin. Start Docker, then run from the project root.

```sh
docker compose up --build
```

On the first run, Docker downloads the images and the model setup service pulls **qwen2.5:3b** and **embeddinggemma**. This can take several minutes and several gigabytes. Budget about 16 GB of RAM and 20 GB of free storage. CPU inference works but can be slow. Review the model licenses for your intended use. The app starts after the database is healthy and both model pulls have succeeded.

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Give the library time to show **Indexed**. Use **Settings** to set a preferred answer language. In chat you can override this for a single question. The response label displays the engine actually used. A label containing **Source excerpts** means that generation did not run successfully. A **BM25** label indicates keyword retrieval. See [the operations guide](docs/OPERATIONS.md) for troubleshooting.

```sh
docker compose ps -a
docker compose logs app models ollama
docker compose exec app python -m tests.live_ai
docker compose down
```

Run the first three commands in a second terminal while the app is up. The live test creates an isolated demo, uploads a PDF and checks for a real hybrid model answer with a verified page citation. The final command stops the stack and keeps named volumes.

## Five-minute project demonstration

1. On the dashboard ask **What is overfitting?** Click the page 2 citation in *Machine Learning Fundamentals*. Choose **Read text** to see the extracted page.
2. Start a new chat and choose the machine learning PDF as its only source. Ask **How does precision differ from recall?** Both definitions are on page 4.
3. Ask **What is the capital of Peru?** The included material does not cover that question. The local engine should decline it.
4. In **My library**, open a document's three-dot menu. Create notes, edit a point and export Markdown. Then create a short summary.
5. Take a five-question quiz. The server grades it and returns the answers, explanations and source links. Open **Analytics** to see the score and subject recommendation.
6. Create a flashcard deck, flip a card, mark it **Got it** or **Review again**, and reopen the saved deck.
7. Create a private account, upload your own PDF or notes, assign a subject, and ask a question. Sign out and sign in again to check persistence.

The first demo uses fictional scores and activity. New accounts begin empty. The demo has no recoverable login. Expired demo workspaces are reclaimed on startup after seven days. Closing the browser does not guarantee immediate deletion. The profile menu offers sign-in, account creation and sign-out.

## Files and limits

- Upload PDF, DOCX, UTF-8 TXT or Markdown. Select multiple files together. Limits per file are 25 MB, 500 pages or sections, and 2.5 million extracted characters. Expanded DOCX archives are limited to 60 MB.
- PDF citations use the physical page index starting at 1. Printed textbook numbers may differ. Word and text documents use numbered text sections of up to 3,200 characters. DOCX tables are appended after paragraphs.
- Sparse scans require Tesseract and the appropriate language data. Unsupported pages can be blank. Check the viewer before using an answer in academic work.
- The local engine quotes source sentences. It may miss synonyms, relationships, tables, handwriting or questions requiring inference. Full AI mode checks that each supplied quote occurs in a retrieved passage. This check cannot establish that the generated interpretation is correct.
- Quiz difficulty changes which terms are hidden and how distractors are selected. Short files may yield fewer items. The student should choose the term actually used by the author. Notes and cards preserve the language of the document.
- Deleting a file removes its sets, results and conversations that refer to the file. Historical counts of study actions remain. The demo and local configurations are designed for personal study and project evaluation. Review the operations guide before considering network deployment.

## Testing and evaluation

Use the Python interpreter from the installed environment. Replace `python` below with `.venv\Scripts\python.exe` on Windows or `.venv/bin/python` on Linux or macOS if the environment is inactive.

```sh
python -m unittest discover -s tests -v
python -m research.benchmark --answers
```

The first command uses a temporary database. The second runs the 18-question keyword benchmark and prepares a human answer-review file. [Evaluation instructions](research/README.md) cover vector and hybrid comparisons, answer accuracy, faithfulness and hallucination rate.

The API schema is available at [openapi.json](http://127.0.0.1:8000/openapi.json) and interactive documentation at [docs](http://127.0.0.1:8000/docs). Swagger's interface may require internet access. Import [the Postman collection](docs/CiteBodh.postman_collection.json) and run **Demo workflow** with cookies enabled.

## Project map

| Location | Purpose |
| --- | --- |
| app/main.py | REST API, account and document workflows, web hosting |
| app/auth.py, app/db.py | Passwords, revocable JWT sessions and relational schema |
| app/documents.py | PDF extraction, OCR, sectioning and page rendering |
| app/rag.py | BM25, semantic search, hybrid ranker, Qwen and evidence checks |
| app/study.py | Notes, quizzes, flashcards, grading and analytics |
| frontend/src, frontend/public | Editable React interface, CSS and bundled assets |
| frontend/dist | Ready-to-run browser build |
| examples | Four sample PDFs |
| research, tests | Benchmark, review scoring and integration tests |
| docs | Architecture, operations and API collection |

Read [architecture](docs/ARCHITECTURE.md), [setup and operations](docs/OPERATIONS.md), and [verification](docs/VERIFICATION.md) for development details.
