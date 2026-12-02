import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
    listInvitations,
    respondToInvitation,
    type BoardInvitation,
} from '@/app/projects/api/invitations';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import DisplayError from '@/components/display-error';

export function BoardInvitations() {
    const [open, setOpen] = useState(false);
    const client = useQueryClient();
    const navigate = useNavigate();
    const invitations = useQuery({
        queryKey: ['board-invitations', 'received'],
        queryFn: listInvitations,
        refetchInterval: 30_000,
    });
    const respond = useMutation({
        mutationFn: ({ invitation, accept }: { invitation: BoardInvitation; accept: boolean }) =>
            respondToInvitation(invitation.id, accept),
        onSuccess: async (_, { invitation, accept }) => {
            await Promise.all([
                client.invalidateQueries({ queryKey: ['board-invitations'] }),
                client.invalidateQueries({ queryKey: ['projects'] }),
                client.invalidateQueries({ queryKey: ['tasks'] }),
            ]);
            if (accept) {
                setOpen(false);
                navigate(`/projects/${invitation.project}`);
            }
        },
    });
    const count = invitations.data?.length ?? 0;
    return (
        <>
            <Button
                variant="outline"
                size="icon-sm"
                className="group border-input bg-card text-primary-foreground relative size-11 shrink-0 rounded-xl p-0"
                aria-label={`Board invitations${count ? ` (${count})` : ''}`}
                title="Board invitations"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(true)}
            >
                <Inbox
                    aria-hidden="true"
                    size={20}
                    strokeWidth={1.7}
                    className="size-5 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                />
                {count > 0 && (
                    <span
                        aria-hidden="true"
                        className="bg-secondary border-card absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full border-2 px-1 text-[9px] leading-3 font-semibold text-white"
                    >
                        {count > 99 ? '99+' : count}
                    </span>
                )}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogTitle>Board invitations</DialogTitle>
                    <DialogDescription>
                        Accept an invitation to collaborate on a board’s tasks and checklists.
                    </DialogDescription>
                    <DisplayError
                        error={invitations.error || respond.error}
                        onRetry={() => void invitations.refetch()}
                    />
                    {invitations.isPending && <p role="status">Loading invitations…</p>}
                    {invitations.isSuccess && count === 0 && (
                        <p className="text-sm text-slate-500">You have no pending invitations.</p>
                    )}
                    <ul className="grid max-h-96 gap-3 overflow-y-auto">
                        {invitations.data?.map((invitation) => (
                            <li key={invitation.id} className="grid gap-3 rounded-xl border p-4">
                                <div>
                                    <p className="font-medium">{invitation.project_name}</p>
                                    <p className="text-sm text-slate-500">
                                        Invited by {invitation.invited_by}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        disabled={respond.isPending}
                                        onClick={() => respond.mutate({ invitation, accept: true })}
                                    >
                                        Accept
                                    </Button>
                                    <Button
                                        variant="outline"
                                        disabled={respond.isPending}
                                        onClick={() =>
                                            respond.mutate({ invitation, accept: false })
                                        }
                                    >
                                        Decline
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </DialogContent>
            </Dialog>
        </>
    );
}
