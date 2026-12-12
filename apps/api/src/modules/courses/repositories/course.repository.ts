import type { CreationAttributes, Transaction } from 'sequelize'
import { Course } from '../models/course.model.ts'

export function createCourse(data: CreationAttributes<Course>, transaction: Transaction) {
  return Course.create(data, { transaction })
}

export function findCourseById(id: number) {
  return Course.findByPk(id, { include: ['patient', 'service'] })
}
