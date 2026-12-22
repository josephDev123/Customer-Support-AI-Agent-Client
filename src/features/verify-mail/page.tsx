import { type FormEvent, useEffect, useId, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Mail,
  MailCheck,
  Moon,
  Sun,
  Workflow,
} from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/features/Auth/components/ui/input"
import { Label } from "@/features/Auth/components/ui/label"
import { cn } from "@/lib/utils"
import { verifyMail } from "./api/verifyMail-api"

const TOKEN_QUERY_PARAM = "token"
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const PRESS_CLASS =
  "transition-[color,background-color,border-color,transform] duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:translate-y-0 active:scale-[0.97]"

const CARD_ENTER_CLASS =
  "translate-y-0 scale-100 opacity-100 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-2.5 starting:scale-[0.98] starting:opacity-0 motion-reduce:duration-[150ms] motion-reduce:starting:translate-y-0 motion-reduce:starting:scale-100"

const ITEM_ENTER_CLASS =
  "translate-y-0 opacity-100 transition-[opacity,transform] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1.5 starting:opacity-0 motion-reduce:delay-0 motion-reduce:duration-[150ms] motion-reduce:starting:translate-y-0"

const STATUS_ENTER_CLASS =
  "translate-y-0 opacity-100 blur-none transition-[opacity,transform,filter] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 starting:blur-[2px] motion-reduce:transition-opacity motion-reduce:starting:translate-y-0 motion-reduce:starting:blur-none"

const HOVER_PRIMARY_CLASS =
  "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/90"

export type VerifyStatus = "idle" | "submitting" | "success" | "error"
export type ResendStatus = "idle" | "sending" | "sent" | "error"

export type VerifyMailPageProps = {
  /** Called with the trimmed verification token on submit. */
  //   onVerify?: (token: string) => Promise<void> | void
  /** Called with the trimmed email address to resend a verification link. */
  onResend?: (email: string) => Promise<void> | void
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === "string" && error) return error
  return fallback
}

