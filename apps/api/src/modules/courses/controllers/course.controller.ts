import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { bookCourseDto } from '../dtos/book-course.dto.ts'
import { bookCoursePlanDto } from '../dtos/course-plan.dto.ts'
import { previewCourseDto } from '../dtos/preview-course.dto.ts'
import * as coursePlanService from '../services/course-plan.service.ts'
import * as courseService from '../services/course.service.ts'

export const previewCourse: RequestHandler = async (req, res) => {
  res.json(await courseService.previewCourse(previewCourseDto.parse(req.body)))
}

export const bookCourse: RequestHandler = async (req, res) => {
  const data = bookCourseDto.parse(req.body)
  res.status(201).json(await courseService.bookCourse(res.locals.userId, data))
}

export const getCourse: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await courseService.getCourse(id))
}

export const getCoursePlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await coursePlanService.getCoursePlan(id))
}

export const bookCoursePlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const { startTimes } = bookCoursePlanDto.parse(req.body)
  res.json(await coursePlanService.bookCoursePlan(res.locals.userId, id, startTimes))
}
