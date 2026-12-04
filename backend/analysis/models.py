from django.conf import settings
from django.db import models
class Analysis(models.Model):
    dataset = models.ForeignKey("datasets.Dataset", on_delete=models.CASCADE, related_name="analyses")
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    score = models.FloatField()
    verdict = models.CharField(max_length=20)
    criteria = models.JSONField(); stats = models.JSONField(); limits = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
