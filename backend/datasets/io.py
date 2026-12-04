import numpy as np, pandas as pd

def load_frame(path):
    """Charge CSV/Excel en texte brut (aucune conversion implicite) : les formats faux restent détectables."""
    if path.lower().endswith((".xlsx", ".xls")):
        df = pd.read_excel(path, dtype=str)
    else:
        try: df = pd.read_csv(path, dtype=str, sep=None, engine="python", encoding="utf-8")
        except UnicodeDecodeError: df = pd.read_csv(path, dtype=str, sep=None, engine="python", encoding="latin-1")
    df.columns = [str(c).strip() for c in df.columns]
    return df.astype(object).map(lambda v: (v.strip() or np.nan) if isinstance(v, str) else v)

def save_frame(df, path):
    if path.lower().endswith((".xlsx", ".xls")): df.to_excel(path, index=False)
    else: df.to_csv(path, index=False)
