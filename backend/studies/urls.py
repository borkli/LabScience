from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ExperimentViewSet, StudyViewSet

router = DefaultRouter()
router.register("studies", StudyViewSet, basename="study")
router.register("experiments", ExperimentViewSet, basename="experiment")

urlpatterns = [
    path("", include(router.urls)),
]
