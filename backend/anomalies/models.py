from django.db import models
class Anomaly(models.Model):
    analysis = models.ForeignKey("analysis.Analysis", on_delete=models.CASCADE, related_name="anomalies")
    rule = models.CharField(max_length=30)
    column = models.CharField(max_length=255)
    severity = models.CharField(max_length=10)
    count = models.IntegerField()
    description = models.TextField(); recommendation = models.TextField()
    rows = models.JSONField(default=list)
    status = models.CharField(max_length=12, default="open")   # open | corrected | to_check | validated | ignored
    reason = models.TextField(blank=True, default="")          # motif de la décision de l'utilisateur
