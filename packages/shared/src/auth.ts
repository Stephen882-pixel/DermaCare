export type UserDto = {
  id: number
  name: string
  email: string
}

export type LoginResultDto = {
  token: string
  user: UserDto
}
