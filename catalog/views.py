import hashlib
import hmac
import json
import os
import re
from urllib.parse import urlparse
from .firebase_auth import verify_google_user
from django.views.decorators.cache import never_cache

from django.db import transaction
from django.db.models import F, Max, Q, Sum
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_POST, require_safe

from .models import DeveloperTool, LearningPath, OsSetupGuide, OwnerCredential, SiteVisitor, ToolRequest, TrayItem

VALID_OS = {'macos', 'windows', 'linux'}
VALID_STEPS = {'installed', 'learned', 'verified'}
VALID_CATEGORIES = {choice[0] for choice in DeveloperTool.CATEGORY_CHOICES}

CATEGORIES = [
    ('All', 'All'),
    ('Programming Languages', 'Languages'),
    ('Version Control', 'Git & CLI'),
    ('Code Editors', 'Editors'),
    ('Runtimes & Containers', 'Runtimes'),
    ('Package Managers', 'Packages'),
    ('Databases', 'Databases'),
]


def _detect_os_from_request(request: HttpRequest) -> str:
    os_param = request.GET.get('os', '').lower()
    if os_param in VALID_OS:
        return os_param
    ua = request.META.get('HTTP_USER_AGENT', '').lower()
    if 'win' in ua:
        return 'windows'
    if 'linux' in ua and 'android' not in ua:
        return 'linux'
    return 'macos'


def _get_tray_token(request: HttpRequest) -> str:
    token = request.headers.get('X-Tray-Token', '').strip()
    if not token:
        token = request.GET.get('token', '').strip()
    if not re.match(r'^[a-zA-Z0-9_-]{8,64}$', token):
        return ''
    return token


def _is_internal_authorized(request: HttpRequest) -> bool:
    expected = os.environ.get('DEV_CAFE_INTERNAL_SECRET', '')
    provided = request.headers.get('X-Internal-Secret', '')
    if not expected or not provided:
        return False
    return hmac.compare_digest(provided, expected)


def _is_safe_http_url(raw: str) -> bool:
    try:
        parsed = urlparse(raw.strip())
    except ValueError:
        return False
    if parsed.scheme not in {'http', 'https'}:
        return False
    host = (parsed.hostname or '').lower()
    if not host or host in {'localhost', '127.0.0.1', '0.0.0.0'}:
        return False
    return True


def _serialize_tool_card(tool: DeveloperTool) -> dict:
    guides_map = {g.os_name: g for g in tool.os_guides.all()}
    return {
        'slug': tool.slug,
        'monogram': tool.monogram,
        'name': tool.name,
        'category': tool.category,
        'origin_cli': tool.origin_cli,
        'tagline': tool.tagline,
        'accent_color': tool.accent_color,
        'download_url': tool.download_url,
        'download_display': tool.download_display,
        'docs_url': tool.docs_url,
        'docs_display': tool.docs_display,
        'tutorial_url': tool.tutorial_url,
        'tutorial_display': tool.tutorial_display,
        'verify_command': tool.verify_command,
        'setup_time_minutes': tool.setup_time_minutes,
        'macos_verify': guides_map['macos'].verify_command if 'macos' in guides_map else tool.verify_command,
        'windows_verify': guides_map['windows'].verify_command if 'windows' in guides_map else tool.verify_command,
        'linux_verify': guides_map['linux'].verify_command if 'linux' in guides_map else tool.verify_command,
    }


def _get_visitor_stats() -> dict:
    total_visits = SiteVisitor.objects.aggregate(total=Sum('visit_count'))['total'] or 0
    return {
        'unique_visitors': SiteVisitor.objects.count(),
        'total_visits': total_visits,
        'by_device': {
            'desktop': SiteVisitor.objects.filter(device_type='desktop').count(),
            'mobile': SiteVisitor.objects.filter(device_type='mobile').count(),
            'tablet': SiteVisitor.objects.filter(device_type='tablet').count(),
        },
    }


