import { User } from '../models/user.model.ts'

export function findUserByEmail(email: string) {
  return User.findOne({ where: { email } })
}
