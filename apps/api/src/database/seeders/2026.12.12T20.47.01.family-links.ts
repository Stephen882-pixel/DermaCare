import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {
  await queryInterface.sequelize.query(`
    INSERT INTO family_links (patient_id, relative_id, relationship)
    SELECT mother.id, son.id, 'child' FROM patients mother, patients son
    WHERE mother.name = 'Achieng Odhiambo' AND son.name = 'Brian Odhiambo'
    UNION ALL
    SELECT son.id, mother.id, 'parent' FROM patients mother, patients son
    WHERE mother.name = 'Achieng Odhiambo' AND son.name = 'Brian Odhiambo'
  `)
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.bulkDelete('family_links', {})
}
