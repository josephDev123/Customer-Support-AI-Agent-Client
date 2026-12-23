import { useCallback, useSyncExternalStore } from "react"
import type { User } from "@/types/IUser"

export const USER_STORAGE_KEY = "user"

const listeners = new Set<() => void>()

let cachedRaw: string | null | undefined = undefined
let cachedUser: User | null = null

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function reviveDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value
  }

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }
  return null
}

function parseStoredUser(raw: string | null): {
  user: User | null
  reason: string | null
} {
  if (!raw) return { user: null, reason: null }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) {
      return { user: null, reason: "Expected stored value to be an object" }
    }

    if (typeof parsed.id !== "string" || !parsed.id.trim()) {
      return {
        user: null,
        reason: `Expected "id" to be a non-empty string (got ${typeof parsed.id})`,
      }
    }

    if (typeof parsed.email !== "string") {
      return {
        user: null,
        reason: `Expected "email" to be a string (got ${typeof parsed.email})`,
      }
    }

    if (typeof parsed.firstName !== "string") {
      return {
        user: null,
        reason: `Expected "firstName" to be a string (got ${typeof parsed.firstName})`,
      }
    }

    if (typeof parsed.lastName !== "string") {
      return {
        user: null,
        reason: `Expected "lastName" to be a string (got ${typeof parsed.lastName})`,
      }
    }

    const createdAt = reviveDate(parsed.createdAt)
    if (!createdAt) {
      return { user: null, reason: 'Missing or invalid "createdAt" date' }
    }

    const updatedAt = reviveDate(parsed.updatedAt)
    if (!updatedAt) {
      return { user: null, reason: 'Missing or invalid "updatedAt" date' }
    }

    const emailVerifiedAt =
      parsed.emailVerifiedAt == null ? null : reviveDate(parsed.emailVerifiedAt)

    return {
      user: {
        id: parsed.id,
        email: parsed.email,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        emailVerifiedAt,
        createdAt,
        updatedAt,
      },
      reason: null,
    }
  } catch {
    return { user: null, reason: "Stored value is not valid JSON" }
  }
}

function readRawStorage(): string | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage.getItem(USER_STORAGE_KEY)
  } catch {
    return null
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener())
}

function getSnapshot(): User | null {
  const raw = readRawStorage()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    const result = parseStoredUser(raw)
    if (import.meta.env.DEV && raw && result.reason) {
      console.warn(`[useUser] Stored user rejected: ${result.reason}`)
    }
    cachedUser = result.user
  }
  return cachedUser
}

function getServerSnapshot(): User | null {
  return null
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== USER_STORAGE_KEY) return
    if (event.storageArea && event.storageArea !== window.localStorage) return
    listener()
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage)
  }

  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage)
    }
  }
}

export function getStoredUser(): User | null {
  return getSnapshot()
}

export function setStoredUser(user: User | null | undefined): void {
  if (typeof window === "undefined") return

  try {
    if (user == null) {
      window.localStorage.removeItem(USER_STORAGE_KEY)
    } else {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    }
  } catch {
    // Ignore storage quota or access errors in restricted browsing contexts.
  }

  cachedRaw = undefined
  notifyListeners()
}

export function clearStoredUser(): void {
  setStoredUser(null)
}

export function useUser() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setUser = useCallback((nextUser: User | null) => {
    setStoredUser(nextUser)
  }, [])

  const getUser = useCallback(() => getStoredUser(), [])

  const clearUser = useCallback(() => {
    clearStoredUser()
  }, [])

  return { user, setUser, getUser, clearUser }
}
