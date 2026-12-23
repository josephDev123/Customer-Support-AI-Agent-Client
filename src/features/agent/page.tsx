import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"
import { useStream } from "@langchain/react"
import {
  Activity,
  AlertCircle,
  ArrowUp,
  Bot,
  ChevronDown,
  CircleHelp,
  GitBranch,
  LoaderCircle,
  MessageSquareText,
  Moon,
  Pause,
  Plus,
  ShieldCheck,
  Sparkles,
  Sun,
  Workflow,
  X,
  Zap,
} from "lucide-react"
import {
  AuthDialog,
  // type AuthTab,
} from "@/features/Auth/components/auth-dialog"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import {
  GraphCanvas,
  type NodeStatus,
} from "@/features/agent/components/graph-canvas"
import { MessageBubble } from "@/features/agent/components/message-bubble"
import { loadAgentGraph, getTaskStatus } from "@/features/agent/api/agent-api"
import {
  AGENT_ASSISTANT_ID,
  intents,
  starterPrompts,
} from "@/features/agent/data/agent-data"
import type {
  Message,
  Panel,
  SupportInterrupt,
  SupportState,
} from "@/features/agent/types"
import { cn } from "@/lib/utils"
import type { SignInValues, SignUpValues } from "../Auth/schemas/auth-schema"
import { signIn, signUp } from "../Auth/api/auth-api"
import { toast } from "@/components/ui/toast"
import { useUser } from "@/hooks/use-user"

type AgentSessionProps = {
  onNewConversation: () => void
}

function describeError(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === "string" && error) return error
  return fallback
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export default function AgentPage() {
  const [sessionKey, setSessionKey] = useState(0)

  return (
    <AgentSession
      key={sessionKey}
      onNewConversation={() => setSessionKey((current) => current + 1)}
    />
  )
}

