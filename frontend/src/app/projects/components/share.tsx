import { useId, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
    checkBoardInviteUser,
    inviteToBoard,
    listBoardInvitations,
    removeBoardInvitation,
} from '../api/invitations';
import type { Project } from '../types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LabeledInput } from '@/components/form/labeled';
import DisplayError from '@/components/display-error';
import { toast } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

export function ShareBoard({ project }: { project: Project }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button
                variant="outline"
                className="mt-4 h-9 gap-2 rounded-xl text-xs"
                onClick={() => setOpen(true)}
            >
                <Users size={14} /> Invite people
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogTitle>Share {project.name}</DialogTitle>
                    <DialogDescription>
                        Invite someone by username. Once accepted, they can edit tasks and
                        checklists. Only you can manage board settings and access.
                    </DialogDescription>
                    {open && <BoardAccess projectId={project.id} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

function BoardAccess({ projectId }: { projectId: string }) {
    const [username, setUsername] = useState('');
    const feedbackId = useId();
    const reducedMotion = useReducedMotion();
    const trimmedUsername = username.trim();
    const debouncedUsername = useDebouncedValue(trimmedUsername);
    const client = useQueryClient();
    const queryKey = ['board-invitations', projectId];
    const invitations = useQuery({ queryKey, queryFn: () => listBoardInvitations(projectId) });
    const account = useQuery({
        queryKey: ['board-invite-user', projectId, debouncedUsername],
        queryFn: () => checkBoardInviteUser(projectId, debouncedUsername),
        enabled: !!debouncedUsername,
        retry: false,
    });
    const checking =
        !!trimmedUsername &&
        (trimmedUsername !== debouncedUsername || account.isFetching || account.isPending);
    const status = !checking && trimmedUsername ? account.data?.status : undefined;
    const canInvite = status === 'available' && !account.isError;
    const feedback = checking
        ? 'Checking username…'
        : account.isError && trimmedUsername
          ? 'Could not verify this username. Please try again.'
          : status === 'available'
            ? 'Active account found. Ready to invite.'
            : status === 'unavailable'
              ? 'This username does not exist or the account is inactive.'
              : status === 'owner'
                ? 'You already own this board.'
                : status === 'pending'
                  ? 'This user already has a pending invitation.'
                  : status === 'member'
                    ? 'This user is already a collaborator.'
                    : '';
    const invite = useMutation({
        mutationFn: () => inviteToBoard(projectId, username.trim()),
        onSuccess: async () => {
            setUsername('');
            toast.add({ type: 'success', title: 'Board invitation saved' });
            await Promise.all([
                client.invalidateQueries({ queryKey }),
                client.invalidateQueries({ queryKey: ['board-invite-user', projectId] }),
            ]);
        },
    });
    const remove = useMutation({
        mutationFn: (id: string) => removeBoardInvitation(projectId, id),
        onSuccess: () =>
            Promise.all([
                client.invalidateQueries({ queryKey }),
                client.invalidateQueries({ queryKey: ['board-invite-user', projectId] }),
            ]),
    });
    const busy = invite.isPending || remove.isPending;
    return (
        <div className="grid gap-4">
            <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (canInvite && !busy) invite.mutate();
                }}
            >
                <LabeledInput
                    label="Username"
                    autoComplete="off"
                    maxLength={150}
                    containerClassName="flex-1"
                    aria-describedby={feedbackId}
                    isInvalid={status === 'unavailable'}
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                />
                <Button
                    type="submit"
                    className="h-[50px] shrink-0 rounded-[14px] px-5"
                    disabled={!canInvite || busy}
                    isPending={invite.isPending}
                >
                    Invite
                </Button>
            </form>
            <div
                id={feedbackId}
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={`flex min-h-5 items-center gap-2 text-xs ${canInvite ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}
            >
                {checking ? (
                    <LoaderCircle
                        aria-hidden="true"
                        size={18}
                        className="shrink-0 animate-spin motion-reduce:animate-none"
                    />
                ) : (
                    status && (
                        <motion.svg
                            key={`${debouncedUsername}-${status}`}
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="size-[18px] shrink-0"
                        >
                            <motion.circle
                                cx="12"
                                cy="12"
                                r="9"
                                initial={{ pathLength: reducedMotion ? 1 : 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: reducedMotion ? 0 : 0.35 }}
                            />
                            <motion.path
                                d={canInvite ? 'm8 12 3 3 5-6' : 'm9 9 6 6 m0-6-6 6'}
                                initial={{ pathLength: reducedMotion ? 1 : 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{
                                    duration: reducedMotion ? 0 : 0.25,
                                    delay: reducedMotion ? 0 : 0.2,
                                }}
                            />
                        </motion.svg>
                    )
                )}
                <span>{feedback}</span>
                {account.isError && trimmedUsername && !checking && (
                    <button
                        type="button"
                        className="underline"
                        onClick={() => void account.refetch()}
                    >
                        Retry
                    </button>
                )}
            </div>
            <DisplayError error={invitations.error || invite.error || remove.error} />
            {invitations.isPending && (
                <p role="status" className="text-sm text-slate-500">
                    Loading access…
                </p>
            )}
            {invitations.data?.length === 0 && (
                <p className="text-sm text-slate-500">No invitations yet.</p>
            )}
            <ul className="grid max-h-72 gap-3 overflow-y-auto">
                {invitations.data?.map((invitation) => (
                    <li
                        key={invitation.id}
                        className="flex items-center justify-between gap-3 rounded-xl border p-3"
                    >
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{invitation.username}</p>
                            <p className="text-xs text-slate-500">
                                {invitation.accepted_at ? 'Collaborator' : 'Invitation pending'}
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => remove.mutate(invitation.id)}
                        >
                            {invitation.accepted_at ? 'Remove' : 'Cancel invite'}
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
