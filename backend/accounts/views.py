from datetime import datetime, timezone

from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone as django_timezone
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import LoginSerializer, PasswordResetRequestSerializer, UserSerializer

User = get_user_model()


def _refresh_expiration(refresh: RefreshToken) -> datetime:
    return datetime.fromtimestamp(refresh["exp"], tz=timezone.utc)


def _refresh_max_age(refresh: RefreshToken) -> int:
    expires_at = _refresh_expiration(refresh)
    seconds = int((expires_at - django_timezone.now()).total_seconds())
    return max(seconds, 0)


def _build_refresh_token(user, *, remember_me: bool, session_expires_at: int | None = None) -> RefreshToken:
    now = django_timezone.now()
    refresh = RefreshToken.for_user(user)
    refresh["remember_me"] = remember_me

    max_expiration = (
        datetime.fromtimestamp(session_expires_at, tz=timezone.utc)
        if session_expires_at
        else now + (settings.JWT_REFRESH_PERSISTENT_LIFETIME if remember_me else settings.JWT_REFRESH_IDLE_LIFETIME)
    )
    idle_expiration = now + settings.JWT_REFRESH_IDLE_LIFETIME
    refresh["session_expires_at"] = int(max_expiration.timestamp())
    refresh.set_exp(lifetime=min(idle_expiration, max_expiration) - now)

    return refresh


def _set_refresh_cookie(response: Response, refresh: RefreshToken) -> None:
    response.set_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        str(refresh),
        max_age=_refresh_max_age(refresh),
        path=settings.JWT_REFRESH_COOKIE_PATH,
        secure=settings.JWT_REFRESH_COOKIE_SECURE,
        httponly=True,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )


def _delete_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        path=settings.JWT_REFRESH_COOKIE_PATH,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )


class LoginView(APIView):
    permission_classes = (permissions.AllowAny,)

    @extend_schema(
        request=LoginSerializer,
        responses={200: OpenApiResponse(description="Access token and authenticated user.")},
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        remember_me = serializer.validated_data["remember_me"]
        refresh = _build_refresh_token(user, remember_me=remember_me)
        access = refresh.access_token

        response = Response(
            {
                "access": str(access),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh)
        return response


class RefreshView(APIView):
    permission_classes = (permissions.AllowAny,)

    @extend_schema(
        request=None,
        responses={200: OpenApiResponse(description="New access token. Refresh token is rotated in HttpOnly cookie.")},
    )
    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            return Response({"detail": "Refresh-сессия не найдена."}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            incoming_refresh = RefreshToken(raw_refresh)
            incoming_refresh.check_blacklist()
            user_id = incoming_refresh["user_id"]
            remember_me = bool(incoming_refresh.get("remember_me", False))
            session_expires_at = incoming_refresh.get("session_expires_at")

            if session_expires_at and django_timezone.now().timestamp() >= session_expires_at:
                incoming_refresh.blacklist()
                response = Response({"detail": "Срок сессии истек."}, status=status.HTTP_401_UNAUTHORIZED)
                _delete_refresh_cookie(response)
                return response

            user = User.objects.get(**{api_settings.USER_ID_FIELD: user_id})
            if not user.is_active:
                incoming_refresh.blacklist()
                response = Response({"detail": "Пользователь заблокирован."}, status=status.HTTP_401_UNAUTHORIZED)
                _delete_refresh_cookie(response)
                return response

            incoming_refresh.blacklist()
            refresh = _build_refresh_token(
                user,
                remember_me=remember_me,
                session_expires_at=session_expires_at,
            )
            access = refresh.access_token
        except (TokenError, User.DoesNotExist):
            response = Response({"detail": "Refresh-сессия недействительна."}, status=status.HTTP_401_UNAUTHORIZED)
            _delete_refresh_cookie(response)
            return response

        response = Response({"access": str(access)}, status=status.HTTP_200_OK)
        _set_refresh_cookie(response, refresh)
        return response


class LogoutView(APIView):
    permission_classes = (permissions.AllowAny,)

    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if raw_refresh:
            try:
                RefreshToken(raw_refresh).blacklist()
            except TokenError:
                pass

        response = Response(status=status.HTTP_204_NO_CONTENT)
        _delete_refresh_cookie(response)
        return response


class MeView(APIView):
    @extend_schema(responses={200: UserSerializer})
    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)


class PasswordResetRequestView(APIView):
    permission_classes = (permissions.AllowAny,)

    @extend_schema(
        request=PasswordResetRequestSerializer,
        responses={202: OpenApiResponse(description="Password reset request accepted.")},
    )
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # The response is intentionally neutral to avoid leaking whether
        # a particular email exists in the system.
        return Response(status=status.HTTP_202_ACCEPTED)
