import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { addFamilyMemberDto } from '../dtos/add-family-member.dto.ts'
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
  const patient = await patientService.registerPatient(createPatientDto.parse(req.body))
  res.status(201).json(patient)
}

export const updatePatient: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await patientService.updatePatient(id, updatePatientDto.parse(req.body)))
}

export const addFamilyMember: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const patient = await patientService.addFamilyMember(id, addFamilyMemberDto.parse(req.body))
  res.status(201).json(patient)
}