def _serialize_requests_payload() -> dict:
    pending = ToolRequest.objects.filter(status='pending').select_related('created_tool').order_by('-created_at')
    recent = (
        ToolRequest.objects.exclude(status='pending')
        .select_related('created_tool')
        .order_by('-reviewed_at', '-created_at')[:12]
    )
    items = []
    for req in list(pending) + list(recent):
        items.append(
            {
                'id': req.id,
                'query_name': req.query_name,
                'slug': req.slug,
                'requester_note': req.requester_note,
                'requester_name': req.requester_name,
                'requester_email': req.requester_email,
                'status': req.status,
                'rejection_reason': req.rejection_reason,
                'created_tool_slug': req.created_tool.slug if req.created_tool else None,
                'created_tool_name': req.created_tool.name if req.created_tool else None,
                'created_at': req.created_at.isoformat(),
                'reviewed_at': req.reviewed_at.isoformat() if req.reviewed_at else None,
            }
        )
    return {
        'requests': items,
        'pending_count': pending.count(),
        'visitor_stats': _get_visitor_stats(),
    }


def _serialize_tray(token: str) -> list[dict]:
    if not token:
        return []
    items = TrayItem.objects.filter(tray_token=token).select_related('tool').prefetch_related(
        'tool__os_guides'
    )
    payload = []
    for item in items:
        guides = {
            g.os_name: {
                'verify_command': g.verify_command,
                'expected_output': g.expected_output,
            }
            for g in item.tool.os_guides.all()
        }
        payload.append(
            {
                'slug': item.tool.slug,
                'monogram': item.tool.monogram,
                'name': item.tool.name,
                'accent_color': item.tool.accent_color,
                'download_url': item.tool.download_url,
                'verify_command': item.tool.verify_command,
                'installed': item.installed,
                'learned': item.learned,
                'verified': item.verified,
                'os_guides': guides,
            }
        )
    return payload


@require_safe
def home(request: HttpRequest) -> HttpResponse:
    active_os = _detect_os_from_request(request)
    query = request.GET.get('q', '').strip()
    active_category = request.GET.get('category', 'All').strip() or 'All'
    only_origin_cli = request.GET.get('origin', '') == '1'

    tools_qs = DeveloperTool.objects.prefetch_related('os_guides').all()
    if only_origin_cli:
        tools_qs = tools_qs.filter(origin_cli=True)
    if active_category != 'All':
        tools_qs = tools_qs.filter(category=active_category)
    if query:
        tools_qs = tools_qs.filter(
            Q(name__icontains=query)
            | Q(category__icontains=query)
            | Q(tagline__icontains=query)
            | Q(description__icontains=query)
            | Q(verify_command__icontains=query)
        )

    tools_list = []
    for tool in tools_qs:
        guides_map = {g.os_name: g for g in tool.os_guides.all()}
        active_guide = guides_map.get(active_os)
        tools_list.append(
            {
                'tool': tool,
                'guides_map': guides_map,
                'active_verify': active_guide.verify_command if active_guide else tool.verify_command,
                'macos_verify': guides_map['macos'].verify_command if 'macos' in guides_map else tool.verify_command,
                'windows_verify': guides_map['windows'].verify_command if 'windows' in guides_map else tool.verify_command,
                'linux_verify': guides_map['linux'].verify_command if 'linux' in guides_map else tool.verify_command,
            }
        )

    all_tools_count = DeveloperTool.objects.count()
    paths = LearningPath.objects.prefetch_related('path_items__tool').all()
    unique_visitors_count = SiteVisitor.objects.count()

    return render(
        request,
        'catalog/home.html',
        {
            'tools_list': tools_list,
            'all_tools_count': all_tools_count,
            'categories': CATEGORIES,
            'active_category': active_category,
            'active_os': active_os,
            'query': query,
            'only_origin_cli': only_origin_cli,
            'learning_paths': paths,
            'unique_visitors_count': unique_visitors_count,
        },
    )


