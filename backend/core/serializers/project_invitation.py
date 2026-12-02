from rest_framework import serializers

from core.models import ProjectInvitation


class ProjectInvitationSerializer(serializers.ModelSerializer):
    project = serializers.UUIDField(source="project_id")
    project_name = serializers.CharField(source="project.name")
    invited_by = serializers.CharField(source="project.owner.username")
    username = serializers.CharField(source="user.username")

    class Meta:
        model = ProjectInvitation
        fields = (
            "id",
            "project",
            "project_name",
            "invited_by",
            "username",
            "accepted_at",
        )


class InviteUserSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
