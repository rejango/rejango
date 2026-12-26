from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient


class CoreEndpointTests(TestCase):
    def setUp(self) -> None:
        self.client = APIClient()

    def test_health_check(self) -> None:
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"status": "ok"})

    def test_openapi_schema(self) -> None:
        response = self.client.get("/api/schema/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
