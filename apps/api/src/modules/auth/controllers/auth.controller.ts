import type { RequestHandler } from 'express'
import { loginDto } from '../dtos/login.dto.ts'
import * as authService from '../services/auth.service.ts'

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(loginDto.parse(req.body))
  res.json(result)
}
