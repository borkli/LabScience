from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieOrHeaderJWTAuthentication(JWTAuthentication):
    """Authenticate API requests by access token in Authorization header.

    Refresh tokens intentionally live only in HttpOnly cookies and are handled
    by dedicated auth endpoints.
    """

