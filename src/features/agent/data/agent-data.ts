export const AGENT_ASSISTANT_ID = "agent"

export const intents: Record<string, string> = {
  faq: "General question",
  order_status: "Order status",
  refund: "Refund",
  payment: "Payment",
  account: "Account",
  complaint: "Complaint",
  bug_report: "Product issue",
  feature_request: "Feature request",
  human_agent: "Human support",
  unknown: "Unclassified",
}

export const starterPrompts = [
  "Where is my order?",
  "What is your refund policy?",
  "I was charged twice for my subscription.",
]
