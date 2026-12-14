# 01. Enterprise RAG Knowledge Assistant — Atlas

Ask a question, inspect the supporting passage, and save or copy the answer. Try “What are the equipment calibration steps?” and open the citation to page 2 of the fictional calibration SOP.

## Browser demo

Run `python -m http.server 8080 --directory dist` and visit http://localhost:8080/. The static deployment uses keyword ranking and verbatim passages. Six sample records live in dist/data.json. Use the paperclip for searchable PDFs, UTF-8 text and Markdown. Local uploads, chats and saved answers disappear on reload. The demo sends no uploaded files to a server.

## Azure-backed application

Use Python 3.12 and a dedicated test index. From the repository root on Windows PowerShell run

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

On macOS or Linux activate with `source .venv/bin/activate` and copy with `cp .env.example .env`. Supply the Azure OpenAI resource endpoint, key, API version and deployment names for a function-calling chat model and text-embedding-3-small (1536 dimensions). Set SEARCH_ENDPOINT, SEARCH_KEY (index administration for setup), and INDEX. Use a Redis URL or run Redis locally with `docker run --rm -p 127.0.0.1:6379:6379 redis:7-alpine`. Cache outages fall back to generation. Azure operations incur charges.

```sh
python main.py
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

The first command creates or updates the schema and indexes sample passages. For an empty index use `python -c "from main import initialize; initialize()"` instead. Open http://127.0.0.1:8000/app/ for Azure mode and /docs for the interactive API. Deploy this same FastAPI application behind an authenticated HTTPS gateway for remote use. The static site operates independently.

| Route | Behavior |
| --- | --- |
| GET /documents | List up to 1,000 indexed names |
| POST /documents | Multipart field file, PDF, DOCX, TXT or MD |
| POST /ask | JSON question and optional scope containing an exact filename |

Example request body

```json
{"question":"What should I attach after calibration?","scope":"Equipment Calibration SOP.pdf"}
```

FastAPI extracts text per PDF page. Other formats count as one logical page. LangChain splits pages into 1,150-character chunks with 160-character overlap. Azure AI Search combines keyword and vector search and returns five passages. Redis caches generation for ten minutes keyed by query, deployment, index and retrieved evidence. Azure OpenAI selects supporting passage IDs. The server rejects missing or out-of-range references and attaches the original excerpts. Inspect citations before relying on answers. Valid IDs alone cannot establish factual accuracy.

## SharePoint Online

Use a dedicated Entra application with Microsoft Graph Sites.Selected application permission and an explicit read grant on the approved site. Configure TENANT_ID, CLIENT_ID, CLIENT_SECRET, DRIVE_ID and FOLDER_ID in the server environment. Run `python sharepoint.py` after schema setup. It imports supported files directly inside one folder, follows pagination and retains SharePoint links. Re-run to refresh. Nested folders, deletions, renames and access changes require separate reconciliation. Rebuild a clean index when removing documents. Names are shared identifiers and reimporting the same name replaces its chunks. Allow time for indexing.

## Verification

```sh
node test.mjs
python -m unittest
python -m pip install -r requirements-eval.txt
python evaluate_rag.py
```

The first two commands exercise local ranking, scope, refusal, upload, cache writes and mocked retrieval. The last command requires a seeded Azure environment. RAGAS measures faithfulness, answer relevancy and context recall over the **cited passages** for three sample questions. Expand the reference set with reviewed domain cases before comparing deployments.

## Deployment boundaries

This prototype assumes one trusted group with identical read and upload rights. It does not enforce Entra sign-in or per-document SharePoint permissions. Use synthetic data until authentication, upload authorization, document ACL filtering, retention, monitoring and deletion handling are in place. Protect Redis, use a secret manager, separate ingestion privileges from query access, and never commit .env. Source text is sent to Azure and cached responses include excerpts. Reject untrusted uploads upstream. Files are limited to 12 MB and server ingestion to 900 chunks per file. Scans need OCR first.

## Publish the extracted project on GitHub

Run from the extracted directory with Git and GitHub CLI installed.

```sh
gh auth login
git init -b main
git add .
git commit -m "Build Atlas enterprise knowledge assistant"
gh repo create enterprise-rag-knowledge-assistant --private --source=. --remote=origin --push
```

Bundled PDF.js, Lucide icons and Manrope font include their license files under dist.
