import type { CourseDto, CoursePreviewDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'
import { refreshBookings } from '../appointments/queries.ts'

export type CoursePlan = {
  patientId: number
  practitionerId: number
  serviceId: number
  firstSessionAt: string
  sessions: number
  gapWeeks: number
}

export function useCoursePreview(plan: CoursePlan) {
  return useQuery({
    queryKey: ['slots', 'course', plan],
    queryFn: () => api<CoursePreviewDto>('/courses/preview', { method: 'POST', body: plan }),
  })
}

type NewCourse = {
  patientId: number
  practitionerId: number
  serviceId: number
  startTimes: string[]
}

export function useBookCourse() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: NewCourse) => api<CourseDto>('/courses', { method: 'POST', body }),
    onSettled: () => refreshBookings(queryClient),
  })
}