@require_safe
def tool_detail(request: HttpRequest, slug: str) -> HttpResponse:
    tool = get_object_or_404(DeveloperTool.objects.prefetch_related('os_guides'), slug=slug)
    active_os = _detect_os_from_request(request)
    guides_by_os = {g.os_name: g for g in tool.os_guides.all()}
    related_paths = tool.learning_paths.prefetch_related('path_items__tool').all()
    unique_visitors_count = SiteVisitor.objects.count()

    return render(
        request,
        'catalog/tool_detail.html',
        {
            'tool': tool,
            'active_os': active_os,
            'guides_by_os': guides_by_os,
            'os_list': [
                ('macos', 'macOS', guides_by_os.get('macos')),
                ('windows', 'Windows', guides_by_os.get('windows')),
                ('linux', 'Linux', guides_by_os.get('linux')),
            ],
            'related_paths': related_paths,
            'unique_visitors_count': unique_visitors_count,
        },
    )


@require_safe
def api_tray_list(request: HttpRequest) -> JsonResponse:
    token = _get_tray_token(request)
    return JsonResponse({'items': _serialize_tray(token)})


@csrf_exempt
@require_POST
def api_tray_toggle(request: HttpRequest) -> JsonResponse:
    token = _get_tray_token(request)
    if not token:
        return JsonResponse({'error': 'Invalid tray token'}, status=400)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)

    slug = str(body.get('slug', '')).strip()
    tool = get_object_or_404(DeveloperTool, slug=slug)
    existing = TrayItem.objects.filter(tray_token=token, tool=tool).first()
    if existing:
        existing.delete()
        saved = False
    else:
        TrayItem.objects.create(tray_token=token, tool=tool)
        saved = True

    return JsonResponse({'saved': saved, 'items': _serialize_tray(token)})


@csrf_exempt
@require_POST
def api_tray_step(request: HttpRequest) -> JsonResponse:
    token = _get_tray_token(request)
    if not token:
        return JsonResponse({'error': 'Invalid tray token'}, status=400)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)

    slug = str(body.get('slug', '')).strip()
    step = str(body.get('step', '')).strip()
    if step not in VALID_STEPS:
        return JsonResponse({'error': 'Invalid checklist step'}, status=400)

    tool = get_object_or_404(DeveloperTool, slug=slug)
    item, _ = TrayItem.objects.get_or_create(tray_token=token, tool=tool)
    setattr(item, step, not getattr(item, step))
    item.save(update_fields=[step, 'updated_at'])

    return JsonResponse({'items': _serialize_tray(token)})


@csrf_exempt
@require_POST
def api_tray_batch(request: HttpRequest) -> JsonResponse:
    token = _get_tray_token(request)
    if not token:
        return JsonResponse({'error': 'Invalid tray token'}, status=400)
    try:
        body = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)

    slugs = body.get('slugs', [])
    if not isinstance(slugs, list):
        return JsonResponse({'error': 'slugs must be a list'}, status=400)

    tools = DeveloperTool.objects.filter(slug__in=[str(s) for s in slugs])
    for tool in tools:
        TrayItem.objects.get_or_create(tray_token=token, tool=tool)

    return JsonResponse({'items': _serialize_tray(token)})


@csrf_exempt
@require_POST
def api_tray_clear(request: HttpRequest) -> JsonResponse:
    token = _get_tray_token(request)
    if not token:
        return JsonResponse({'error': 'Invalid tray token'}, status=400)
    TrayItem.objects.filter(tray_token=token).delete()
    return JsonResponse({'items': []})


