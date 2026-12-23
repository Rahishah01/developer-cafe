from django.contrib import admin
from .models import DeveloperTool, LearningPath, LearningPathItem, OsSetupGuide, SiteVisitor, ToolRequest, TrayItem


class OsSetupGuideInline(admin.StackedInline):
    model = OsSetupGuide
    extra = 0


class LearningPathItemInline(admin.TabularInline):
    model = LearningPathItem
    extra = 1


@admin.register(DeveloperTool)
class DeveloperToolAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'origin_cli', 'verify_command', 'setup_time_minutes')
    list_filter = ('category', 'origin_cli')
    search_fields = ('name', 'tagline', 'verify_command')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [OsSetupGuideInline]


@admin.register(LearningPath)
class LearningPathAdmin(admin.ModelAdmin):
    list_display = ('title', 'audience', 'duration_label', 'sort_order')
    prepopulated_fields = {'slug': ('title',)}
    inlines = [LearningPathItemInline]


@admin.register(TrayItem)
class TrayItemAdmin(admin.ModelAdmin):
    list_display = ('tray_token', 'tool', 'installed', 'learned', 'verified', 'updated_at')
    list_filter = ('installed', 'learned', 'verified')


@admin.register(ToolRequest)
class ToolRequestAdmin(admin.ModelAdmin):
    list_display = ('query_name', 'slug', 'requester_email', 'status', 'created_tool', 'created_at', 'reviewed_at')
    list_filter = ('status',)
    search_fields = ('query_name', 'slug', 'requester_email', 'requester_name', 'requester_note')


@admin.register(SiteVisitor)
class SiteVisitorAdmin(admin.ModelAdmin):
    list_display = ('visitor_key', 'device_type', 'browser_family', 'visit_count', 'first_seen', 'last_seen')
    list_filter = ('device_type', 'browser_family')


