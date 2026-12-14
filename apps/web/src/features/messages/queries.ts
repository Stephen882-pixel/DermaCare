import type { MessageDraftDto, MessageDto, RecipientDto } from '@dermacare/shared'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

const messagePath = (appointmentId: number) => `/appointments/${appointmentId}/message`

export function useMessageDraft(appointmentId: number) {
  return useQuery({
    queryKey: ['message-draft', appointmentId],
    queryFn: () => api<MessageDraftDto>(messagePath(appointmentId)),
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
}

export function useSendMessage(appointmentId: number) {
  return useMutation({
    mutationFn: (text: string) =>
      api<MessageDto>(messagePath(appointmentId), { method: 'POST', body: { text } }),
  })
}

export function useRecipients(appointmentIds: number[]) {
  const ids = appointmentIds.join(',')
  return useQuery({
    queryKey: ['message-recipients', ids],
    queryFn: () => api<RecipientDto[]>(`/messages/recipients?appointmentIds=${ids}`),
  })
}

export function useSendToSeveral() {
  return useMutation({
    mutationFn: (body: { appointmentIds: number[]; text: string }) =>
      api<MessageDto[]>('/messages', { method: 'POST', body }),
  })
}
