from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase
CSV = "id,email,age,date_debut,date_fin\n" + "\n".join(f"{i},u{i}@x.com,{20+i},2023-01-0{i%9+1},2023-02-01" for i in range(12)) + "\n1,bad-mail,-5,2023-05-01,2023-01-01\n1,bad-mail,-5,2023-05-01,2023-01-01\n13,,30,2023-01-01,2023-02-01\n"
class Flow(APITestCase):
    def test_full_flow(self):
        r = self.client.post("/api/auth/register/", {"email": "a@b.com", "password": "Str0ng-pass!"}); self.assertEqual(r.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION="Token " + r.data["token"])
        bad = self.client.post("/api/datasets/", {"file": SimpleUploadedFile("x.txt", b"a")}, format="multipart"); self.assertEqual(bad.status_code, 400)
        d = self.client.post("/api/datasets/", {"file": SimpleUploadedFile("t.csv", CSV.encode())}, format="multipart"); self.assertEqual(d.status_code, 201)
        a = self.client.post(f"/api/datasets/{d.data['id']}/analyze/"); self.assertEqual(a.status_code, 201)
        det = self.client.get(f"/api/analyses/{a.data['id']}/").data; rules = {x["rule"] for x in det["anomalies"]}
        for k in ("missing", "duplicates", "format", "impossible", "consistency"): self.assertIn(k, rules)
        self.assertLess(det["score"], 100); self.assertIsNone(det["criteria"]["exactitude"])
        dup = next(x for x in det["anomalies"] if x["rule"] == "duplicates")
        self.assertEqual(self.client.post(f"/api/anomalies/{dup['id']}/resolve/", {"action": "drop_duplicates"}).data["status"], "corrected")
        self.assertEqual(self.client.get(f"/api/reports/{a.data['id']}/pdf/")["Content-Type"], "application/pdf")
        self.assertTrue(len(self.client.get("/api/history/").data) >= 2)
    def test_auth_required(self): self.assertEqual(self.client.get("/api/analyses/").status_code, 401)
    def test_control_flow(self):
        """Contrôle de fiabilité : source -> rejeu (fichier intact) -> décision avec motif, tracée."""
        r = self.client.post("/api/auth/register/", {"email": "c@d.com", "password": "Str0ng-pass!"})
        self.client.credentials(HTTP_AUTHORIZATION="Token " + r.data["token"])
        d = self.client.post("/api/datasets/", {"file": SimpleUploadedFile("t.csv", CSV.encode())}, format="multipart")
        a = self.client.post(f"/api/datasets/{d.data['id']}/analyze/")
        det = self.client.get(f"/api/analyses/{a.data['id']}/").data
        dup = next(x for x in det["anomalies"] if x["rule"] == "duplicates")
        src = self.client.get(f"/api/anomalies/{dup['id']}/source/").data
        self.assertTrue(src["rows"]); self.assertIn("identique", src["rows"][0]["note"])
        rep = self.client.get(f"/api/anomalies/{dup['id']}/replay/").data
        self.assertLess(rep["after"]["rows"], rep["before"]["rows"])
        self.assertEqual(self.client.get(f"/api/datasets/{d.data['id']}/").data["n_rows"], rep["before"]["rows"])   # rejeu = aucune écriture
        self.assertEqual(self.client.post(f"/api/anomalies/{dup['id']}/resolve/", {"action": "accept"}).status_code, 400)   # motif obligatoire
        ok = self.client.post(f"/api/anomalies/{dup['id']}/resolve/", {"action": "accept", "reason": "Doublon de saisie confirmé"}).data
        self.assertEqual(ok["status"], "corrected"); self.assertEqual(ok["reason"], "Doublon de saisie confirmé")
        miss = next(x for x in det["anomalies"] if x["rule"] == "missing")
        chk = self.client.post(f"/api/anomalies/{miss['id']}/resolve/", {"action": "to_check", "reason": "À confirmer avec le service"}).data
        self.assertEqual(chk["status"], "to_check")
        self.assertTrue(any(l["reason"] for l in self.client.get("/api/history/").data))