def _lookup_query_request_state(raw_name: str) -> dict:
    cleaned = re.sub(r'\s+', ' ', str(raw_name or '').strip())
    slug = slugify(cleaned)[:64]
    if len(cleaned) < 2 or len(cleaned) > 80 or not slug or not re.search(r'[a-zA-Z0-9]', cleaned):
        return {'state': 'invalid', 'message': ''}

    existing_tool = DeveloperTool.objects.filter(
        Q(slug=slug) | Q(name__iexact=cleaned)
    ).first()
    if existing_tool:
        return {
            'state': 'available',
            'status': 'already_exists',
            'message': f'{existing_tool.name} is already available on the Developer Café menu.',
            'tool': {
                'slug': existing_tool.slug,
                'name': existing_tool.name,
                'category': existing_tool.category,
            },
        }

    pending_req = ToolRequest.objects.filter(
        Q(slug=slug) | Q(query_name__iexact=cleaned),
        status='pending',
    ).first()
    if pending_req:
        return {
            'state': 'pending',
            'status': 'already_pending',
            'message': f'"{pending_req.query_name}" was already requested and is waiting for owner review.',
        }

    denied_req = ToolRequest.objects.filter(
        Q(slug=slug) | Q(query_name__iexact=cleaned),
        status='rejected',
    ).first()
    if denied_req:
        return {
            'state': 'denied',
            'status': 'already_denied',
            'message': f'"{denied_req.query_name}" was already requested, reviewed, and denied.',
        }

    return {'state': 'requestable', 'message': ''}


def _detect_device_and_browser(ua: str) -> tuple[str, str]:
    lower = ua.lower()
    if any(tok in lower for tok in ('ipad', 'tablet', 'playbook', 'silk')) or (
        'android' in lower and 'mobile' not in lower
    ):
        device_type = 'tablet'
    elif any(tok in lower for tok in ('mobi', 'iphone', 'ipod', 'android', 'blackberry', 'opera mini')):
        device_type = 'mobile'
    else:
        device_type = 'desktop'

    if 'edg/' in lower or 'edge/' in lower:
        browser = 'Edge'
    elif 'opr/' in lower or 'opera' in lower:
        browser = 'Opera'
    elif 'firefox/' in lower:
        browser = 'Firefox'
    elif 'chrome/' in lower or 'crios/' in lower:
        browser = 'Chrome'
    elif 'safari/' in lower:
        browser = 'Safari'
    else:
        browser = 'Other'
    return device_type, browser


@require_safe
def api_visitors_stats(request: HttpRequest) -> JsonResponse:
    return JsonResponse({'unique_visitors': SiteVisitor.objects.count()})


@csrf_exempt
@require_POST
def api_visitors_ping(request: HttpRequest) -> JsonResponse:
    raw_device_id = request.headers.get('X-Device-Id', '').strip()
    if not raw_device_id and request.body:
        try:
            body = json.loads(request.body.decode('utf-8'))
            if isinstance(body, dict):
                raw_device_id = str(body.get('device_id', '')).strip()
        except (ValueError, UnicodeDecodeError):
            raw_device_id = ''

    ua = request.META.get('HTTP_USER_AGENT', '')[:300]
    device_type, browser_family = _detect_device_and_browser(ua)

    if re.match(r'^[a-zA-Z0-9_-]{12,64}$', raw_device_id):
        digest = hashlib.sha256(raw_device_id.encode('utf-8')).hexdigest()[:48]
        visitor_key = f'dev_{digest}'
    else:
        forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR', '')
        client_ip = forwarded_for.split(',')[0].strip() if forwarded_for else request.META.get('REMOTE_ADDR', '')
        salt = os.environ.get('DEV_CAFE_INTERNAL_SECRET', 'dev_cafe_visitor_salt')
        digest = hashlib.sha256(f'{salt}:{client_ip}:{ua}'.encode('utf-8')).hexdigest()[:48]
        visitor_key = f'net_{digest}'

    with transaction.atomic():
        req = get_object_or_404(
            ToolRequest.objects.select_for_update(),
            id=req_id
        )

        if req.status != "pending":
            return JsonResponse(
                {"error": "Request already reviewed."},
                status=409
            )
        visitor, created = SiteVisitor.objects.get_or_create(
            visitor_key=visitor_key,
            defaults={
                'device_type': device_type,
                'browser_family': browser_family,
                'visit_count': 1,
            },
        )
        if not created:
            SiteVisitor.objects.filter(pk=visitor.pk).update(
                visit_count=F('visit_count') + 1,
                device_type=device_type,
                browser_family=browser_family,
                last_seen=timezone.now(),
            )

    return JsonResponse(
        {
            'unique_visitors': SiteVisitor.objects.count(),
            'is_new_visitor': created,
        }
    )


