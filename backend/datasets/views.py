from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from .io import load_frame
from .models import Dataset
MAX_SIZE = 10 * 1024 * 1024

class DatasetSerializer(serializers.ModelSerializer):
    class Meta: model = Dataset; fields = ["id", "name", "n_rows", "n_cols", "created_at"]

def with_preview(d):
    df = load_frame(d.file.path)
    return {**DatasetSerializer(d).data, "columns": list(df.columns), "preview": df.head(10).fillna("").to_dict("records")}

class DatasetList(APIView):
    parser_classes = [MultiPartParser]
    def get(self, r): return Response(DatasetSerializer(r.user.datasets.order_by("-id"), many=True).data)
    def post(self, r):
        f = r.FILES.get("file")
        if not f: return Response({"detail": "Aucun fichier envoyé."}, 400)
        if not f.name.lower().endswith((".csv", ".xlsx", ".xls")): return Response({"detail": "Format non supporté (CSV, XLSX, XLS)."}, 400)
        if f.size > MAX_SIZE: return Response({"detail": "Fichier trop volumineux (max 10 Mo)."}, 400)
        d = Dataset.objects.create(owner=r.user, name=f.name, file=f)
        try:
            df = load_frame(d.file.path)
            if df.empty: raise ValueError("le fichier ne contient aucune donnée")
        except Exception as e:
            d.file.delete(save=False); d.delete()
            return Response({"detail": f"Fichier illisible : {e}"}, 400)
        d.n_rows, d.n_cols = df.shape; d.save()
        return Response(with_preview(d), 201)

class DatasetDetail(APIView):
    def get(self, r, pk): return Response(with_preview(get_object_or_404(Dataset, pk=pk, owner=r.user)))
    def delete(self, r, pk):
        d = get_object_or_404(Dataset, pk=pk, owner=r.user); d.file.delete(save=False); d.delete()
        return Response(status=204)
