from rest_framework import permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckSerializer(serializers.Serializer):
    status = serializers.CharField()


class HealthCheckView(APIView):
    permission_classes = (permissions.AllowAny,)
    authentication_classes = ()
    serializer_class = HealthCheckSerializer

    def get(self, request):
        return Response({"status": "ok"})