@require_safe
def api_requests_pending_count(request: HttpRequest) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Owner sign-in required.'}, status=403)
    return JsonResponse({'pending_count': ToolRequest.objects.filter(status='pending').count()})


@require_safe
def api_requests_check(request: HttpRequest) -> JsonResponse:
    raw_name = request.GET.get('q', '')
    lookup = _lookup_query_request_state(raw_name)
    return JsonResponse(lookup)



@csrf_exempt
@require_POST
def api_requests_create(request: HttpRequest) -> JsonResponse:
    internal_request = (
        request.path.startswith("/api/internal/")
        and _is_internal_authorized(request)
    )

    user = None if internal_request else verify_google_user(request)

    if not internal_request and user is None:
        return JsonResponse(
            {"error": "Please sign in with Google to request a tool."},
            status=401,
        )

    try:
        body = json.loads(request.body.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON payload"}, status=400)

    if not isinstance(body, dict):
        return JsonResponse({"error": "Invalid JSON payload"}, status=400)

    raw_name = re.sub(r"\s+", " ", str(body.get("query_name", "")).strip())
    note = re.sub(r"\s+", " ", str(body.get("requester_note", "")).strip())[:240]

    if internal_request:
        requester_uid = str(body.get("requester_uid", "")).strip()[:128]
        requester_email = str(body.get("requester_email", "")).strip()[:254]
        requester_name = str(body.get("requester_name", "")).strip()[:140]
    else:
        requester_uid = user["uid"][:128]
        requester_email = user["email"][:254]
        requester_name = user["name"][:140]

    if not requester_uid or not requester_email:
        return JsonResponse(
            {"error": "Verified Google sign-in is required to submit a request."},
            status=401,
        )

    lookup = _lookup_query_request_state(raw_name)

    if lookup["state"] == "invalid":
        return JsonResponse(
            {"error": "Please enter a valid tool or language name (2 to 80 characters)."},
            status=400,
        )

    if lookup["state"] in {"available", "pending", "denied"}:
        return JsonResponse(lookup)

    slug = slugify(raw_name)[:64]

    created = ToolRequest.objects.create(
        query_name=raw_name,
        slug=slug,
        requester_note=note,
        requester_uid=requester_uid,
        requester_email=requester_email,
        requester_name=requester_name or requester_email.split("@")[0],
        status="pending",
    )

    return JsonResponse(
        {
            "state": "pending",
            "status": "pending",
            "message": (
                f'"{created.query_name}" was sent for owner approval. '
                "Once accepted, it will appear on the menu."
            ),
            "request": {
                "id": created.id,
                "query_name": created.query_name,
                "slug": created.slug,
                "status": created.status,
            },
        },
        status=201,
    )


@csrf_exempt
@require_http_methods(['GET', 'POST'])
def api_internal_owner_credential(request: HttpRequest) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    if request.method == 'GET':
        cred = OwnerCredential.objects.first()
        if not cred:
            return JsonResponse({'claimed': False})
        return JsonResponse(
            {
                'claimed': True,
                'salt': cred.salt,
                'passcode_hash': cred.passcode_hash,
            }
        )

    try:
        body = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)

    salt = str(body.get('salt', '')).strip()
    passcode_hash = str(body.get('passcode_hash', '')).strip()
    if len(salt) < 16 or len(passcode_hash) < 32:
        return JsonResponse({'error': 'Invalid credential payload'}, status=400)

    with transaction.atomic():
        if OwnerCredential.objects.exists():
            return JsonResponse({'error': 'Owner passcode already claimed'}, status=409)
        OwnerCredential.objects.create(salt=salt, passcode_hash=passcode_hash)

    return JsonResponse({'claimed': True}, status=201)


