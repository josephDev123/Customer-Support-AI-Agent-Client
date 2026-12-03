export type SupportState = {
  customerQuestion?: string
  customerMail?: string
  intent?: string
  confidence?: number
  needsClarification?: boolean
  missingInformation?: string[]
  response?: string
  [key: string]: unknown
}

export type SupportInterrupt = {
  reason?: string
  missingInformation?: string[]
}

export type Message = {
  id: string
  role: "user" | "assistant"
  content: string
}

export type Panel = "graph" | "state"
