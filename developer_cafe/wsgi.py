"""
WSGI config for Developer Café project.
"""
import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'developer_cafe.settings')
application = get_wsgi_application()
