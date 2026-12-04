from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
User = get_user_model()

def payload(u):
    t, _ = Token.objects.get_or_create(user=u)
    return {"token": t.key, "user": {"id": u.id, "name": u.first_name, "email": u.email}}

class Register(APIView):
    permission_classes = [AllowAny]
    def post(self, r):
        email = (r.data.get("email") or "").strip().lower(); pw = r.data.get("password") or ""
        if "@" not in email: return Response({"detail": "E-mail invalide."}, 400)
        if User.objects.filter(username=email).exists(): return Response({"detail": "Ce compte existe déjà."}, 400)
        try: validate_password(pw)
        except ValidationError as e: return Response({"detail": " ".join(e.messages)}, 400)
        u = User.objects.create_user(username=email, email=email, password=pw, first_name=r.data.get("name", ""))
        return Response(payload(u), 201)

class Login(APIView):
    permission_classes = [AllowAny]
    def post(self, r):
        u = authenticate(username=(r.data.get("email") or "").strip().lower(), password=r.data.get("password") or "")
        if not u: return Response({"detail": "Identifiants incorrects."}, 400)
        return Response(payload(u))

class Me(APIView):
    def get(self, r): return Response({"id": r.user.id, "name": r.user.first_name, "email": r.user.email})
    def patch(self, r):
        r.user.first_name = r.data.get("name", r.user.first_name); r.user.save()
        return self.get(r)
