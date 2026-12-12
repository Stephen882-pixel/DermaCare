import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { addFamilyMemberDto, familyMemberParamsDto } from '../dtos/add-family-member.dto.ts'
import { createPatientDto } from '../dtos/create-patient.dto.ts'
import { searchPatientsDto } from '../dtos/search-patients.dto.ts'
import { updatePatientDto } from '../dtos/update-patient.dto.ts'
import * as patientService from '../services/patient.service.ts'

export const searchPatients: RequestHandler = async (req, res) => {
  const { search } = searchPatientsDto.parse(req.query)
  res.json(await patientService.searchPatients(search))
}

export const getPatient: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await patientService.getPatient(id))
}

export const registerPatient: RequestHandler = async (req, res) => {
  const data = createPatientDto.parse(req.body)
  const patient = await patientService.registerPatient(res.locals.userId, data)
  res.status(201).json(patient)
}

export const updatePatient: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const changes = updatePatientDto.parse(req.body)
  res.json(await patientService.updatePatient(res.locals.userId, id, changes))
}

export const addFamilyMember: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const data = addFamilyMemberDto.parse(req.body)
  const patient = await patientService.addFamilyMember(res.locals.userId, id, data)
  res.status(201).json(patient)
}

export const removeFamilyMember: RequestHandler = async (req, res) => {
  const { id, relativeId } = familyMemberParamsDto.parse(req.params)
  res.json(await patientService.removeFamilyMember(res.locals.userId, id, relativeId))
}