@require_safe
def api_internal_requests_list(request: HttpRequest) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Forbidden'}, status=403)
    return JsonResponse(_serialize_requests_payload())


@require_safe
def api_internal_request_detail(request: HttpRequest, req_id: int) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Forbidden'}, status=403)
    req = get_object_or_404(ToolRequest, id=req_id)
    return JsonResponse(
        {
            'id': req.id,
            'query_name': req.query_name,
            'slug': req.slug,
            'requester_note': req.requester_note,
            'status': req.status,
        }
    )


@csrf_exempt
@require_POST
def api_internal_request_approve(request: HttpRequest, req_id: int) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    try:
        body = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid JSON payload'}, status=400)

    return _approve_tool_data(req_id, body.get('tool'))


def _approve_tool_data(req_id, tool_data):
    if not isinstance(tool_data, dict):
        return JsonResponse({'error': 'Missing tool payload'}, status=400)

    name = str(tool_data.get('name', '')).strip()[:120]
    slug = slugify(str(tool_data.get('slug', '') or name))[:64]
    category = str(tool_data.get('category', '')).strip()
    download_url = str(tool_data.get('download_url', '')).strip()
    docs_url = str(tool_data.get('docs_url', '')).strip()
    tutorial_url = str(tool_data.get('tutorial_url', '')).strip()

    if not name or not slug or category not in VALID_CATEGORIES:
        return JsonResponse({'error': 'Invalid tool metadata'}, status=400)
    if not (_is_safe_http_url(download_url) and _is_safe_http_url(docs_url) and _is_safe_http_url(tutorial_url)):
        return JsonResponse({'error': 'Unsafe or invalid tool URLs'}, status=400)

    accent_color = str(tool_data.get('accent_color', '#5B3420')).strip()
    if not re.match(r'^#[0-9a-fA-F]{6}$', accent_color):
        accent_color = '#5B3420'

    os_guides = tool_data.get('os_guides', [])
    if not isinstance(os_guides, list) or len(os_guides) == 0:
        return JsonResponse({'error': 'OS setup guides are required'}, status=400)

    with transaction.atomic():
        req = get_object_or_404(ToolRequest, id=req_id)
        existing_tool = DeveloperTool.objects.filter(
            Q(slug=slug) | Q(name__iexact=name)
        ).first()

        if existing_tool:
            tool = existing_tool
        else:
            max_order = DeveloperTool.objects.aggregate(m=Max('sort_order'))['m'] or 0
            tool = DeveloperTool.objects.create(
                slug=slug,
                monogram=str(tool_data.get('monogram', name[:2])).strip()[:4] or name[:2],
                name=name,
                category=category,
                origin_cli=False,
                tagline=str(tool_data.get('tagline', '')).strip()[:240] or f'{name} setup and docs.',
                description=str(tool_data.get('description', '')).strip()[:1200] or name,
                accent_color=accent_color,
                download_url=download_url,
                download_display=str(tool_data.get('download_display', '')).strip()[:120] or download_url,
                docs_url=docs_url,
                docs_display=str(tool_data.get('docs_display', '')).strip()[:120] or docs_url,
                tutorial_url=tutorial_url,
                tutorial_display=str(tool_data.get('tutorial_display', '')).strip()[:120] or tutorial_url,
                verify_command=str(tool_data.get('verify_command', '')).strip()[:120] or f'{slug} --version',
                expected_output=str(tool_data.get('expected_output', '')).strip()[:120] or f'{name} installed',
                setup_time_minutes=max(1, min(60, int(tool_data.get('setup_time_minutes') or 5))),
                common_pitfalls=[
                    str(p).strip()[:240]
                    for p in (tool_data.get('common_pitfalls') or [])
                    if str(p).strip()
                ][:4],
                sort_order=max_order + 1,
            )

            seen_os = set()
            for g in os_guides:
                if not isinstance(g, dict):
                    continue
                os_name = str(g.get('os_name', '')).strip().lower()
                if os_name not in VALID_OS or os_name in seen_os:
                    continue
                seen_os.add(os_name)
                OsSetupGuide.objects.create(
                    tool=tool,
                    os_name=os_name,
                    method=str(g.get('method', '')).strip()[:160] or f'{os_name} install',
                    install_command=str(g.get('install_command', '')).strip()[:400],
                    steps=[str(s).strip()[:280] for s in (g.get('steps') or []) if str(s).strip()][:5],
                    verify_command=str(g.get('verify_command', '')).strip()[:160] or tool.verify_command,
                    expected_output=str(g.get('expected_output', '')).strip()[:160] or tool.expected_output,
                )

        req.status = 'approved'
        req.created_tool = tool
        req.reviewed_at = timezone.now()
        req.save(update_fields=['status', 'created_tool', 'reviewed_at'])

        # Auto-approve any other duplicate pending requests for the same slug
        ToolRequest.objects.filter(slug=req.slug, status='pending').exclude(id=req.id).update(
            status='approved',
            created_tool=tool,
            reviewed_at=timezone.now(),
        )

    tool = DeveloperTool.objects.prefetch_related('os_guides').get(id=tool.id)
    payload = _serialize_requests_payload()
    payload['tool'] = _serialize_tool_card(tool)
    return JsonResponse(payload, status=201)


