from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Log
class LogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)
    class Meta: model = Log; fields = ["id", "user_email", "analysis", "action", "column", "old_value", "new_value", "detail", "reason", "created_at"]
class HistoryList(APIView):
    def get(self, r): return Response(LogSerializer(Log.objects.filter(user=r.user).order_by("-id")[:500], many=True).data)
