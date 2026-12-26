from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

User = get_user_model()


class AuthTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()
        self.password = "StrongPass99!"
        self.user_data = {
            "email": "test@example.com",
            "password": self.password,
            "first_name": "Test",
            "last_name": "User",
        }

    def test_csrf_cookie_endpoint(self) -> None:
        response = self.client.get("/api/accounts/csrf/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("csrftoken", response.cookies)

    def test_register_creates_session(self) -> None:
        response = self.client.post("/api/accounts/register/", self.user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["email"], "test@example.com")
        self.assertEqual(User.objects.count(), 1)

    def test_register_rejects_common_password(self) -> None:
        bad_payload = {**self.user_data, "password": "password123"}
        response = self.client.post("/api/accounts/register/", bad_payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_me_requires_auth(self) -> None:
        response = self.client.get("/api/accounts/me/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_login_me_and_csrf_protected_logout(self) -> None:
        User.objects.create_user(email="test@example.com", password=self.password)
        csrf_client = APIClient(enforce_csrf_checks=True)

        csrf_res = csrf_client.get("/api/accounts/csrf/")
        csrf_token = csrf_res.cookies["csrftoken"].value

        login_res = csrf_client.post(
            "/api/accounts/login/",
            {"email": "test@example.com", "password": self.password},
            headers={"X-CSRFToken": csrf_token},
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        rotated_csrf = login_res.cookies["csrftoken"].value

        me_res = csrf_client.get("/api/accounts/me/")
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["email"], "test@example.com")

        # Without CSRF token, POST logout is rejected with 403
        blocked_logout = csrf_client.post("/api/accounts/logout/")
        self.assertEqual(blocked_logout.status_code, status.HTTP_403_FORBIDDEN)

        # With rotated CSRF token, POST logout succeeds
        logout_res = csrf_client.post(
            "/api/accounts/logout/",
            headers={"X-CSRFToken": rotated_csrf},
        )
        self.assertEqual(logout_res.status_code, status.HTTP_204_NO_CONTENT)
