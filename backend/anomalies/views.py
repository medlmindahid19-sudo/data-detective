import os, shutil
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from analysis import control
from datasets.io import load_frame, save_frame
from history.models import Log
from .models import Anomaly

class AnomalySerializer(serializers.ModelSerializer):
    class Meta: model = Anomaly; fields = "__all__"

def _occ(a):
    """N° d'occurrence : plusieurs anomalies peuvent partager (règle, colonne), ex. âge < 0 et âge > 120."""
    return Anomaly.objects.filter(analysis=a.analysis, rule=a.rule, column=a.column, id__lt=a.id).count()

def _load(r, pk):
    a = get_object_or_404(Anomaly, pk=pk, analysis__owner=r.user)
    return a, a.analysis.dataset, load_frame(a.analysis.dataset.file.path)

class Source(APIView):
    """Contrôle, étape 1 : règle de calcul + lignes sources qui expliquent le résultat."""
    def get(self, r, pk):
        a, ds, df = _load(r, pk)
        try: out = control.source(df, a.rule, a.column, _occ(a))
        except control.Unavailable as e: return Response({"detail": str(e)}, 409)
        out["stale"] = abs(out["result"]["score"] - a.analysis.score) > 0.05   # fichier modifié depuis l'analyse
        out["analysis_score"] = a.analysis.score
        return Response(out)

class Replay(APIView):
    """Contrôle, étape 2 : résultat initial vs résultat estimé après correction. N'écrit rien."""
    def get(self, r, pk):
        a, ds, df = _load(r, pk)
        try: out = control.replay(df, a.rule, a.column, _occ(a))
        except control.Unavailable as e: return Response({"detail": str(e)}, 409)
        out.pop("df_after"); return Response(out)

class Resolve(APIView):
    """Contrôle, étape 3 — actions : accept (applique la correction proposée) | to_check (laisse à vérifier).
    Les deux exigent un motif, conservé dans l'anomalie et dans l'historique. Anciennes actions conservées :
    validate | ignore | drop_duplicates | fill (valeur requise pour les valeurs manquantes)."""
    def post(self, r, pk):
        a = get_object_or_404(Anomaly, pk=pk, analysis__owner=r.user); act = r.data.get("action"); ds = a.analysis.dataset
        reason = str(r.data.get("reason", "")).strip()
        log = dict(user=r.user, analysis=a.analysis, column=a.column, reason=reason)
        if act in ("accept", "to_check") and len(reason) < 3:
            return Response({"detail": "Un motif est requis (3 caractères minimum)."}, 400)
        if act == "to_check":
            a.status = "to_check"
            Log.objects.create(action="a_verifier", detail=f"Anomalie « {a.rule} » ({a.count} ligne(s)) laissée à vérifier.", **log)
        elif act == "accept":
            try: rep = control.replay(load_frame(ds.file.path), a.rule, a.column, _occ(a))   # recalculé côté serveur : jamais de valeur du client
            except control.Unavailable as e: return Response({"detail": str(e)}, 409)
            bak = ds.file.path + ".bak"
            if not os.path.exists(bak): shutil.copy2(ds.file.path, bak)                      # copie de l'original, une seule fois
            out = rep["df_after"]; save_frame(out, ds.file.path); ds.n_rows = len(out); ds.save()
            a.status = "corrected"
            b, f = rep["before"], rep["after"]
            Log.objects.create(action="correction", old_value=f"score {b['score']}/100 · {b['rows']} lignes", new_value=f"score estimé {f['score']}/100 · {f['rows']} lignes", detail=rep["proposal"]["label"], **log)
        elif act in ("validate", "ignore"):
            a.status = "validated" if act == "validate" else "ignored"
            Log.objects.create(action=act, detail=f"Anomalie « {a.rule} » ({a.count} ligne(s)) {a.status} manuellement.", **log)
        elif act == "drop_duplicates" and a.rule == "duplicates":
            df = load_frame(ds.file.path); out = df.drop_duplicates(); k = len(df) - len(out)
            save_frame(out, ds.file.path); ds.n_rows = len(out); ds.save()
            a.status = "corrected"; Log.objects.create(action="correction", old_value=f"{len(df)} lignes", new_value=f"{len(out)} lignes", detail=f"{k} doublon(s) supprimé(s).", **log)
        elif act == "fill" and a.rule == "missing":
            val = str(r.data.get("value", "")).strip()
            if not val: return Response({"detail": "Valeur de remplacement requise."}, 400)
            df = load_frame(ds.file.path); k = int(df[a.column].isna().sum()); df[a.column] = df[a.column].fillna(val)
            save_frame(df, ds.file.path)
            a.status = "corrected"; Log.objects.create(action="correction", old_value="(vide)", new_value=val, detail=f"{k} valeur(s) manquante(s) remplacée(s).", **log)
        else: return Response({"detail": "Action non applicable à cette anomalie."}, 400)
        if reason: a.reason = reason
        a.save(); return Response(AnomalySerializer(a).data)