function AgentSession({ onNewConversation }: AgentSessionProps) {
  const stream = useStream<SupportState, SupportInterrupt>({
    assistantId: AGENT_ASSISTANT_ID,
    apiUrl: import.meta.env.VITE_LANGGRAPH_API_URL ?? "http://localhost:2024",

    fetch: async (input, init) => {
      return fetch(input, {
        ...init,
        credentials: "include",
      })
    },
  })

  const { theme, setTheme } = useTheme()
  const { setUser, user } = useUser()

  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, NodeStatus>>(
    {}
  )

  const [graph, setGraph] = useState<Awaited<
    ReturnType<typeof stream.client.assistants.getGraph>
  > | null>(null)
  const [graphStatus, setGraphStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  )
  const [graphAttempt, setGraphAttempt] = useState(0)
  const [graphError, setGraphError] = useState<string | null>(null)
  const [taskError, setTaskError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [panel, setPanel] = useState<Panel>("graph")
  const [activeQuestion, setActiveQuestion] = useState("")
  const [runSequence, setRunSequence] = useState(0)
  const [interruptReply, setInterruptReply] = useState("")

  console.log(user)
  const messagesViewport = useRef<HTMLDivElement>(null)
  const shouldFollowMessages = useRef(true)
  const composer = useRef<HTMLTextAreaElement>(null)
  const state = stream.values
  const response = state.response?.trim()
  const apiUrl =
    import.meta.env.VITE_LANGGRAPH_API_URL ?? "http://localhost:2024"

  const completedNodes =
    graph?.nodes.filter(
      (node) =>
        (nodeStatuses[String(node.id)] ?? nodeStatuses[node.name ?? ""]) ===
        "complete"
    ).length ?? 0

  const graphProgress =
    graph?.nodes.length && completedNodes
      ? completedNodes / graph.nodes.length
      : 0

  const visibleNodeStatuses =
    stream.interrupts.length > 0
      ? Object.fromEntries(
          Object.entries(nodeStatuses).map(([name, status]) => [
            name,
            status === "running" ? "interrupted" : status,
          ])
        )
      : nodeStatuses

  const isQuestionMatch =
    Boolean(activeQuestion) &&
    Boolean(state.customerQuestion) &&
    (state.customerQuestion === activeQuestion ||
      state.customerQuestion?.includes(activeQuestion) ||
      activeQuestion.includes(state.customerQuestion || ""))

  const currentAnswer =
    runSequence > 0 &&
    !stream.isLoading &&
    !stream.interrupts.length &&
    !stream.error &&
    response &&
    isQuestionMatch
      ? {
          id: `assistant-${runSequence}`,
          role: "assistant" as const,
          content: response,
        }
      : null

  const visibleMessages =
    currentAnswer &&
    !messages.some((message) => message.id === currentAnswer.id)
      ? [...messages, currentAnswer]
      : messages

  const graphStatusLabel = stream.isLoading
    ? "Running"
    : stream.interrupts.length
      ? "Needs input"
      : stream.error || actionError || graphStatus === "error"
        ? "Issue"
        : graphStatus === "ready"
          ? "Ready"
          : "Connecting"

  const scrollMessagesToBottom = () => {
    requestAnimationFrame(() => {
      const viewport = messagesViewport.current
      if (!viewport) return
      viewport.scrollTop = viewport.scrollHeight
    })
  }

  const handleMessagesScroll = () => {
    const viewport = messagesViewport.current
    if (!viewport) return

    const distanceFromBottom =
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight
    shouldFollowMessages.current = distanceFromBottom < 96
  }

  useEffect(() => {
    const controller = new AbortController()

    loadAgentGraph(stream.client, stream.assistantId, controller.signal)
      .then((result) => {
        setGraph(result)
        setGraphStatus("ready")
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setGraph(null)
        setGraphStatus("error")
        setGraphError(
          describeError(error, "Could not load the agent graph from LangGraph.")
        )
      })

    return () => controller.abort()
  }, [graphAttempt, stream.assistantId, stream.client])

  const thread = stream.getThread()

  useEffect(() => {
    if (!thread) return
    let disposed = false
    let unsubscribe: (() => Promise<void>) | undefined

    const subscribeToTasks = async () => {
      const taskEvents = await thread.subscribe("tasks")
      if (disposed) {
        await taskEvents.unsubscribe()
        return
      }

      unsubscribe = () => taskEvents.unsubscribe()
      for await (const event of taskEvents) {
        if (disposed || event.method !== "tasks") continue
        const task = event.params.data
        if (!isRecord(task) || typeof task.name !== "string") continue
        const taskName = task.name

        const status: NodeStatus = getTaskStatus(task)

        setNodeStatuses((current) => ({ ...current, [taskName]: status }))
      }
    }

    void subscribeToTasks().catch((error: unknown) => {
      if (disposed) return
      setTaskError(
        describeError(error, "Could not read node execution events.")
      )
    })

    return () => {
      disposed = true
      if (unsubscribe) void unsubscribe()
    }
  }, [thread])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!user || !user.emailVerifiedAt) {
      toast.add({
        title: !user
          ? "Authentication Required"
          : "Email Verification Required",
        type: "error",
        description: !user
          ? "Please sign in to your account to continue."
          : "Please verify your email address before proceeding.",
      })

      return
    }
    const question = draft.trim()
    if (!question || stream.isLoading) return

    setDraft("")
    setActionError(null)
    setTaskError(null)
    setNodeStatuses({})
    shouldFollowMessages.current = true
    setActiveQuestion(question)
    setRunSequence((current) => current + 1)
    const previousAnswer =
      currentAnswer &&
      !messages.some((message) => message.id === currentAnswer.id)
        ? currentAnswer
        : null
    setMessages((current) => [
      ...current,
      ...(previousAnswer ? [previousAnswer] : []),
      { id: `user-${Date.now()}`, role: "user", content: question },
    ])

    try {
      await stream.submit(
        {
          customerQuestion: question,
          // ...(email ? { customerMail: email } : {}),
        },
        {
          config: {
            configurable: {
              email: user.email,
            },
          },
        }
      )
      scrollMessagesToBottom()
    } catch (error) {
      setActionError(
        describeError(error, "The question could not be sent to the agent.")
      )
    }
  }

  const answerInterrupt = async (
    event: FormEvent<HTMLFormElement>,
    interruptId?: string
  ) => {
    event.preventDefault()
    const answer = interruptReply.trim()
    if (!answer || stream.isLoading) return

    setActionError(null)
    const updatedQuestion = `${state.customerQuestion ?? activeQuestion}\n\nAdditional information: ${answer}`
    setActiveQuestion(updatedQuestion)

    try {
      await stream.respond(answer, {
        ...(interruptId ? { interruptId } : {}),
        update: {
          customerQuestion: updatedQuestion,
          needsClarification: false,
          missingInformation: [],
        },
      })
      setInterruptReply("")
      setMessages((current) => [
        ...current,
        {
          id: `user-clarification-${Date.now()}`,
          role: "user",
          content: answer,
        },
      ])
      setNodeStatuses({})
      shouldFollowMessages.current = true
      scrollMessagesToBottom()
    } catch (error) {
      setActionError(
        describeError(error, "The agent could not resume with that reply.")
      )
    }
  }

  const stopRun = async () => {
    setActionError(null)
    try {
      await stream.stop({ cancel: true })
    } catch (error) {
      setActionError(
        describeError(error, "The agent run could not be stopped.")
      )
    }
  }

  const startNewConversation = async () => {
    setActionError(null)
    try {
      if (stream.isLoading) await stream.stop({ cancel: true })
      onNewConversation()
    } catch (error) {
      setActionError(
        describeError(error, "The current conversation could not be closed.")
      )
    }
  }

  const assistantError = stream.error
    ? describeError(
        stream.error,
        "The agent could not be reached. Check the LangGraph server."
      )
    : null
  const visibleError = actionError ?? assistantError
  const assistantRunning = stream.isLoading && !stream.interrupts.length
  const hasMessages = messages.length > 0

  useEffect(() => {
    if (!assistantRunning || !shouldFollowMessages.current) return
    scrollMessagesToBottom()
  }, [assistantRunning])

  const handleSignIn = async (value: SignInValues) => {
    try {
      const user = await signIn(value)

      // console.log("inspect user from login:", user)
      setUser(user)
      toast.add({
        type: "success",
        title: "Sign In",
        description: "Sign in successfully",
      })
      return
    } catch (error) {
      toast.add({
        type: "error",
        title: "Sign In Failed",
        description:
          error instanceof Error
            ? error.message
            : "Unable to sign in. Please check your credentials and try again.",
      })
    }
  }

  const handleSignUp = async (value: SignUpValues) => {
    try {
      await signUp(value)
      toast.add({
        type: "success",
        title: "Sign Up",
        description: "Sign Up successfully",
      })
      return
    } catch (error) {
      toast.add({
        type: "error",
        title: "Sign In Failed",
        description:
          error instanceof Error
            ? error.message
            : "Unable to sign in. Please check your credentials and try again.",
      })
    }
  }

  return (
    <main className="agent-app h-svh max-h-svh overflow-hidden bg-background text-foreground">
      <header className="agent-header flex h-[72px] items-center justify-between border-b border-border px-4 sm:px-6 xl:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="agent-mark flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Workflow className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Joseph Support</p>
            <p className="text-xs text-muted-foreground">
              Customer support workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={cn(
              "agent-connection hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs sm:flex",
              graphStatus === "ready"
                ? "agent-connection--ready"
                : graphStatus === "error"
                  ? "agent-connection--error"
                  : "agent-connection--pending"
            )}
            aria-live="polite"
          >
            <span className="agent-connection-dot" />
            {graphStatus === "ready"
              ? "LangGraph connected"
              : graphStatus === "error"
                ? "LangGraph unavailable"
                : "Connecting to LangGraph"}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="agent-icon-button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="outline"
            className="agent-new-button"
            onClick={() => void startNewConversation()}
            disabled={stream.isLoading}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">New conversation</span>
            <span className="sm:hidden">New</span>
          </Button>
          <AuthDialog onSignIn={handleSignIn} onSignUp={handleSignUp} />
        </div>
      </header>

      <div className="agent-layout">
        <section
          className="agent-conversation"
          aria-labelledby="conversation-title"
        >
          <div className="agent-conversation-heading">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                <span>Customer support</span>
              </div>
              <h1
                id="conversation-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                How can we help?
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Send a customer question to the support agent and follow its
                work through the graph.
              </p>
            </div>
            <div className="agent-thread-state hidden items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground xl:flex">
              <Activity className="size-4 text-primary" aria-hidden="true" />
              <span>{graphStatusLabel}</span>
              {stream.threadId && (
                <span className="agent-thread-id font-mono">
                  {stream.threadId.slice(0, 8)}
                </span>
              )}
            </div>
          </div>

          <div
            ref={messagesViewport}
            onScroll={handleMessagesScroll}
            className="agent-messages"
          >
            <div className="agent-message-list">
              <div className="sr-only" role="status">
                {currentAnswer ? "Agent response received." : ""}
              </div>
              {!hasMessages && !assistantRunning && (
                <div className="agent-empty-state">
                  <div className="agent-empty-icon">
                    <MessageSquareText className="size-5" aria-hidden="true" />
                  </div>
                  <h2>Start with a customer question</h2>
                  <p>
                    Submit a request to create a LangGraph thread and inspect
                    each step as the agent works.
                  </p>
                  <div className="agent-prompts">
                    {starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => {
                          setDraft(prompt)
                          composer.current?.focus()
                        }}
                        className="agent-prompt"
                      >
                        <MessageSquareText
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{prompt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {visibleMessages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}

              {assistantRunning ? (
                <div className="agent-message-row">
                  <div className="agent-avatar agent-avatar--assistant">
                    <Bot className="size-4" aria-hidden="true" />
                  </div>
                  <div
                    className="agent-message agent-message--assistant"
                    role="status"
                  >
                    <span className="agent-working-indicator">
                      <LoaderCircle
                        className="size-4 animate-spin text-primary"
                        aria-hidden="true"
                      />
                      The agent is working through your request
                    </span>
                  </div>
                </div>
              ) : null}

              {stream.interrupts.map((interrupt, index) => {
                const interruptId = interrupt.id ?? `pending-${index}`
                const detail =
                  interrupt.value?.reason ??
                  interrupt.value?.missingInformation?.join(", ") ??
                  "The agent needs one more detail before it can continue."

                return (
                  <form
                    key={interruptId}
                    onSubmit={(event) =>
                      void answerInterrupt(event, interrupt.id)
                    }
                    className="agent-interrupt"
                  >
                    <div className="agent-avatar agent-avatar--interrupt">
                      <CircleHelp className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2>The agent needs more information</h2>
                      <p>{detail}</p>
                      <label
                        className="sr-only"
                        htmlFor={`interrupt-reply-${interruptId}`}
                      >
                        Reply to the agent
                      </label>
                      <div className="agent-interrupt-controls">
                        <input
                          id={`interrupt-reply-${interruptId}`}
                          value={interruptReply}
                          onChange={(event) =>
                            setInterruptReply(event.target.value)
                          }
                          placeholder="Type your reply"
                          autoComplete="off"
                          required
                        />
                        <Button
                          type="submit"
                          className="agent-resume-button"
                          disabled={!interruptReply.trim() || stream.isLoading}
                        >
                          Continue
                          <ArrowUp className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </form>
                )
              })}

              {visibleError && (
                <div className="agent-error" role="alert">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <p>{visibleError}</p>
                  <button
                    type="button"
                    onClick={() => setActionError(null)}
                    aria-label="Dismiss error message"
                    className="agent-dismiss"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={submit} className="agent-composer">
            <div className="agent-composer-box">
              <label className="sr-only" htmlFor="support-question">
                Describe the customer’s question
              </label>
              <textarea
                ref={composer}
                id="support-question"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="Describe the customer’s question…"
                rows={1}
                className="agent-composer-input"
              />
              {stream.isLoading ? (
                <Button
                  type="button"
                  variant="outline"
                  className="agent-stop-button"
                  onClick={() => void stopRun()}
                >
                  <Pause className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Stop run</span>
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon"
                  disabled={!draft.trim()}
                  className="agent-send-button"
                  aria-label="Submit customer question"
                >
                  <ArrowUp className="size-5" aria-hidden="true" />
                </Button>
              )}
            </div>
            <p className="agent-composer-note">
              Agent responses may be incomplete. Verify important account or
              payment details.
            </p>
          </form>
        </section>

        <aside className="agent-inspector" aria-label="Agent inspector">
          <div className="agent-inspector-heading">
            <div>
              <p className="agent-inspector-eyebrow">Run inspector</p>
              <h2>{panel === "graph" ? "Agent execution" : "Agent state"}</h2>
            </div>
            <div className="agent-inspector-status">
              {stream.isLoading ? (
                <LoaderCircle
                  className="size-4 animate-spin text-primary"
                  aria-hidden="true"
                />
              ) : stream.interrupts.length ? (
                <CircleHelp
                  className="size-4 text-amber-500"
                  aria-hidden="true"
                />
              ) : (
                <Activity className="size-4 text-muted-foreground" />
              )}
              <span>{graphStatusLabel}</span>
            </div>
          </div>

          <div
            className="agent-inspector-tabs"
            role="tablist"
            aria-label="Inspector view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={panel === "graph"}
              aria-controls="inspector-panel"
              onClick={() => setPanel("graph")}
              className="agent-tab"
            >
              <Workflow className="size-4" aria-hidden="true" />
              Graph
              {graph?.nodes.length ? (
                <span className="agent-tab-count">{graph.nodes.length}</span>
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panel === "state"}
              aria-controls="inspector-panel"
              onClick={() => setPanel("state")}
              className="agent-tab"
            >
              <ChevronDown className="size-4" aria-hidden="true" />
              State
            </button>
          </div>

          <div
            id="inspector-panel"
            role="tabpanel"
            className="agent-inspector-panel"
          >
            {panel === "graph" ? (
              <div className="agent-graph-panel">
                <div className="agent-panel-caption">
                  <div>
                    <h3>Workflow topology</h3>
                    <p>
                      {graphStatus === "ready"
                        ? "Nodes and edges from the LangGraph assistant."
                        : "Loading the graph definition from the server."}
                    </p>
                  </div>
                  {graph?.nodes.length ? (
                    <span className="agent-node-count">
                      {completedNodes}/{graph.nodes.length} complete
                    </span>
                  ) : null}
                </div>

                {graphStatus === "loading" && (
                  <div className="agent-inspector-message" role="status">
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Loading assistant graph
                  </div>
                )}
                {graphStatus === "error" && (
                  <div className="agent-inspector-error" role="alert">
                    <AlertCircle
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p>Graph topology is unavailable</p>
                      <span>{graphError}</span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="agent-retry-graph"
                        onClick={() => {
                          setGraphError(null)
                          setGraphStatus("loading")
                          setGraphAttempt((current) => current + 1)
                        }}
                      >
                        Retry graph discovery
                      </Button>
                    </div>
                  </div>
                )}
                {graph && (
                  <GraphCanvas graph={graph} statuses={visibleNodeStatuses} />
                )}
                {taskError && (
                  <p className="agent-task-error" role="status">
                    Task events are unavailable: {taskError}
                  </p>
                )}

                <div className="agent-progress">
                  <div className="agent-progress-label">
                    <span>Run progress</span>
                    <span>
                      {stream.isLoading ? "In progress" : graphStatusLabel}
                    </span>
                  </div>
                  <div
                    className="agent-progress-track"
                    role="progressbar"
                    aria-label="Agent graph progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(graphProgress * 100)}
                  >
                    <div
                      className="agent-progress-value"
                      style={{
                        transform: `scaleX(${graphProgress})`,
                      }}
                    />
                  </div>
                  <div className="agent-metrics">
                    <Metric
                      icon={<GitBranch className="size-3.5" />}
                      label="Intent"
                      value={
                        state.intent
                          ? (intents[state.intent] ?? state.intent)
                          : "Waiting"
                      }
                    />
                    <Metric
                      icon={<Zap className="size-3.5" />}
                      label="Confidence"
                      value={
                        state.confidence != null
                          ? `${Math.round(state.confidence * 100)}%`
                          : "—"
                      }
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="agent-state-panel">
                <div className="agent-panel-caption">
                  <div>
                    <h3>Current state values</h3>
                    <p>Full state snapshot returned by the support graph.</p>
                  </div>
                  <span className="agent-state-live">
                    <span />
                    Live
                  </span>
                </div>
                <pre className="agent-state-json">
                  <code>{JSON.stringify(state, null, 2) ?? "{}"}</code>
                </pre>
              </div>
            )}
          </div>

          <div className="agent-privacy-note">
            <ShieldCheck
              className="size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <p>State visibility</p>
              <span>
                The inspector shows every state value returned by the agent.
                Review it before sharing this screen.
              </span>
            </div>
          </div>

          <div className="agent-server-url">
            <span>Server</span>
            <code>{apiUrl}</code>
          </div>
        </aside>
      </div>
    </main>
  )
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="agent-metric">
      <div>
        {icon}
        <span>{label}</span>
      </div>
      <p title={value}>{value}</p>
    </div>
  )
}

// I want a refund for this product with this order number:65647437
