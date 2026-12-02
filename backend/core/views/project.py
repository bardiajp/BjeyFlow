from django.db.models import Count, Q
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from core.models import Project, ProjectInvitation, Task
from core.serializers.project_invitation import (
    InviteUserSerializer,
    ProjectInvitationSerializer,
)
from core.permissions import IsProjectOwner
from core.serializers.project import ProjectSerializer
from core.services.project import project_service


class ProjectViewSet(ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = (IsAuthenticated, IsProjectOwner)
    lookup_value_converter = "uuid"
    filterset_fields = ("is_archived",)
    search_fields = ("name", "description", "key")
    ordering_fields = ("name", "position", "created_at", "updated_at")
    ordering = ("position", "created_at", "id")

    def get_queryset(self):
        projects = Project.accessible_to(self.request.user)
        if self.action not in {"list", "retrieve"}:
            projects = projects.filter(owner=self.request.user)
        return (
            projects.select_related("owner")
            .prefetch_related("invitations__user")
            .annotate(
                tasks_count=Count("tasks", filter=Q(tasks__deleted_at__isnull=True))
            )
        )

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [IsAuthenticated()]
        return super().get_permissions()

    @action(detail=True, methods=["get"], url_path="invite-user")
    def invite_user(self, request, **kwargs):
        project = self.get_object()
        serializer = InviteUserSerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        user = (
            get_user_model()
            .objects.filter(
                username=serializer.validated_data["username"], is_active=True
            )
            .first()
        )
        if user is None:
            return Response({"status": "unavailable"})
        if user.pk == request.user.pk:
            return Response({"status": "owner"})
        invitation = project.invitations.filter(user=user).first()
        if invitation:
            return Response(
                {"status": "member" if invitation.accepted_at else "pending"}
            )
        return Response({"status": "available"})

    @action(detail=True, methods=["get", "post"])
    def invitations(self, request, **kwargs):
        project = self.get_object()
        if request.method == "GET":
            invitations = project.invitations.select_related("project__owner", "user")
            return Response(ProjectInvitationSerializer(invitations, many=True).data)
        serializer = InviteUserSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = (
            get_user_model()
            .objects.filter(
                username=serializer.validated_data["username"],
                is_active=True,
            )
            .first()
        )
        if user is None:
            raise ValidationError(
                {"username": "This username does not exist or the account is inactive."}
            )
        if user.pk == request.user.pk:
            raise ValidationError({"username": "You already own this board."})
        invitation, created = ProjectInvitation.objects.get_or_create(
            project=project, user=user
        )
        return Response(
            ProjectInvitationSerializer(invitation).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @action(
        detail=True, methods=["delete"], url_path="invitations/<uuid:invitation_pk>"
    )
    def remove_invitation(self, request, invitation_pk, **kwargs):
        invitation = get_object_or_404(self.get_object().invitations, pk=invitation_pk)
        Task.objects.filter(
            project=invitation.project, assignee_id=invitation.user_id
        ).update(assignee=None)
        invitation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def perform_destroy(self, instance):
        project_service.delete_project(instance)
