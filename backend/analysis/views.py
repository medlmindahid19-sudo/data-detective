from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from anomalies.models import Anomaly
from anomalies.views import AnomalySerializer
from datasets.io import load_frame
from datasets.models import Dataset
from history.models import Log
from .engine import analyze
from .models import Analysis

class AnalysisSerializer(serializers.ModelSerializer):
    dataset_name = serializers.CharField(source="dataset.name", read_only=True)
    class Meta: model = Analysis; fields = ["id", "dataset", "dataset_name", "score", "verdict", "criteria", "stats", "limits", "created_at"]

class RunAnalysis(APIView):
    def post(self, r, pk):
        d = get_object_or_404(Dataset, pk=pk, owner=r.user)
        res = analyze(load_frame(d.file.path))
        a = Analysis.objects.create(dataset=d, owner=r.user, score=res["score"], verdict=res["verdict"],
                                    criteria=res["criteria"], stats=res["stats"], limits=res["limits"])
        Anomaly.objects.bulk_create([Anomaly(analysis=a, **x) for x in res["anomalies"]])
        Log.objects.create(user=r.user, analysis=a, action="analyse", detail=f"{d.name} : score {a.score}/100, {len(res['anomalies'])} anomalie(s), verdict {a.verdict}")
        return Response(AnalysisSerializer(a).data, 201)

class AnalysisList(APIView):
    def get(self, r): return Response(AnalysisSerializer(Analysis.objects.filter(owner=r.user).order_by("-id"), many=True).data)

class AnalysisDetail(APIView):
    def get(self, r, pk):
        a = get_object_or_404(Analysis, pk=pk, owner=r.user)
        return Response({**AnalysisSerializer(a).data, "anomalies": AnomalySerializer(a.anomalies.all(), many=True).data})
