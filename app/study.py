"""Source-derived study sets, server-side grading and study statistics."""
import json
import random
import re
from collections import Counter
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from .db import now, uid
from .rag import overview, sentences, STOP

RNG = random.SystemRandom()
FILLERS = set("also often generally always usually called defined important every other through first second third makes many most made different possible known called allows certain some each become requires during without after before helps while typically because within must includes including however between their rather should".split())
WORDS = re.compile(r"[^\W\d_][\w\u0900-\u0dff-]{2,}")


def practice(rows, count, difficulty):
    candidates = []
    vocabulary = Counter()
    for row in rows:
        for sentence in sentences(row):
            if not 22 <= len(sentence) <= 550:
                continue
            words = [w.casefold() for w in WORDS.findall(sentence)
                     if w.casefold() not in STOP | FILLERS]
            vocabulary.update(words)
            if words:
                candidates.append((sentence, words, row["page"]))
    RNG.shuffle(candidates)
    used, cards = set(), []
    for sentence, words, page in candidates:
        eligible = [w for w in words if w not in used and words.count(w) == 1]
        if not eligible:
            continue
        definition = re.match(r"^(?:An? |The )?([\w-]+) (?:is|are|refers|means|describes)\b", sentence, re.I)
        target = max(eligible, key=lambda w: (bool(definition and definition[1].casefold() == w),
                     vocabulary[w] if difficulty == "Easy" else -vocabulary[w] if difficulty == "Hard" else 0,
                     len(w)))
        distractors = [w for w in vocabulary if w not in words and w != target]
        if len(distractors) < 3:
            distractors = [w for w in vocabulary if w != target]
        if len(distractors) < 3:
            continue
        RNG.shuffle(distractors)
        if difficulty == "Hard":
            distractors.sort(key=lambda w: (w[-2:] != target[-2:], abs(len(w)-len(target))))
        choices = distractors[:3] + [target]
        RNG.shuffle(choices)
        prompt = re.sub(r"(?<!\w)" + re.escape(target) + r"(?!\w)", "____", sentence, flags=re.I)
        if prompt == sentence:
            continue
        cards.append(dict(prompt=prompt, options=choices, correct=choices.index(target), answer=target,
                          explanation=sentence, page=page))
        used.add(target)
        if len(cards) >= count:
            break
    return cards


def create(db, rows, kind, count=5, difficulty="Standard", when=None):
    if kind in ("notes", "summary"):
        items = [{"text": s["quote"], "page": s["page"]} for s in overview(rows, 12 if kind == "notes" else 4)]
    else:
        items = practice(rows, count, difficulty)
    if not items:
        raise HTTPException(422, "This file needs more complete sentences and distinct terms for that activity.")
    first = rows[0]
    mid = uid()
    data = dict(items=items, difficulty=difficulty)
    db.run("INSERT INTO materials VALUES (?,?,?,?,?,?)", mid, first["doc"], kind,
           first["name"].rsplit(".", 1)[0], json.dumps(data, ensure_ascii=False), when or now())
    return mid


MATERIALS = """SELECT m.id,m.doc,m.kind,m.title,m.created,d.name,d.subject_id,s.title AS subject
               FROM materials m JOIN documents d ON m.doc=d.id JOIN subjects s ON d.subject_id=s.id
               WHERE d.owner=?"""


def fetch(db, owner, mid, reveal=False):
    m = db.one(MATERIALS + " AND m.id=?", owner, mid)
    if not m:
        raise HTTPException(404, "Study set not found.")
    m.update(json.loads(db.one("SELECT payload FROM materials WHERE id=?", mid)["payload"]))
    if m["kind"] == "quiz" and not reveal:
        m["items"] = [dict(prompt=i["prompt"], options=i["options"]) for i in m["items"]]
    if m["kind"] == "flashcards":
        m["known"] = {r["pos"]: r["known"] for r in db.all("SELECT * FROM reviews WHERE material=?", mid)}
    return m


def grade(db, owner, mid, choices, when=None):
    m = fetch(db, owner, mid, True)
    if m["kind"] != "quiz" or len(choices) != len(m["items"]) or any(i not in range(4) for i in choices):
        raise HTTPException(422, "Choose one option for each question.")
    score = sum(q["correct"] == c for c, q in zip(choices, m["items"]))
    db.run("INSERT INTO results VALUES (?,?,?,?,?,?)", uid(), mid, score, len(choices), json.dumps(choices), when or now())
    db.event(owner, "quiz", when)
    return dict(score=score, total=len(choices), items=m["items"], choices=choices)


def stats(db, owner, offset=0):
    tz = timezone(timedelta(minutes=offset))
    today = datetime.now(tz).date()
    events = db.all("SELECT action,created FROM activity WHERE owner=? ORDER BY created DESC", owner)
    days = Counter(datetime.fromisoformat(e["created"]).astimezone(tz).date() for e in events)
    streak = 0
    day = today if today in days else today - timedelta(days=1)
    while day in days:
        streak += 1
        day -= timedelta(days=1)
    results = db.all("""SELECT r.score,r.total,r.created,m.id AS material,m.doc,d.name,s.title AS subject
        FROM results r JOIN materials m ON r.material=m.id JOIN documents d ON d.id=m.doc
        JOIN subjects s ON s.id=d.subject_id WHERE d.owner=? ORDER BY r.created DESC""", owner)
    subjects = {}
    for r in results:
        entry = subjects.setdefault(r["subject"], dict(subject=r["subject"], doc=r["doc"], score=0, total=0))
        entry["score"] += r["score"]
        entry["total"] += r["total"]
    ranked = sorted(subjects.values(), key=lambda x: x["score"]/x["total"])
    cards = db.one("""SELECT COUNT(*) AS total,COALESCE(SUM(known),0) AS known FROM reviews r
           JOIN materials m ON r.material=m.id JOIN documents d ON m.doc=d.id WHERE d.owner=?""", owner)
    return dict(days=[dict(date=str(today-timedelta(days=i)), count=days[today-timedelta(days=i)]) for i in range(13,-1,-1)],
                totals=dict(Counter(e["action"] for e in events)), subjects=ranked, streak=streak,
                results=results[:20], cards=cards, attempts=len(results),
                average=round(100*sum(r["score"] for r in results)/sum(r["total"] for r in results)) if results else None)
