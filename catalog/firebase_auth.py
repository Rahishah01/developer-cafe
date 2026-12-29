import json
import os
import time
from functools import lru_cache

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.views.decorators.cache import never_cache

from google.auth.transport.requests import Request
from google.oauth2 import id_token

from .models import ToolRequest


@lru_cache(maxsize=1)
def get_firebase_config():
    config_path = settings.BASE_DIR / "firebase-applet-config.json"

    with open(config_path, encoding="utf-8") as file:
        return json.load(file)


def verify_google_user(request):
    authorization = request.headers.get("Authorization", "")

    if not authorization.startswith("Bearer "):
        print("AUTH: Missing bearer token", flush=True)
        return None

    token = authorization[7:].strip()
    project_id = os.environ.get("FIREBASE_PROJECT_ID", "").strip()

    if not token or not project_id:
        print("AUTH: Missing token or project ID", flush=True)
        return None

    try:
        claims = id_token.verify_firebase_token(
            token,
            Request(),
            audience=project_id,
        )

        print("AUTH: Token signature verified", flush=True)

        if claims.get("iss") != f"https://securetoken.google.com/{project_id}":
            print("AUTH: Invalid issuer", flush=True)
            return None

        uid = claims.get("sub")
        email = claims.get("email", "").strip().lower()
        auth_time = claims.get("auth_time")

        if not isinstance(uid, str) or not 0 < len(uid) <= 128:
            print("AUTH: Invalid UID", flush=True)
            return None

        if not isinstance(auth_time, (int, float)):
            print("AUTH: Invalid authentication time", flush=True)
            return None

        if not 0 < auth_time <= time.time() + 30:
            print("AUTH: Authentication time outside allowed range", flush=True)
            return None

        if not email or claims.get("email_verified") is not True:
            print("AUTH: Email verification failed", flush=True)
            return None

        if claims.get("firebase", {}).get("sign_in_provider") != "google.com":
            print("AUTH: Incorrect sign-in provider", flush=True)
            return None

        owner_email = os.environ.get("OWNER_EMAIL", "").strip().lower()
        is_owner = bool(owner_email and email == owner_email)

        print("AUTH: User verified. Owner:", is_owner, flush=True)

        return {
            "uid": uid,
            "email": email,
            "name": claims.get("name") or email.split("@")[0],
            "is_owner": is_owner,
        }

    except Exception as error:
        print(
            "AUTH: Verification exception:",
            type(error).__name__,
            flush=True,
        )
        return None
    

@require_GET
def firebase_config(request):
    config = get_firebase_config()

    public_fields = (
        "apiKey",
        "authDomain",
        "projectId",
        "storageBucket",
        "messagingSenderId",
        "appId",
        "measurementId",
    )

    return JsonResponse({
        field: config[field]
        for field in public_fields
        if field in config
    })


@require_GET
@never_cache
def auth_session(request):
    user = verify_google_user(request)

    if user is None:
        return JsonResponse({
            "authenticated": False,
            "is_owner": False,
        })

    response = {
        "authenticated": True,
        **user,
    }

    if user["is_owner"]:
        response["pending_count"] = ToolRequest.objects.filter(
            status="pending"
        ).count()

    return JsonResponse(response)