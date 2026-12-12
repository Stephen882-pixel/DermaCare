export function findAge(dateOfBirth: string, today: string) {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4))
  const hadBirthday = today.slice(5) >= dateOfBirth.slice(5)
  return hadBirthday ? years : years - 1
}
