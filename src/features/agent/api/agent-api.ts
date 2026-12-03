import type { AssistantGraph } from "@langchain/langgraph-sdk"

export type TaskStatus =
  | "waiting"
  | "running"
  | "complete"
  | "interrupted"
  | "error"

type AgentClient = {
  assistants: {
    getGraph: (
      assistantId: string,
      options: { signal: AbortSignal }
    ) => Promise<AssistantGraph>
  }
}

export function getTaskStatus(task: Record<string, unknown>): TaskStatus {
  if ("error" in task) return "error"
  if ("result" in task) return "complete"
  if ("input" in task) return "running"
  return "waiting"
}

export async function loadAgentGraph(
  client: AgentClient,
  assistantId: string,
  signal: AbortSignal
): Promise<AssistantGraph> {
  return client.assistants.getGraph(assistantId, { signal })
}
