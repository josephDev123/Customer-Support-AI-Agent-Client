export interface User {
  id: number
  email: string
  firstName: string
  lastName: string
  emailVerifiedAt: Date | null
  createdAt: Date
  updatedAt: Date
}
