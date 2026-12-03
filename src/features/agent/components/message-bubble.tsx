import { Bot, User } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Message } from "../types"

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user"

  return (
    <div className={cn("agent-message-row", isUser && "agent-message-row--user")}>
      <div
        className={cn(
          "agent-avatar",
          isUser ? "agent-avatar--user" : "agent-avatar--assistant"
        )}
      >
        {isUser ? (
          <User className="size-4" aria-hidden="true" />
        ) : (
          <Bot className="size-4" aria-hidden="true" />
        )}
      </div>
      <div
        className={cn(
          "agent-message",
          isUser ? "agent-message--user" : "agent-message--assistant"
        )}
      >
        <p>{message.content}</p>
      </div>
    </div>
  )
}
