from django.conf import settings
from django.db import models
class Dataset(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="datasets")
    name = models.CharField(max_length=255)
    file = models.FileField(upload_to="datasets/")
    n_rows = models.IntegerField(default=0)
    n_cols = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
