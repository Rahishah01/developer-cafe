import json
import os
from unittest.mock import patch

from django.core.management import call_command
from django.test import Client, TestCase
from django.urls import reverse

from .models import DeveloperTool, LearningPath, OsSetupGuide, OwnerCredential, SiteVisitor, ToolRequest, TrayItem


class CatalogViewsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_catalog')

    def setUp(self):
        self.client = Client()

    def test_home_renders_seeded_tools_and_hides_owner_ui(self):
        ToolRequest.objects.create(
            query_name='Rust',
            slug='rust',
            requester_uid='u-1',
            requester_email='student@example.com',
            requester_name='Student User',
            status='pending',
        )
        response = self.client.get(reverse('catalog:home'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Developer Café')
        self.assertContains(response, 'Find it. <em>Install it.</em> Learn it.')
        self.assertContains(response, 'Python')
        self.assertContains(response, 'Django')
        self.assertContains(response, 'unique visitors &amp; devices served')
        # Owner review controls must remain hidden from public template output
        self.assertContains(response, 'data-owner-only')
        self.assertNotContains(response, 'student@example.com')
        self.assertEqual(DeveloperTool.objects.count(), 12)
        self.assertEqual(LearningPath.objects.count(), 4)

    def test_tool_detail_page_renders_os_guides(self):
        response = self.client.get(reverse('catalog:tool_detail', kwargs={'slug': 'python'}))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'python3 --version')
        self.assertContains(response, 'winget install Python.Python.3.13')

    def test_tray_api_toggle_and_step_lifecycle(self):
        headers = {'HTTP_X_TRAY_TOKEN': 'test_tray_123456'}
        toggle_resp = self.client.post(
            reverse('catalog:api_tray_toggle'),
            data=json.dumps({'slug': 'python'}),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(toggle_resp.status_code, 200)
        self.assertTrue(toggle_resp.json()['saved'])
        self.assertEqual(TrayItem.objects.filter(tray_token='test_tray_123456').count(), 1)

        step_resp = self.client.post(
            reverse('catalog:api_tray_step'),
            data=json.dumps({'slug': 'python', 'step': 'verified'}),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(step_resp.status_code, 200)
        self.assertTrue(step_resp.json()['items'][0]['verified'])

    def test_visitor_ping_deduplicates_same_device_and_counts_distinct_devices(self):
        resp1 = self.client.post(
            reverse('catalog:api_visitors_ping'),
            data=json.dumps({'device_id': 'dev_laptop_alpha_12345'}),
            content_type='application/json',
            HTTP_USER_AGENT='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36',
        )
        self.assertEqual(resp1.status_code, 200)
        self.assertEqual(resp1.json()['unique_visitors'], 1)
        self.assertTrue(resp1.json()['is_new_visitor'])

        # Repeat visit from the same device increments visit_count without inflating unique count
        resp1_again = self.client.post(
            reverse('catalog:api_visitors_ping'),
            data=json.dumps({'device_id': 'dev_laptop_alpha_12345'}),
            content_type='application/json',
            HTTP_USER_AGENT='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0 Safari/537.36',
        )
        self.assertEqual(resp1_again.status_code, 200)
        self.assertEqual(resp1_again.json()['unique_visitors'], 1)
        self.assertFalse(resp1_again.json()['is_new_visitor'])

        # Second distinct device (mobile phone) increments unique visitors count
        resp2 = self.client.post(
            reverse('catalog:api_visitors_ping'),
            data=json.dumps({'device_id': 'dev_phone_beta_67890'}),
            content_type='application/json',
            HTTP_USER_AGENT='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1',
        )
        self.assertEqual(resp2.status_code, 200)
        self.assertEqual(resp2.json()['unique_visitors'], 2)
        self.assertTrue(resp2.json()['is_new_visitor'])

        self.assertEqual(SiteVisitor.objects.filter(device_type='desktop').count(), 1)
        self.assertEqual(SiteVisitor.objects.filter(device_type='mobile').count(), 1)
        self.assertEqual(SiteVisitor.objects.first().visit_count, 1)

        stats_resp = self.client.get(reverse('catalog:api_visitors_stats'))
        self.assertEqual(stats_resp.status_code, 200)
        self.assertEqual(stats_resp.json()['unique_visitors'], 2)

    def test_tool_request_requires_verified_signin_and_blocks_duplicates(self):
        check_before = self.client.get(reverse('catalog:api_requests_check'), {'q': 'Rust'})
        self.assertEqual(check_before.status_code, 200)
        self.assertEqual(check_before.json()['state'], 'requestable')

        # Unauthenticated direct call is rejected
        unauth = self.client.post(
            reverse('catalog:api_requests_create'),
            data=json.dumps({'query_name': 'Rust'}),
            content_type='application/json',
        )
        self.assertEqual(unauth.status_code, 401)

        # Public pending-count endpoint is blocked
        pending_public = self.client.get(reverse('catalog:api_requests_pending_count'))
        self.assertEqual(pending_public.status_code, 403)

        with patch.dict(os.environ, {'DEV_CAFE_INTERNAL_SECRET': 'test-internal-secret-123'}):
            headers = {'HTTP_X_INTERNAL_SECRET': 'test-internal-secret-123'}
            resp = self.client.post(
                reverse('catalog:api_internal_requests_create'),
                data=json.dumps({
                    'query_name': 'Rust',
                    'requester_uid': 'firebase-uid-123',
                    'requester_email': 'alex@example.com',
                    'requester_name': 'Alex Rivera',
                }),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(resp.status_code, 201)
            self.assertEqual(resp.json()['status'], 'pending')
            created = ToolRequest.objects.get(slug='rust', status='pending')
            self.assertEqual(created.requester_email, 'alex@example.com')
            self.assertEqual(created.requester_name, 'Alex Rivera')

            check_pending = self.client.get(reverse('catalog:api_requests_check'), {'q': 'Rust'})
            self.assertEqual(check_pending.json()['state'], 'pending')

            # Duplicate pending request returns already_pending without creating a second row
            dup_resp = self.client.post(
                reverse('catalog:api_internal_requests_create'),
                data=json.dumps({
                    'query_name': 'Rust',
                    'requester_uid': 'firebase-uid-999',
                    'requester_email': 'other@example.com',
                    'requester_name': 'Other User',
                }),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(dup_resp.status_code, 200)
            self.assertEqual(dup_resp.json()['status'], 'already_pending')
            self.assertEqual(ToolRequest.objects.filter(slug='rust').count(), 1)

            # Owner internal list exposes requester info and visitor stats
            list_resp = self.client.get(reverse('catalog:api_internal_requests_list'), **headers)
            self.assertEqual(list_resp.status_code, 200)
            self.assertEqual(list_resp.json()['requests'][0]['requester_email'], 'alex@example.com')
            self.assertIn('visitor_stats', list_resp.json())

            # Already existing tool returns already_exists / available
            check_existing = self.client.get(reverse('catalog:api_requests_check'), {'q': 'Python'})
            self.assertEqual(check_existing.json()['state'], 'available')
            existing_resp = self.client.post(
                reverse('catalog:api_internal_requests_create'),
                data=json.dumps({
                    'query_name': 'Python',
                    'requester_uid': 'firebase-uid-123',
                    'requester_email': 'alex@example.com',
                    'requester_name': 'Alex Rivera',
                }),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(existing_resp.status_code, 200)
            self.assertEqual(existing_resp.json()['status'], 'already_exists')

    def test_internal_endpoints_require_secret(self):
        with patch.dict(os.environ, {'DEV_CAFE_INTERNAL_SECRET': 'super-secret-internal-key'}):
            unauth = self.client.get(reverse('catalog:api_internal_requests_list'))
            self.assertEqual(unauth.status_code, 403)

            wrong = self.client.get(
                reverse('catalog:api_internal_requests_list'),
                HTTP_X_INTERNAL_SECRET='wrong',
            )
            self.assertEqual(wrong.status_code, 403)

    def test_internal_approve_and_decline_lifecycle(self):
        rust_req = ToolRequest.objects.create(
            query_name='Rust',
            slug='rust',
            requester_uid='uid-1',
            requester_email='dev@example.com',
            requester_name='Dev Guest',
            status='pending',
        )
        bad_req = ToolRequest.objects.create(
            query_name='SpamThing',
            slug='spamthing',
            requester_uid='uid-2',
            requester_email='spam@example.com',
            requester_name='Spam Guest',
            status='pending',
        )

        with patch.dict(os.environ, {'DEV_CAFE_INTERNAL_SECRET': 'test-internal-secret-123'}):
            headers = {'HTTP_X_INTERNAL_SECRET': 'test-internal-secret-123'}

            approve_payload = {
                'tool': {
                    'name': 'Rust',
                    'slug': 'rust',
                    'monogram': 'Rs',
                    'category': 'Programming Languages',
                    'tagline': 'Systems programming language focused on safety and speed.',
                    'description': 'Rust empowers developers to build reliable and efficient software.',
                    'accent_color': '#7B341E',
                    'download_url': 'https://www.rust-lang.org/tools/install',
                    'download_display': 'rust-lang.org/tools/install',
                    'docs_url': 'https://doc.rust-lang.org/',
                    'docs_display': 'doc.rust-lang.org',
                    'tutorial_url': 'https://doc.rust-lang.org/book/',
                    'tutorial_display': 'doc.rust-lang.org/book',
                    'verify_command': 'rustc --version',
                    'expected_output': 'rustc 1.84.0',
                    'setup_time_minutes': 6,
                    'common_pitfalls': ['Restart your shell after running rustup-init.'],
                    'os_guides': [
                        {
                            'os_name': 'macos',
                            'method': 'rustup installer',
                            'install_command': "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh",
                            'steps': ['Run the curl command in Terminal.', 'Verify with rustc --version.'],
                            'verify_command': 'rustc --version',
                            'expected_output': 'rustc 1.84.0',
                        },
                        {
                            'os_name': 'windows',
                            'method': 'rustup-init.exe',
                            'install_command': 'winget install Rustlang.Rustup',
                            'steps': ['Install with winget.', 'Restart terminal.'],
                            'verify_command': 'rustc --version',
                            'expected_output': 'rustc 1.84.0',
                        },
                        {
                            'os_name': 'linux',
                            'method': 'rustup shell script',
                            'install_command': "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh",
                            'steps': ['Run rustup installer.', 'Source ~/.cargo/env.'],
                            'verify_command': 'rustc --version',
                            'expected_output': 'rustc 1.84.0',
                        },
                    ],
                }
            }
            approve_resp = self.client.post(
                reverse('catalog:api_internal_request_approve', kwargs={'req_id': rust_req.id}),
                data=json.dumps(approve_payload),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(approve_resp.status_code, 201)
            self.assertEqual(approve_resp.json()['tool']['slug'], 'rust')
            self.assertTrue(DeveloperTool.objects.filter(slug='rust').exists())
            self.assertEqual(OsSetupGuide.objects.filter(tool__slug='rust').count(), 3)

            # Verify Rust is now searchable, available via check, and detail page loads
            check_approved = self.client.get(reverse('catalog:api_requests_check'), {'q': 'Rust'})
            self.assertEqual(check_approved.json()['state'], 'available')
            search_resp = self.client.get(reverse('catalog:home'), {'q': 'Rust'})
            self.assertContains(search_resp, 'Rust')
            detail_resp = self.client.get(reverse('catalog:tool_detail', kwargs={'slug': 'rust'}))
            self.assertEqual(detail_resp.status_code, 200)
            self.assertContains(detail_resp, 'rustc --version')

            # Decline does NOT add tool and blocks re-requests as reviewed & denied
            decline_resp = self.client.post(
                reverse('catalog:api_internal_request_decline', kwargs={'req_id': bad_req.id}),
                data=json.dumps({'reason': 'Not a valid tool'}),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(decline_resp.status_code, 200)
            bad_req.refresh_from_db()
            self.assertEqual(bad_req.status, 'rejected')
            self.assertFalse(DeveloperTool.objects.filter(slug='spamthing').exists())

            check_denied = self.client.get(reverse('catalog:api_requests_check'), {'q': 'SpamThing'})
            self.assertEqual(check_denied.json()['state'], 'denied')
            re_req_denied = self.client.post(
                reverse('catalog:api_internal_requests_create'),
                data=json.dumps({
                    'query_name': 'SpamThing',
                    'requester_uid': 'uid-3',
                    'requester_email': 'another@example.com',
                    'requester_name': 'Another Guest',
                }),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(re_req_denied.status_code, 200)
            self.assertEqual(re_req_denied.json()['status'], 'already_denied')
            self.assertEqual(ToolRequest.objects.filter(slug='spamthing').count(), 1)

            # Claiming OwnerCredential works once then returns 409
            claim1 = self.client.post(
                reverse('catalog:api_internal_owner_credential'),
                data=json.dumps({'salt': 'a' * 32, 'passcode_hash': 'b' * 128}),
                content_type='application/json',
                **headers,
            )
            self.assertEqual(claim1.status_code, 201)
            self.assertEqual(OwnerCredential.objects.count(), 1)
