import type { MessageDraftDto, MessageDto } from '@dermacare/shared'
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
