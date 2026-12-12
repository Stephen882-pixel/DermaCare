import { Op, type Transaction } from 'sequelize'
import { FamilyLink } from '../models/family-link.model.ts'

export async function findPatientIdsByRelativeName(pattern: string) {
  const links = await FamilyLink.findAll({
    include: { association: 'relative', where: { name: { [Op.iLike]: pattern } } },
  })
  return links.map((link) => link.patientId)
}

export function saveFamilyLinks(
  links: Pick<FamilyLink, 'patientId' | 'relativeId' | 'relationship'>[],
  transaction: Transaction,
) {
  return FamilyLink.bulkCreate(links, { updateOnDuplicate: ['relationship'], transaction })
}

export function deleteFamilyLinks(patientId: number, relativeId: number, transaction: Transaction) {
  return FamilyLink.destroy({
    where: {
      [Op.or]: [
        { patientId, relativeId },
        { patientId: relativeId, relativeId: patientId },
      ],
    },
    transaction,
  })
}
