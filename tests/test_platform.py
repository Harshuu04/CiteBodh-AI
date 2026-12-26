"""Integration suite. Uses temporary data and never contacts a running server."""
import io
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
from types import SimpleNamespace

temp = tempfile.TemporaryDirectory()
os.environ.update(CITEBODH_DATA=temp.name, CITEBODH_AI="0", ALLOW_DEMO="1", DATABASE_URL="", COOKIE_SECURE="0",JWT_SECRET="")
from fastapi.testclient import TestClient
from docx import Document
from app.main import app
from app import rag, documents, auth
from app.db import ROOT, connect, initialize, uid

PDF = ROOT / "examples" / "Machine Learning Fundamentals.pdf"


def signup(client, email=None):
    details = dict(email=email or uid()+"@example.org", name="Test Student", password="not-a-real-password")
    response = client.post("/api/register", json=details)
    assert response.status_code == 200, response.text
    return details


def upload(c, raw=None, name=PDF.name):
    result = c.post("/api/upload", files={"file": (name, raw if raw is not None else PDF.read_bytes())},
                    data={"subject": "AI"})
    assert result.status_code == 200, result.text
    return result.json()["id"]


class Workflows(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        initialize()

    def setUp(self):
        self.c = TestClient(app)
        self.account = signup(self.c)
        self.addCleanup(self.c.close)

    def test_registration_login_expiry_and_revocation(self):
        c = self.c
        self.assertEqual(c.post("/api/register", json=self.account).status_code, 409)
        cookie = c.cookies.get(auth.COOKIE)
        self.assertEqual(c.post("/api/logout").status_code, 200)
        c.cookies.set(auth.COOKIE, cookie)
        self.assertEqual(c.get("/api/me").status_code, 401)
        c.cookies.clear()
        self.assertEqual(c.post("/api/login", json={**self.account, "password":"invalid-pass"}).status_code,401)
        self.assertEqual(c.post("/api/login", json=self.account).status_code,200)
        self.assertEqual(c.patch("/api/me", json={"name":"New name","language":"Hindi"}).json()["language"], "Hindi")
        with connect() as db:
            db.run("UPDATE sessions SET expires=0")
        self.assertEqual(c.get("/api/documents").status_code,401)

    def test_pdf_citations_history_and_rendering(self):
        c = self.c
        doc = upload(c)
        answer = c.post("/api/chat",json={"question":"What is gradient descent?","documents":[doc]}).json()
        self.assertIn("minimizes",answer["answer"])
        ref = answer["citations"][0]
        self.assertEqual(ref["page"],3)
        self.assertEqual(ref["doc"],doc)
        page = f"/api/documents/{doc}/pages/3"
        self.assertTrue(c.get(page+"?image=true").content.startswith(b"\x89PNG"))
        self.assertIn("Gradient descent",c.get(page).json()["text"])
        self.assertEqual(c.get(page[:-1]+"9").status_code,404)
        url = "/api/history/"+answer["thread"]
        self.assertEqual(c.get(url).json()["messages"][1]["citations"],answer["citations"])
        self.assertEqual(c.delete(url).status_code,200)
        self.assertEqual(c.get("/api/history").json(),[])

    def test_comparison_and_followup(self):
        c=self.c
        upload(c)
        a=c.post("/api/chat",json={"question":"How does precision differ from recall?"}).json()
        self.assertIn("Precision is",a["answer"])
        self.assertIn("Recall is",a["answer"])
        second=c.post("/api/chat",json={"question":"Tell me more","thread":a["thread"]}).json()
        self.assertTrue(second["citations"])
        self.assertEqual(second["thread"],a["thread"])

    def test_refusal_scope_and_multidocument(self):
        c=self.c
        doc=upload(c)
        second=upload(c,b"Coral reefs provide habitat for marine organisms. Ocean waves transport heat.", "Ocean.txt")
        q={"question":"What are coral reefs?"}
        self.assertFalse(c.post("/api/chat",json={**q,"documents":[doc]}).json()["citations"])
        self.assertEqual(c.post("/api/chat",json=q).json()["citations"][0]["doc"],second)
        self.assertFalse(c.post("/api/chat",json={"question":"What is the capital of Peru?"}).json()["citations"])

    def test_private_data_isolation(self):
        a=self.c
        doc=upload(a)
        chat=a.post("/api/chat",json={"question":"Explain overfitting"}).json()["thread"]
        mat=a.post("/api/quiz",json={"document_id":doc}).json()["id"]
        with TestClient(app) as b:
            signup(b)
            for path in [f"documents/{doc}/file",f"documents/{doc}/pages/1",f"history/{chat}",f"materials/{mat}"]:
                self.assertEqual(b.get("/api/"+path).status_code,404)
            for path in [f"documents/{doc}",f"history/{chat}",f"materials/{mat}"]:
                self.assertEqual(b.delete("/api/"+path).status_code,404)
            self.assertEqual(b.post("/api/chat",json={"documents":[doc],"question":"hello"}).status_code,404)
            self.assertEqual(b.post("/api/summary",json={"document_id":doc}).status_code,404)
            self.assertEqual(b.post("/api/quiz/"+mat+"/submit",json={"choices":[0]}).status_code,404)
            self.assertEqual(b.get("/api/documents").json(),[])
        self.assertEqual(len(a.get("/api/documents").json()),1)

    def test_bad_files_and_origin(self):
        c=self.c
        for name,raw,status in [("a.pdf",b"not a pdf",422),("a.exe",b"data",415),("e.md",b"",413),
                                ("a.docx",b"broken",422),("a.txt",b"\0binary",422)]:
            self.assertEqual(c.post("/api/upload",files={"file":(name,raw)}).status_code,status)
        self.assertEqual(c.post("/api/logout",headers={"Origin":"https://foreign.invalid"}).status_code,403)

    def test_quiz_grading_analytics_and_cascade(self):
        c=self.c
        doc=upload(c)
        data=c.post("/api/quiz",json={"document_id":doc,"difficulty":"Hard","count":5}).json()
        self.assertEqual(len(data["items"]),5)
        for item in data["items"]:
            self.assertNotIn("correct",item)
            self.assertIn("____",item["prompt"])
            self.assertEqual(len(set(item["options"])),4)
        url="/api/quiz/"+data["id"]+"/submit"
        self.assertEqual(c.post(url,json={"choices":[0]}).status_code,422)
        first=c.post(url,json={"choices":[0]*5}).json()
        second=c.post(url,json={"choices":[i["correct"] for i in first["items"]]}).json()
        self.assertEqual(second["score"],5)
        a=c.get("/api/analytics").json()
        self.assertEqual(a["attempts"],2)
        self.assertEqual(a["subjects"][0]["score"],first["score"]+5)
        c.post("/api/chat",json={"question":"What is overfitting?"})
        c.delete("/api/documents/"+doc)
        for key in ("materials","history","documents"):
            self.assertEqual(c.get("/api/"+key).json(),[])
        self.assertEqual(c.get("/api/analytics").json()["attempts"],0)

    def test_notes_and_flashcard_progress(self):
        c=self.c
        doc=upload(c)
        notes=c.post("/api/summary",json={"document_id":doc,"detailed":True}).json()
        brief=c.post("/api/summary",json={"document_id":doc}).json()
        self.assertGreater(len(notes["items"]),len(brief["items"]))
        path="/api/materials/"+notes["id"]
        c.patch(path,json={"texts":["edited text"]*len(notes["items"])})
        self.assertTrue(c.get(path).json()["edited"])
        cards=c.post("/api/flashcards",json={"document_id":doc}).json()
        review="/api/flashcards/"+cards["id"]+"/review"
        for known in (True,False):
            self.assertEqual(c.post(review,json={"pos":0,"known":known}).status_code,200)
            self.assertEqual(c.get("/api/analytics").json()["cards"],{"total":1,"known":int(known)})

    def test_docx_rename_download(self):
        out=io.BytesIO()
        d=Document()
        d.add_paragraph("A telescope collects light from distant objects.")
        d.save(out)
        c=self.c
        doc=upload(c,out.getvalue(),"science.docx")
        url="/api/documents/"+doc
        self.assertEqual(c.patch(url,json={"title":"Astronomy"}).status_code,200)
        self.assertEqual(c.get("/api/documents").json()[0]["name"],"Astronomy.docx")
        self.assertEqual(c.get(url+"/file").content,out.getvalue())
        self.assertIn("telescope",c.get(url+"/pages/1").json()["text"])

    def test_unicode_text_and_logical_sections(self):
        c=self.c
        upload(c,"Study Notes\fप्रकाश संश्लेषण से पौधे अपना भोजन बनाते हैं।".encode(),"हिन्दी.md")
        a=c.post("/api/chat",json={"question":"प्रकाश संश्लेषण क्या है?"}).json()
        self.assertEqual(a["citations"][0]["page"],2)
        self.assertIn("पौधे",a["answer"])

    def test_demo_and_static_build(self):
        with TestClient(app) as c:
            self.assertEqual(c.get("/").status_code,200)
            self.assertTrue(c.get("/mark.svg").is_success)
            self.assertEqual(c.post("/api/demo").status_code,200)
            self.assertEqual(len(c.get("/api/documents").json()),4)
            self.assertEqual(c.get("/api/analytics").json()["attempts"],3)
            self.assertEqual(self.c.get("/api/analytics").json()["attempts"],0)

    @unittest.skipUnless(documents.TESSERACT, "Tesseract required")
    def test_real_scanned_pdf(self):
        from PIL import Image,ImageDraw,ImageFont
        fontpath=Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
        if not fontpath.exists():
            self.skipTest("DejaVu Sans fixture font not installed")
        bitmap=Image.new("RGB",(1500,450),"white")
        ImageDraw.Draw(bitmap).text((50,140),"A comet contains ice and dust.",fill="black",font=ImageFont.truetype(str(fontpath),70))
        buf=io.BytesIO()
        bitmap.save(buf,"PDF",resolution=150)
        doc=upload(self.c,buf.getvalue(),"scan.pdf")
        self.assertIn("comet",self.c.get("/api/documents/"+doc+"/pages/1").json()["text"].lower())

    def test_model_quote_validation_with_stub(self):
        from json import dumps
        model=Mock()
        source={"body":"Water vapor condenses into droplets.","doc":"d","name":"f.pdf","page":8,"kind":"pdf"}
        with patch.dict("sys.modules",{"langchain_ollama":SimpleNamespace(ChatOllama=lambda **args:model)}):
            for quote,valid in [("Water vapor condenses",True),("Unrelated invented text",False)]:
                model.invoke.return_value=SimpleNamespace(content=dumps({"claims":[dict(source=1,text="Water condenses.",quote=quote)]}))
                if valid:
                    self.assertEqual(rag.generate("Question",[source],"English","Standard")[1][0]["page"],8)
                else:
                    with self.assertRaises(ValueError):
                        rag.generate("Question",[source],"English","Standard")

    def test_hybrid_rank_with_stub(self):
        rows=[dict(id="1",body="first concept",indexed=True),dict(id="2",body="second concept",indexed=True)]
        with patch.object(rag,"AI",True),patch.object(rag,"semantic",return_value={"1":.1,"2":.9}):
            results,vector=rag.rank("concept",rows,"sample")
            self.assertTrue(vector)
            self.assertEqual(results[0]["id"],"2")

if __name__=="__main__":
    unittest.main()
