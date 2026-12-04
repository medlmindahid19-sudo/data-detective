"""Moteur de détection. Chaque anomalie provient d'une règle explicite (champ `rule`)."""
import re
import numpy as np, pandas as pd

EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
AGE = re.compile(r"(^|[_\s])(age|âge)($|[_\s])", re.I)
NONNEG = re.compile(r"(prix|price|montant|amount|quantit|qty|salaire|salary|stock|poids|weight)", re.I)
DATEHINT = re.compile(r"(date|naissance|birth|debut|début|fin|start|end|_at$)", re.I)
BIRTH = re.compile(r"(naissance|birth)", re.I)
START = re.compile(r"(debut|début|start|begin)", re.I)
END = re.compile(r"(date_?fin|_fin$|^fin|end)", re.I)
ORDER = ["low", "medium", "high"]
WEIGHTS = {"completude": .3, "unicite": .2, "validite": .3, "coherence": .2}   # poids du score (exactitude : non vérifiable, hors score)

def _sev(k, n, floor="low"):
    p = 100 * k / max(n, 1)
    s = "high" if p >= 20 else "medium" if p >= 5 else "low"
    return max(s, floor, key=ORDER.index)

def _to_dt(s):
    """Dates ISO (AAAA-MM-JJ) lues telles quelles (jamais ambiguës) ; les autres formats en jour d'abord (JJ/MM/AAAA)."""
    iso = s.str.match(r"^\d{4}-\d{1,2}-\d{1,2}")
    return pd.to_datetime(s.where(iso), errors="coerce", format="mixed").fillna(pd.to_datetime(s.where(~iso), errors="coerce", format="mixed", dayfirst=True))

