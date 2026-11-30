import { useOrganization } from '@clerk/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, apiFetch } from '../../core/services/api-client';
import type { Member, Role, UpdateMemberInput } from '@daybook/domain';
import { removeById, upsertById } from '@/modules/core/services/cache-updates';
import type { Bootstrap } from '@/modules/workspace/services/queries';

function useActiveOrganization() {
  const { organization } = useOrganization();
  return () => {
    if (!organization) throw new Error('No active organization');
    return organization;
  };
}

export function useCanManageOrganization(): boolean {
  return useOrganization().membership?.role === 'org:admin';
}

export function useMembers() {
  return useQuery({
    queryKey: queryKeys.members,
    queryFn: () => apiFetch<Member[]>('/api/members'),
  });
}

export function useInviteMember() {
  const organization = useActiveOrganization();
  return useMutation({
    mutationFn: ({ email, role }: { email: string; role: Role }) => organization().inviteMember({ emailAddress: email, role: `org:${role}` }),
  });
}

export function useUpdateMember(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMemberInput) => apiFetch<Member>(`/api/members/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
    onSuccess: member => {
      client.setQueryData<Member[]>(queryKeys.members, list => upsertById(list, member));
      client.setQueryData<Bootstrap>(queryKeys.bootstrap, data => (data && data.me.id === member.id ? { ...data, me: member } : data));
    },
  });
}

export function useChangeRole(member: Member) {
  const client = useQueryClient();
  const organization = useActiveOrganization();
  return useMutation({
    mutationFn: (role: Role) => organization().updateMember({ userId: member.clerkUserId, role: `org:${role}` }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.members }),
  });
}

export function useRemoveMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/members/${id}`, { method: 'DELETE' }),
    onSuccess: (_result, id) => {
      client.setQueryData<Member[]>(queryKeys.members, list => removeById(list, id));
      void client.invalidateQueries({ queryKey: queryKeys.teams });
      void client.invalidateQueries({ queryKey: queryKeys.tasks });
    },
  });
}
