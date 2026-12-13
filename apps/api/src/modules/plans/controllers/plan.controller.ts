import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { changeParamsDto, editChangeDto } from '../dtos/edit-change.dto.ts'
import { findChangeSlotsDto } from '../dtos/find-change-slots.dto.ts'
import { planAbsenceDto } from '../dtos/plan-absence.dto.ts'
import * as approvalService from '../services/approval.service.ts'
import * as planService from '../services/plan.service.ts'

export const planAbsence: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const data = planAbsenceDto.parse(req.body)
  res.status(201).json(await planService.planAbsence(res.locals.userId, id, data))
}

export const getPlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await planService.getPlan(id))
}

export const findChangeSlots: RequestHandler = async (req, res) => {
  const { id, changeId } = changeParamsDto.parse(req.params)
  const search = findChangeSlotsDto.parse(req.query)
  res.json(await planService.findChangeSlots(id, changeId, search))
}

export const editChange: RequestHandler = async (req, res) => {
  const { id, changeId } = changeParamsDto.parse(req.params)
  const data = editChangeDto.parse(req.body)
  res.json(await planService.editChange(res.locals.userId, id, changeId, data))
}

export const approvePlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await approvalService.approvePlan(res.locals.userId, id))
}

export const cancelPlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await approvalService.cancelPlan(res.locals.userId, id))
}

export const undoPlan: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await approvalService.undoPlan(res.locals.userId, id))
}
