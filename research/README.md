# Retrieval and answer evaluation

The bundled evaluation uses the four original PDFs in examples. Each of the 18 queries in questions.json has one expected file and physical page. These examples are for development and demonstration. They do not establish performance on an independent corpus.

## Local baseline

Run the following from the project root using the installed environment.

```sh
python -m research.benchmark --answers
```

The included bm25-sample.json records one run with a cutoff of three. BM25 ranked the expected page first in 17 of 18 examples. This is page retrieval accuracy. A correct page does not guarantee a correct answer. Latency varies with hardware and corpus size.

## Compare the three methods

Start Docker Compose, then run in a second terminal.

```sh
docker compose exec app python -m research.benchmark --ai --answers --out /tmp/citebodh-eval
docker compose cp app:/tmp/citebodh-eval ./evaluation-results
```

With the native AI environment use `python -m research.benchmark --ai --answers`. The script creates a temporary SQLite corpus and fresh temporary Chroma collection, independent of application users. It uses real Ollama models in AI mode. Failed indexing stops the comparison. It never substitutes keyword scores for missing embeddings in this experiment.

The script writes metrics.json, retrieval.json and, with --answers, review.json. The last file includes two out-of-scope questions. Without --ai the answers are extracts. With --ai the answers use the application's hybrid pipeline and record the actual engine for each case. Separate fallback cases from model answers when analysing the results.

| Metric | Calculation |
| --- | --- |
| Top-1 accuracy | Share of questions whose first passage is on the expected page |
| Precision at k | Verified target hits divided by k. Missing slots count as misses |
| Recall and hit rate at k | Share of queries whose target page was found in the first k results |
| F1 | Mean per-query harmonic mean of precision and recall, zero for a miss |
| Retrieval time | Mean elapsed milliseconds for ranking, including the query embedding if used |
| Response time | End-to-end answer function duration, recorded separately for each review row |

With one relevant page per query, recall and hit rate coincide. Precision at 3 is capped at one third. Use --k 1 to compare top results directly. Do not compare latency values from different machines as if conditions were identical.

## Human review

Read the answer and the complete cited pages. Fill in three fields in each review row. Set claims to the number of factual claims, supported to the number justified by the selected reading, and answer_correct to true or false according to whether the response correctly addresses the question. For a refusal, both counts are zero. A refusal is correct only for an unsupported question.

```sh
python -m research.score_review research/output/review.json
```

For a Docker export substitute the corresponding path under evaluation-results. The script rejects incomplete judgments. It reports answer accuracy, claim-level faithfulness, and the proportion of substantive answers containing at least one unsupported claim. It excludes refusals from the hallucination denominator. Record the number of refusals separately to make low coverage visible.

For a dissertation, add independently annotated questions, hold out unseen texts and report repeated runs under fixed conditions. Expand the expected relevance sets before interpreting results as multi-page recall.
