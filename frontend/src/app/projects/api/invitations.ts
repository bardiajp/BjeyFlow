import { axiosInstance } from '@/lib/api';
import { getAllPages } from '@/lib/pagination';

export interface BoardInvitation {
    id: string;
    project: string;
    project_name: string;
    invited_by: string;
    username: string;
    accepted_at: string | null;
}

export async function listInvitations() {
    return (await getAllPages<BoardInvitation>('api/project-invitations/')).results;
}

export async function listBoardInvitations(projectId: string) {
    return (await axiosInstance.get<BoardInvitation[]>(`api/projects/${projectId}/invitations/`))
        .data;
}

export async function inviteToBoard(projectId: string, username: string) {
    return (
        await axiosInstance.post<BoardInvitation>(`api/projects/${projectId}/invitations/`, {
            username,
        })
    ).data;
}

export async function checkBoardInviteUser(projectId: string, username: string) {
    return (
        await axiosInstance.get<{
            status: 'available' | 'unavailable' | 'owner' | 'pending' | 'member';
        }>(`api/projects/${projectId}/invite-user/`, { params: { username } })
    ).data;
}

export async function removeBoardInvitation(projectId: string, id: string) {
    await axiosInstance.delete(`api/projects/${projectId}/invitations/${id}/`);
}

export async function respondToInvitation(id: string, accept: boolean) {
    if (accept) await axiosInstance.post(`api/project-invitations/${id}/accept/`);
    else await axiosInstance.delete(`api/project-invitations/${id}/`);
}
