export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  emailVerifiedAt: Date | null
  createdAt: Date
  updatedAt: Date
}
