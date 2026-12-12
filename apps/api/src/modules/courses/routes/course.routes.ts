import { Router } from 'express'
import { bookCourse, getCourse, previewCourse } from '../controllers/course.controller.ts'

export const courseRoutes = Router()

courseRoutes.post('/', bookCourse)
courseRoutes.post('/preview', previewCourse)
courseRoutes.get('/:id', getCourse)
