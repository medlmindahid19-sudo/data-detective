"""Contrôle de fiabilité d'un résultat : d'où vient-il, que change une correction, et laquelle appliquer.

Logique pure (pandas uniquement) : rien n'est écrit ici. Le « rejeu » relance le MÊME moteur (`analyze`)
sur une copie corrigée du fichier : l'effet annoncé est donc calculé, jamais inventé.
"""
import pandas as pd
from .engine import WEIGHTS, analyze

# règle -> (critère du score concerné, explication de la règle de calcul)
RULES = {
    "missing": ("completude", "Une cellule vide est comptée comme manquante. Complétude = 100 × (1 − cellules vides ÷ cellules totales)."),
    "duplicates": ("unicite", "Une ligne strictement identique à une ligne précédente est un doublon. Unicité = 100 × (1 − doublons ÷ lignes)."),
    "format": ("validite", "Une valeur qui ne respecte pas le type détecté de la colonne (nombre, date, e-mail) est invalide. Validité = 100 × (1 − (invalides + ½ × suspectes) ÷ valeurs vérifiées)."),
    "impossible": ("validite", "Valeur impossible dans le monde réel (âge négatif ou supérieur à 120 ans, montant négatif, naissance dans le futur ou avant 1900). Comptée comme invalide dans la validité."),
    "outliers": ("validite", "Valeur hors de [Q1 − 1,5 × IQR ; Q3 + 1,5 × IQR]. Comptée pour ½ dans la validité : elle peut être une valeur réelle, à vérifier avant exclusion."),
    "consistency": ("coherence", "Date de fin antérieure à la date de début sur la même ligne. Cohérence = 100 × (1 − lignes incohérentes ÷ lignes testées)."),
}
SCORE_RULE = "Score = Σ (poids × critère) ÷ Σ poids des critères évalués. L'exactitude (aucune référence externe) n'entre pas dans le score."


class Unavailable(Exception):
    """Contrôle impossible (anomalie disparue du fichier, aucune correction automatique sûre…)."""


def summary(res):
    s = res["stats"]
    return {"score": res["score"], "verdict": res["verdict"], "criteria": res["criteria"], "rows": s["rows"],
            "anomalies": s["anomalies"], "missing_pct": s["missing_pct"], "duplicates": s["duplicates"]}


def locate(df, rule, column, occ=0):
    """Analyse le fichier ACTUEL et retrouve toutes les lignes de l'anomalie (rule, column, n° d'occurrence)."""
    res = analyze(df)
    idx = res["full"].get((rule, column, occ))
    if idx is None:
        raise Unavailable("Cette anomalie n'est plus détectée dans le fichier actuel : relancez l'analyse.")
    return res, idx


def _fmt(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def propose(df, rule, column, idx):
    """Correction proposée : (DataFrame corrigé, description). Lève Unavailable si aucune correction sûre."""
    n = len(idx)
    if rule == "missing":
        vals = df[column].dropna()
        if vals.empty:
            raise Unavailable("Colonne entièrement vide : aucune valeur de référence, à renseigner à la source.")
        num = pd.to_numeric(vals.str.replace(",", ".", regex=False), errors="coerce")
        if num.notna().mean() >= .8:
            value = _fmt(num.median()); how = "la médiane"
        else:
            top = vals.value_counts()
            if top.iloc[0] / len(vals) < .5:   # pas de valeur dominante : en inventer une fausserait les données
                raise Unavailable("Aucune valeur de remplacement fiable (colonne sans valeur dominante) : à compléter à la source.")
            value = str(top.index[0]); how = "la valeur dominante"
        out = df.copy(); out[column] = out[column].fillna(value)
        return out, {"kind": "fill", "value": value, "n": n,
                     "label": f"Remplacer les {n} valeur(s) manquante(s) de « {column} » par {how} ({value})."}
    out = df.drop(index=idx)
    if out.empty:
        raise Unavailable("Cette correction supprimerait toutes les lignes du fichier.")
    if rule == "duplicates":
        label = f"Supprimer les {n} doublon(s) (la première occurrence de chaque ligne est conservée)."
    else:
        label = f"Exclure les {n} ligne(s) concernée(s) du fichier (à confirmer : une valeur peut être réelle)."
    return out, {"kind": "drop_rows", "value": None, "n": n, "label": label}


def source(df, rule, column, occ=0):
    """Question 1 : quelles données et quelle règle expliquent ce résultat ?"""
    res, idx = locate(df, rule, column, occ)
    crit, text = RULES[rule]
    cols = [c.strip() for c in column.split(" / ")] if rule == "consistency" else [column]
    if rule == "duplicates":
        show, twin = list(df.columns[:8]), df.fillna("∅")
    else:
        show, twin = [c for c in df.columns[:2] if c not in cols] + cols, None
    rows = []
    for i in idx[:10]:
        row = {"row": int(i) + 2, "values": {c: "" if pd.isna(df.at[i, c]) else str(df.at[i, c]) for c in show}}
        if twin is not None:
            row["note"] = f"identique à la ligne {int(twin.index[(twin == twin.loc[i]).all(axis=1)][0]) + 2}"
        rows.append(row)
    try:
        proposal = propose(df, rule, column, idx)[1]; why_none = ""
    except Unavailable as e:
        proposal, why_none = None, str(e)
    return {"rule": rule, "column": column, "criterion": crit, "rule_text": text, "score_rule": SCORE_RULE,
            "weights": WEIGHTS, "columns": show, "rows": rows, "total_rows": len(idx),
            "result": summary(res), "proposal": proposal, "no_proposal_reason": why_none}


def replay(df, rule, column, occ=0):
    """Question 2 : résultat initial vs résultat estimé après correction (fichier non modifié).
    Retourne aussi le DataFrame corrigé (`df_after`), à ne pas sérialiser."""
    res, idx = locate(df, rule, column, occ)
    out, proposal = propose(df, rule, column, idx)
    after = analyze(out)
    return {"criterion": RULES[rule][0], "proposal": proposal, "before": summary(res), "after": summary(after), "df_after": out}