export function VerifyMailPage({ onResend }: VerifyMailPageProps) {
  const { theme, setTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const urlToken = searchParams.get(TOKEN_QUERY_PARAM)?.trim() ?? ""

  const tokenId = useId()
  const tokenHintId = `${tokenId}-hint`
  const tokenErrorId = `${tokenId}-error`
  const resendPanelId = useId()
  const resendEmailId = useId()
  const resendErrorId = `${resendEmailId}-error`
  const resendStatusId = `${resendEmailId}-status`

  const resendEmailRef = useRef<HTMLInputElement>(null)

  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>("idle")
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const [resendOpen, setResendOpen] = useState(false)
  const [resendEmail, setResendEmail] = useState("")
  const [resendStatus, setResendStatus] = useState<ResendStatus>("idle")
  const [resendError, setResendError] = useState<string | null>(null)
  const [sentToEmail, setSentToEmail] = useState<string | null>(null)

  useEffect(() => {
    if (!resendOpen) return
    const frameId = requestAnimationFrame(() => {
      resendEmailRef.current?.focus()
    })
    return () => cancelAnimationFrame(frameId)
  }, [resendOpen])

  const isSubmitting = verifyStatus === "submitting"
  const isResending = resendStatus === "sending"

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    if (!urlToken) {
      setVerifyStatus("error")
      setVerifyError("No verification token found in the URL.")
      return
    }

    setVerifyError(null)

    setVerifyStatus("submitting")
    try {
      await verifyMail(urlToken)
      setVerifyStatus("success")
    } catch (error) {
      setVerifyStatus("error")
      setVerifyError(
        getErrorMessage(
          error,
          "Unable to verify your email right now. Please try again."
        )
      )
    }
  }

  const handleResendEmailChange = (value: string) => {
    setResendEmail(value)
    if (resendStatus === "error" || resendStatus === "sent") {
      setResendStatus("idle")
      setResendError(null)
      setSentToEmail(null)
    }
  }

  const handleResendToggle = () => {
    setResendOpen((open) => !open)
    setResendError(null)
    if (resendStatus === "error") {
      setResendStatus("idle")
    }
  }

  const handleResendSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isResending) return

    const trimmedEmail = resendEmail.trim()
    if (!trimmedEmail) {
      setResendStatus("error")
      setResendError("Please enter your email address.")
      resendEmailRef.current?.focus()
      return
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setResendStatus("error")
      setResendError("Please enter a valid email address.")
      resendEmailRef.current?.focus()
      return
    }

    setResendError(null)
    setSentToEmail(null)

    if (!onResend) {
      // TODO: Handle resend verification email API call here using `trimmedEmail`.
      return
    }

    setResendStatus("sending")
    try {
      await onResend(trimmedEmail)
      setResendStatus("sent")
      setSentToEmail(trimmedEmail)
    } catch (error) {
      setResendStatus("error")
      setResendError(
        getErrorMessage(
          error,
          "Unable to resend the verification email right now. Please try again."
        )
      )
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-y-auto overscroll-y-contain bg-background text-foreground">
      <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:h-[72px] sm:px-6 xl:px-8">
        <Link
          to="/"
          className={cn(
            "flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            PRESS_CLASS
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:size-10">
            <Workflow className="size-4 sm:size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              Joseph Support
            </span>
            <span className="hidden text-xs text-muted-foreground sm:block">
              Customer support workspace
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={PRESS_CLASS}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </Button>
          <Link
            to="/"
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
              PRESS_CLASS
            )}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Back to support</span>
            <span className="sm:hidden">Back</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        <section
          aria-labelledby="verify-mail-title"
          className={cn(
            "mx-auto my-auto w-full max-w-[440px] rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7",
            CARD_ENTER_CLASS
          )}
        >
          {verifyStatus === "success" ? (
            <div className={cn("flex flex-col gap-5", STATUS_ENTER_CLASS)}>
              <div className="flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h1
                  id="verify-mail-title"
                  className="text-xl font-semibold tracking-tight sm:text-2xl"
                >
                  Email verified
                </h1>
                <p className="text-sm leading-6 text-muted-foreground">
                  Your email address has been confirmed. You can head back to
                  the support workspace now.
                </p>
              </div>

              <Link
                to="/"
                className={cn(
                  "inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-10",
                  PRESS_CLASS,
                  HOVER_PRIMARY_CLASS
                )}
              >
                Continue to support
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className={ITEM_ENTER_CLASS}>
                <div className="flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <MailCheck className="size-5" aria-hidden="true" />
                </div>
              </div>

              <div className={cn("space-y-1.5 delay-[45ms]", ITEM_ENTER_CLASS)}>
                <h1
                  id="verify-mail-title"
                  className="text-xl font-semibold tracking-tight sm:text-2xl"
                >
                  Verify your email
                </h1>
                <p className="text-sm leading-6 text-muted-foreground">
                  {urlToken
                    ? "Your verification token was loaded from the link below. Confirm to finish verifying your account."
                    : "No verification token was found in this link. Request a new verification email below."}
                </p>
              </div>

              <form
                onSubmit={handleSubmit}
                noValidate
                className={cn(
                  "flex flex-col gap-4 delay-[85ms]",
                  ITEM_ENTER_CLASS
                )}
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={tokenId}>Verification token</Label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id={tokenId}
                      name="token"
                      type="text"
                      value={urlToken}
                      readOnly
                      placeholder="No token found in URL"
                      spellCheck={false}
                      aria-readonly="true"
                      aria-invalid={verifyStatus === "error"}
                      aria-describedby={
                        verifyError
                          ? `${tokenHintId} ${tokenErrorId}`
                          : tokenHintId
                      }
                      className="h-11 min-w-0 cursor-default bg-muted/50 pr-3 pl-9 font-mono text-foreground/90 sm:h-10"
                    />
                  </div>

                  <p
                    id={tokenHintId}
                    className={cn(
                      "flex items-center gap-1.5 text-xs leading-5",
                      urlToken ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {urlToken ? (
                      <>
                        <CheckCircle2
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Loaded from your verification link (read-only).
                        </span>
                      </>
                    ) : (
                      <span>
                        Open the link from your email or request a new one
                        below.
                      </span>
                    )}
                  </p>

                  {verifyError ? (
                    <div
                      id={tokenErrorId}
                      role="alert"
                      className={cn(
                        "mt-1 flex items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/8 p-3 text-xs leading-5 text-destructive",
                        STATUS_ENTER_CLASS
                      )}
                    >
                      <AlertCircle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <p className="min-w-0 break-words">{verifyError}</p>
                    </div>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={!urlToken || isSubmitting}
                  className={cn(
                    "h-11 w-full sm:h-10",
                    PRESS_CLASS,
                    HOVER_PRIMARY_CLASS
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Verifying…
                    </>
                  ) : (
                    "Verify email"
                  )}
                </Button>
              </form>

              <div
                className={cn(
                  "border-t border-border pt-4 delay-[120ms]",
                  ITEM_ENTER_CLASS
                )}
              >
                <div className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:justify-between sm:text-left">
                  <p className="text-xs text-muted-foreground">
                    Didn&apos;t receive a token?
                  </p>
                  <button
                    type="button"
                    onClick={handleResendToggle}
                    aria-expanded={resendOpen}
                    aria-controls={resendPanelId}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-md px-1.5 text-xs font-medium text-primary underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(hover:hover)_and_(pointer:fine)]:hover:underline",
                      PRESS_CLASS
                    )}
                  >
                    {resendOpen ? "Hide" : "Resend verification email"}
                  </button>
                </div>

                {resendOpen ? (
                  <form
                    id={resendPanelId}
                    onSubmit={handleResendSubmit}
                    noValidate
                    className={cn(
                      "mt-3 flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3.5",
                      "translate-y-0 opacity-100 transition-[opacity,transform] duration-[200ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:duration-[150ms] starting:translate-y-1.5 starting:opacity-0 motion-reduce:starting:translate-y-0"
                    )}
                  >
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={resendEmailId} className="text-xs">
                        Email address
                      </Label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative min-w-0 flex-1">
                          <Mail
                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            ref={resendEmailRef}
                            id={resendEmailId}
                            name="email"
                            type="email"
                            value={resendEmail}
                            onChange={(event) =>
                              handleResendEmailChange(event.target.value)
                            }
                            placeholder="you@example.com"
                            autoComplete="email"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            disabled={isResending}
                            aria-invalid={resendStatus === "error"}
                            aria-describedby={
                              resendError
                                ? resendErrorId
                                : sentToEmail
                                  ? resendStatusId
                                  : undefined
                            }
                            className="h-11 pl-9 sm:h-10"
                          />
                        </div>
                        <Button
                          type="submit"
                          variant="outline"
                          disabled={isResending}
                          className={cn(
                            "h-11 w-full shrink-0 bg-background sm:h-10 sm:w-auto sm:px-4",
                            PRESS_CLASS
                          )}
                        >
                          {isResending ? (
                            <>
                              <LoaderCircle
                                className="size-4 animate-spin"
                                aria-hidden="true"
                              />
                              Sending…
                            </>
                          ) : (
                            "Send link"
                          )}
                        </Button>
                      </div>
                    </div>

                    {resendError ? (
                      <div
                        id={resendErrorId}
                        role="alert"
                        className={cn(
                          "flex items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/8 p-2.5 text-xs leading-5 text-destructive",
                          STATUS_ENTER_CLASS
                        )}
                      >
                        <AlertCircle
                          className="mt-0.5 size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <p className="min-w-0 break-words">{resendError}</p>
                      </div>
                    ) : null}

                    {resendStatus === "sent" && sentToEmail ? (
                      <p
                        id={resendStatusId}
                        role="status"
                        className={cn(
                          "flex items-start gap-2 text-xs leading-5 text-primary",
                          STATUS_ENTER_CLASS
                        )}
                      >
                        <CheckCircle2
                          className="mt-0.5 size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          Verification email sent to{" "}
                          <span className="font-medium">{sentToEmail}</span>.
                        </span>
                      </p>
                    ) : null}
                  </form>
                ) : null}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default VerifyMailPage
