from django.conf import settings
from django.db import models
class Log(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    analysis = models.ForeignKey("analysis.Analysis", null=True, on_delete=models.SET_NULL, related_name="logs")
    action = models.CharField(max_length=30)
    column = models.CharField(max_length=255, blank=True)
    old_value = models.TextField(blank=True); new_value = models.TextField(blank=True)
    detail = models.TextField(blank=True)
    reason = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