@csrf_exempt
@require_POST
def api_internal_request_decline(request: HttpRequest, req_id: int) -> JsonResponse:
    if not _is_internal_authorized(request):
        return JsonResponse({'error': 'Forbidden'}, status=403)

    reason = ''
    if request.body:
        try:
            body = json.loads(request.body.decode('utf-8'))
            reason = str(body.get('reason', '')).strip()[:240]
        except (ValueError, UnicodeDecodeError):
            pass

    req = get_object_or_404(ToolRequest, id=req_id)
    req.status = 'rejected'
    req.rejection_reason = reason or 'Declined by site owner.'
    req.reviewed_at = timezone.now()
    req.save(update_fields=['status', 'rejection_reason', 'reviewed_at'])

    return JsonResponse(_serialize_requests_payload())


@require_safe
@never_cache
def api_admin_requests(request: HttpRequest) -> JsonResponse:
    user = verify_google_user(request)

    if user is None:
        return JsonResponse(
            {"error": "Please sign in with Google."},
            status=401,
        )

    if not user["is_owner"]:
        return JsonResponse(
            {"error": "Only the owner can access requests."},
            status=403,
        )

    return JsonResponse(_serialize_requests_payload())


@csrf_exempt
@require_POST
def api_admin_request_accept(request, req_id):
    from .tool_ai import generate_tool, ToolAIError

    user = verify_google_user(request)

    if not user:
        return JsonResponse(
            {"error": "Please sign in."},
            status=401
        )

    if not user["is_owner"]:
        return JsonResponse(
            {"error": "Owner access required."},
            status=403
        )

    req = get_object_or_404(ToolRequest, id=req_id)

    if req.status != "pending":
        return JsonResponse(
            {"error": "Request already reviewed."},
            status=409
        )

    try:
        tool = generate_tool(
            req.query_name,
            req.requester_note
        )

        return _approve_tool_data(req_id, tool)

    except ToolAIError as exc:
        return JsonResponse(
            {"error": str(exc)},
            status=502
        )


@csrf_exempt
@require_POST
def api_admin_request_decline(request, req_id):
    user = verify_google_user(request)

    if not user:
        return JsonResponse(
            {"error": "Please sign in."},
            status=401
        )

    if not user["is_owner"]:
        return JsonResponse(
            {"error": "Owner access required."},
            status=403
        )

    updated = ToolRequest.objects.filter(
        id=req_id,
        status="pending"
    ).update(
        status="rejected",
        rejection_reason="Declined by site owner.",
        reviewed_at=timezone.now()
    )

    if not updated:
        return JsonResponse(
            {"error": "Request missing or already reviewed."},
            status=409
        )

    return JsonResponse(_serialize_requests_payload())
