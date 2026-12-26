from django.conf import settings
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

    def test_register_sets_httponly_cookie_and_returns_access(self) -> None:
        response = self.client.post("/api/accounts/register/", self.user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        cookie = response.cookies.get(settings.JWT_REFRESH_COOKIE_NAME)
        self.assertIsNotNone(cookie)
        self.assertTrue(cookie["httponly"])
        self.assertEqual(User.objects.count(), 1)

    def test_register_rejects_common_password(self) -> None:
        bad_payload = {**self.user_data, "password": "password123"}
        response = self.client.post("/api/accounts/register/", bad_payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)

    def test_login_and_cookie_refresh_rotation(self) -> None:
        User.objects.create_user(email="test@example.com", password=self.password)
        login_res = self.client.post(
            "/api/accounts/login/",
            {"email": "test@example.com", "password": self.password},
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_res.data)
        first_refresh = login_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value
        self.assertTrue(first_refresh)

        refresh_res = self.client.post("/api/accounts/token/refresh/")
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)
        rotated_refresh = refresh_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value
        self.assertNotEqual(first_refresh, rotated_refresh)

    def test_me_requires_auth(self) -> None:
        response = self.client.get("/api/accounts/me/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_and_updates_user(self) -> None:
        user = User.objects.create_user(email="test@example.com", password=self.password)
        self.client.force_authenticate(user=user)
        response = self.client.get("/api/accounts/me/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "test@example.com")

        patch_res = self.client.patch("/api/accounts/me/", {"first_name": "Updated"})
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["first_name"], "Updated")

    def test_logout_blacklists_refresh_cookie(self) -> None:
        User.objects.create_user(email="test@example.com", password=self.password)
        self.client.post(
            "/api/accounts/login/",
            {"email": "test@example.com", "password": self.password},
        )
        logout_res = self.client.post("/api/accounts/logout/")
        self.assertEqual(logout_res.status_code, status.HTTP_204_NO_CONTENT)

        # Subsequent refresh must fail with 401
        refresh_res = self.client.post("/api/accounts/token/refresh/")
        self.assertEqual(refresh_res.status_code, status.HTTP_401_UNAUTHORIZED)
