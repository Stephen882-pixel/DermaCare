import { Router } from 'express'
import {
  bookCourse,
  bookCoursePlan,
  getCourse,
  getCoursePlan,
  previewCourse,
} from '../controllers/course.controller.ts'

export const courseRoutes = Router()

courseRoutes.post('/', bookCourse)
courseRoutes.post('/preview', previewCourse)
courseRoutes.get('/plans/:id', getCoursePlan)
courseRoutes.post('/plans/:id/book', bookCoursePlan)
courseRoutes.get('/:id', getCourse)