def analyze(df):
    n, m = df.shape; cells = n * m; A = []; ran = ["missing", "duplicates"]; full = {}
    def add(rule, col, idx, sev, desc, rec):
        idx = list(idx); full[(rule, str(col), sum(1 for k in full if k[:2] == (rule, str(col))))] = idx; A.append(dict(rule=rule, column=str(col), count=len(idx), severity=sev,
            description=desc, recommendation=rec, rows=[int(i) + 2 for i in idx[:50]]))
    miss = int(df.isna().sum().sum())
    for c in df.columns:
        idx = df.index[df[c].isna()]
        if len(idx): add("missing", c, idx, _sev(len(idx), n), f"{len(idx)} valeur(s) manquante(s) ({100*len(idx)/n:.1f} %) dans « {c} ».",
                         "Compléter depuis la source, imputer (médiane/mode) ou exclure les lignes concernées.")
    dup = df.duplicated(keep="first"); d = int(dup.sum())
    if d: add("duplicates", "(toutes les colonnes)", df.index[dup], _sev(d, n), f"{d} ligne(s) identique(s) à une ligne précédente.",
              "Supprimer les doublons exacts après vérification.")
    invalid = susp = checked = 0; numeric, dates = {}, {}
    for c in df.columns:
        s = df[c].dropna()
        if s.empty: continue
        num = pd.to_numeric(s.str.replace(",", ".", regex=False), errors="coerce")
        if num.notna().mean() >= .8:
            ran.append("format_numeric"); numeric[c] = num; checked += len(s); bad = s.index[num.isna()]
            if len(bad):
                invalid += len(bad); add("format", c, bad, _sev(len(bad), n), f"{len(bad)} valeur(s) non numérique(s) dans la colonne numérique « {c} » (ex. : {s[bad[0]]!r}).", "Corriger ou supprimer les valeurs non numériques.")
            continue
        dt = _to_dt(s)
        if dt.notna().mean() >= .8 or (DATEHINT.search(c) and dt.notna().mean() >= .5):
            ran.append("format_date"); dates[c] = dt; checked += len(s); bad = s.index[dt.isna()]
            if len(bad):
                invalid += len(bad); add("format", c, bad, _sev(len(bad), n), f"{len(bad)} date(s) invalide(s) dans « {c} » (ex. : {s[bad[0]]!r}).", "Uniformiser au format AAAA-MM-JJ.")
            continue
        if re.search("mail", c, re.I):
            ran.append("format_email"); checked += len(s); bad = s.index[~s.str.match(EMAIL)]
            if len(bad):
                invalid += len(bad); add("format", c, bad, _sev(len(bad), n), f"{len(bad)} adresse(s) e-mail invalide(s) dans « {c} » (ex. : {s[bad[0]]!r}).", "Corriger les adresses ou les marquer comme inexploitables.")
    for c, num in numeric.items():
        lim = [("négative", num.index[num < 0])] if (AGE.search(c) or NONNEG.search(c)) else []
        if AGE.search(c): lim.append(("supérieure à 120 ans", num.index[num > 120]))
        for lab, idx in lim:
            ran.append("impossible")
            if len(idx): invalid += len(idx); add("impossible", c, idx, _sev(len(idx), n, "medium"), f"{len(idx)} valeur(s) {lab} dans « {c} » : impossible dans le monde réel.", "Vérifier la source et corriger la valeur.")
        if len(num) >= 10:
            ran.append("outliers"); q1, q3 = num.quantile(.25), num.quantile(.75); iqr = q3 - q1
            if iqr > 0:
                idx = num.index[(num < q1 - 1.5 * iqr) | (num > q3 + 1.5 * iqr)]
                if len(idx): susp += len(idx); add("outliers", c, idx, _sev(len(idx), n), f"{len(idx)} valeur(s) hors de [{q1-1.5*iqr:.2f} ; {q3+1.5*iqr:.2f}] (règle IQR 1,5) dans « {c} ».", "Vérifier s'il s'agit d'une erreur de saisie ou d'un cas réel avant toute exclusion.")
    for c, dt in dates.items():
        if BIRTH.search(c):
            ran.append("impossible"); idx = dt.index[(dt > pd.Timestamp.now()) | (dt < pd.Timestamp("1900-01-01"))]
            if len(idx): invalid += len(idx); add("impossible", c, idx, _sev(len(idx), n, "medium"), f"{len(idx)} date(s) de naissance dans le futur ou avant 1900 dans « {c} ».", "Corriger la date à la source.")
    tested = bad_rows = 0
    for sc in [c for c in dates if START.search(c)]:
        for ec in [c for c in dates if END.search(c) and c != sc]:
            both = dates[sc].dropna().index.intersection(dates[ec].dropna().index); ran.append("consistency"); tested += len(both)
            idx = both[dates[ec][both] < dates[sc][both]]
            if len(idx): bad_rows += len(idx); add("consistency", f"{sc} / {ec}", idx, _sev(len(idx), n, "medium"), f"{len(idx)} ligne(s) où « {ec} » est antérieure à « {sc} ».", "Vérifier l'ordre chronologique et corriger la date erronée.")
    crit = {"completude": 100 * (1 - miss / max(cells, 1)), "unicite": 100 * (1 - d / max(n, 1)),
            "validite": 100 * (1 - min(1, (invalid + .5 * susp) / max(checked or cells, 1))),
            "coherence": 100 * (1 - bad_rows / tested) if tested else None, "exactitude": None}
    W = WEIGHTS
    av = {k: v for k, v in crit.items() if k in W and v is not None}
    score = round(sum(W[k] * v for k, v in av.items()) / sum(W[k] for k in av), 1)
    crit = {k: (round(v, 1) if v is not None else None) for k, v in crit.items()}
    serious = any(a["severity"] != "low" for a in A)   # une anomalie modérée ou critique empêche le verdict « fiable »
    verdict = "unreliable" if score < 60 else "reliable" if score >= 85 and not serious else "partial"
    limits = ["Exactitude non vérifiable : aucune référence externe n'a été fournie (non comptée dans le score)."]
    if crit["coherence"] is None: limits.append("Cohérence non évaluée : aucune paire de colonnes début/fin détectée (non comptée dans le score).")
    limits.append("Les règles de format, de plausibilité et de cohérence s'appliquent selon le type détecté et le nom des colonnes.")
    return dict(score=score, verdict=verdict, criteria=crit, limits=limits, anomalies=A, full=full,
        stats=dict(rows=n, cols=m, missing_pct=round(100 * miss / max(cells, 1), 2), duplicates=d,
                   anomalies=len(A), rules_executed=sorted(set(ran))))
