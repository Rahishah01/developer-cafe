from django.urls import path
from . import views
from . import firebase_auth

app_name = 'catalog'

urlpatterns = [
    path('', views.home, name='home'),
    path('tools/<slug:slug>/', views.tool_detail, name='tool_detail'),
    path('api/tray/', views.api_tray_list, name='api_tray_list'),
    path('api/tray/toggle/', views.api_tray_toggle, name='api_tray_toggle'),
    path('api/tray/step/', views.api_tray_step, name='api_tray_step'),
    path('api/tray/batch/', views.api_tray_batch, name='api_tray_batch'),
    path('api/tray/clear/', views.api_tray_clear, name='api_tray_clear'),
    path('api/visitors/ping/', views.api_visitors_ping, name='api_visitors_ping'),
    path('api/visitors/stats/', views.api_visitors_stats, name='api_visitors_stats'),
    path('api/requests/', views.api_requests_create, name='api_requests_create'),
    path('api/requests/check/', views.api_requests_check, name='api_requests_check'),
    path('api/requests/pending-count/', views.api_requests_pending_count, name='api_requests_pending_count'),
    path('api/internal/owner-credential/', views.api_internal_owner_credential, name='api_internal_owner_credential'),
    path('api/internal/requests/', views.api_internal_requests_list, name='api_internal_requests_list'),
    path('api/internal/requests/create/', views.api_requests_create, name='api_internal_requests_create'),
    path('api/internal/requests/<int:req_id>/', views.api_internal_request_detail, name='api_internal_request_detail'),
    path('api/internal/requests/<int:req_id>/approve/', views.api_internal_request_approve, name='api_internal_request_approve'),
    path('api/internal/requests/<int:req_id>/decline/', views.api_internal_request_decline, name='api_internal_request_decline'),
    path('firebase-applet-config.json', firebase_auth.firebase_config, name='firebase_config', ),
    path('api/auth/session/', firebase_auth.auth_session, name='auth_session', ),
    path('api/admin/requests/', views.api_admin_requests, name='api_admin_requests', ),
    path("api/admin/requests/<int:req_id>/accept/", views.api_admin_request_accept, ),
    path("api/admin/requests/<int:req_id>/decline/", views.api_admin_request_decline, ),
]

