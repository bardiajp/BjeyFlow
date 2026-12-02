from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.mixins import ListModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from core.models import ProjectInvitation
from core.serializers.project_invitation import ProjectInvitationSerializer


class ProjectInvitationViewSet(ListModelMixin, GenericViewSet):
    permission_classes = (IsAuthenticated,)
    serializer_class = ProjectInvitationSerializer
    lookup_value_converter = "uuid"

    def get_queryset(self):
        invitations = ProjectInvitation.objects.filter(
            user=self.request.user
        ).select_related("project__owner", "user")
        if self.action == "list":
            return invitations.filter(accepted_at__isnull=True)
        return invitations

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def accept(self, request, **kwargs):
        invitation = get_object_or_404(
            self.get_queryset().select_for_update(of=("self",)), pk=kwargs["pk"]
        )
        if invitation.accepted_at is None:
            invitation.accepted_at = timezone.now()
            invitation.save(update_fields=["accepted_at", "updated_at"])
        return Response(self.get_serializer(invitation).data)

    def destroy(self, request, **kwargs):
        deleted, _ = ProjectInvitation.objects.filter(
            pk=kwargs["pk"], user=request.user, accepted_at__isnull=True
        ).delete()
        if not deleted:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)
