from django.db import models


class DeveloperTool(models.Model):
    CATEGORY_CHOICES = [
        ('Programming Languages', 'Programming Languages'),
        ('Version Control', 'Version Control'),
        ('Code Editors', 'Code Editors'),
        ('Runtimes & Containers', 'Runtimes & Containers'),
        ('Package Managers', 'Package Managers'),
        ('Databases', 'Databases'),
    ]

    slug = models.SlugField(unique=True, max_length=64)
    monogram = models.CharField(max_length=4)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=64, choices=CATEGORY_CHOICES)
    origin_cli = models.BooleanField(default=False)
    tagline = models.CharField(max_length=240)
    description = models.TextField()
    accent_color = models.CharField(max_length=32, default='#14382B')
    download_url = models.URLField()
    download_display = models.CharField(max_length=120)
    docs_url = models.URLField()
    docs_display = models.CharField(max_length=120)
    tutorial_url = models.URLField()
    tutorial_display = models.CharField(max_length=120)
    verify_command = models.CharField(max_length=120)
    expected_output = models.CharField(max_length=120)
    setup_time_minutes = models.PositiveSmallIntegerField(default=5)
    common_pitfalls = models.JSONField(default=list)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'name']

    def __str__(self) -> str:
        return self.name


class OsSetupGuide(models.Model):
    OS_CHOICES = [
        ('macos', 'macOS'),
        ('windows', 'Windows'),
        ('linux', 'Linux'),
    ]

    tool = models.ForeignKey(
        DeveloperTool,
        on_delete=models.CASCADE,
        related_name='os_guides',
    )
    os_name = models.CharField(max_length=16, choices=OS_CHOICES)
    method = models.CharField(max_length=160)
    install_command = models.TextField(blank=True)
    steps = models.JSONField(default=list)
    verify_command = models.CharField(max_length=160)
    expected_output = models.CharField(max_length=160)

    class Meta:
        unique_together = ('tool', 'os_name')
        ordering = ['os_name']

    def __str__(self) -> str:
        return f'{self.tool.name} ({self.get_os_name_display()})'


class LearningPath(models.Model):
    slug = models.SlugField(unique=True, max_length=64)
    title = models.CharField(max_length=140)
    audience = models.CharField(max_length=140)
    duration_label = models.CharField(max_length=64)
    description = models.TextField()
    tools = models.ManyToManyField(
        DeveloperTool,
        through='LearningPathItem',
        related_name='learning_paths',
    )
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'title']

    def __str__(self) -> str:
        return self.title

    def ordered_tools(self):
        return [item.tool for item in self.path_items.select_related('tool').order_by('position')]


class LearningPathItem(models.Model):
    learning_path = models.ForeignKey(
        LearningPath,
        on_delete=models.CASCADE,
        related_name='path_items',
    )
    tool = models.ForeignKey(DeveloperTool, on_delete=models.CASCADE)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['position']
        unique_together = ('learning_path', 'tool')


class TrayItem(models.Model):
    tray_token = models.CharField(max_length=64, db_index=True)
    tool = models.ForeignKey(DeveloperTool, on_delete=models.CASCADE)
    installed = models.BooleanField(default=False)
    learned = models.BooleanField(default=False)
    verified = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('tray_token', 'tool')
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.tray_token[:8]} - {self.tool.name}'


class ToolRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Declined'),
    ]

    query_name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=64, db_index=True)
    requester_note = models.CharField(max_length=240, blank=True)
    requester_uid = models.CharField(max_length=128, blank=True, db_index=True)
    requester_email = models.EmailField(blank=True)
    requester_name = models.CharField(max_length=140, blank=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='pending', db_index=True)
    rejection_reason = models.CharField(max_length=240, blank=True)
    created_tool = models.ForeignKey(
        DeveloperTool,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='origin_requests',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self) -> str:
        return f'{self.query_name} ({self.get_status_display()})'


class SiteVisitor(models.Model):
    DEVICE_CHOICES = [
        ('desktop', 'Desktop'),
        ('mobile', 'Mobile'),
        ('tablet', 'Tablet'),
    ]

    visitor_key = models.CharField(max_length=64, unique=True)
    device_type = models.CharField(max_length=16, choices=DEVICE_CHOICES, default='desktop')
    browser_family = models.CharField(max_length=40, blank=True)
    visit_count = models.PositiveIntegerField(default=1)
    first_seen = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_seen']

    def __str__(self) -> str:
        return f'{self.visitor_key[:12]} ({self.device_type})'


class OwnerCredential(models.Model):
    passcode_hash = models.CharField(max_length=256)
    salt = models.CharField(max_length=64)
    claimed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self) -> str:
        return f'OwnerCredential #{self.id}'


