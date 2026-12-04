"""Tests du contrôle de fiabilité (sans base de données) : python manage.py test analysis"""
import unittest
import numpy as np, pandas as pd
from . import control
from .engine import analyze

def frame():
    rows = [[str(i), f"u{i}@x.com", str(20 + i), "2023-01-01", "2023-02-01", str(100 + i)] for i in range(20)]
    rows += [rows[3][:], ["30", "", "40", "2023-03-01", "2023-01-01", "150"]]      # doublon exact de la ligne 3 ; manquant + dates inversées
    return pd.DataFrame(rows, columns=["id", "email", "age", "date_debut", "date_fin", "montant"]).replace("", np.nan).astype(object)

class Control(unittest.TestCase):
    def test_duplicate_is_shown_and_fixed(self):
        df = frame(); src = control.source(df, "duplicates", "(toutes les colonnes)")
        self.assertEqual(src["total_rows"], 1); self.assertEqual(src["rows"][0]["note"], "identique à la ligne 5")   # ligne 3 du tableau = ligne 5 du fichier
        rp = control.replay(df, "duplicates", "(toutes les colonnes)")
        self.assertEqual(rp["after"]["rows"], rp["before"]["rows"] - 1)
        self.assertGreater(rp["after"]["score"], rp["before"]["score"])          # effet attendu : le score monte sans le doublon
        self.assertEqual(len(df), 22)                                              # le fichier source n'est pas modifié

    def test_missing_number_is_imputed_with_median(self):
        df = frame(); df.loc[5, "age"] = np.nan
        rp = control.replay(df, "missing", "age")
        self.assertEqual(rp["proposal"]["kind"], "fill"); self.assertIn("médiane", rp["proposal"]["label"])
        self.assertGreater(rp["after"]["criteria"]["completude"], rp["before"]["criteria"]["completude"])
        self.assertTrue(df["age"].isna().any())                                    # fichier source intact

    def test_missing_text_without_dominant_value_is_not_invented(self):
        with self.assertRaises(control.Unavailable): control.replay(frame(), "missing", "email")   # e-mails tous différents
        self.assertIsNone(control.source(frame(), "missing", "email")["proposal"])

    def test_iso_dates_are_not_swapped(self):
        # 2023-02-04 ne doit JAMAIS être lu comme le 2 avril : seule la ligne aux dates réellement inversées est signalée
        rows = [[str(i), "2023-02-04", "2023-03-04"] for i in range(10)] + [["x", "2023-03-01", "2023-01-01"]]
        res = analyze(pd.DataFrame(rows, columns=["id", "date_debut", "date_fin"]).astype(object))
        self.assertEqual([len(v) for k, v in res["full"].items() if k[0] == "consistency"], [1])

    def test_vanished_anomaly_fails_closed(self):
        with self.assertRaises(control.Unavailable): control.replay(frame(), "outliers", "age")

    def test_verdict_not_reliable_with_serious_anomaly(self):
        self.assertNotEqual(analyze(frame())["verdict"], "reliable")

    def test_clean_file_has_no_anomaly(self):
        clean = frame().iloc[:20]; res = analyze(clean)
        self.assertEqual(res["stats"]["anomalies"], 0); self.assertEqual(res["verdict"], "reliable")

if __name__ == "__main__": unittest.main()
