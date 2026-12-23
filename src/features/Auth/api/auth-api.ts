import type {
  SignInValues,
  SignUpValues,
} from "@/features/Auth/schemas/auth-schema"
import type { User } from "@/types/IUser"

export async function signIn(values: SignInValues): Promise<User> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/sign-in`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(values),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      result?.message ??
      (response.status === 404
        ? "The requested resource could not be found."
        : "Unable to sign in. Please try again.")

    throw new Error(message)
  }

  console.log("server return user:", result)
  return result.user as User
}

export async function signUp(values: SignUpValues): Promise<void> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/sign-up`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(values),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      result?.message ??
      (response.status === 404
        ? "The requested resource could not be found."
        : "Unable to sign in. Please try again.")

    throw new Error(message)
  }

  return result
}
