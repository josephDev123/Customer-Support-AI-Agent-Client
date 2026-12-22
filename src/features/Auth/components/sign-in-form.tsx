import { useId, useState } from "react"
import { useForm } from "react-hook-form"
import { AlertCircle, Eye, EyeOff, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { signIn } from "@/features/Auth/api/auth-api"
import { Input } from "@/features/Auth/components/ui/input"
import { Label } from "@/features/Auth/components/ui/label"
import { zodResolver } from "@/features/Auth/lib/zod-resolver"
import {
  signInSchema,
  type SignInValues,
} from "@/features/Auth/schemas/auth-schema"

export type SignInFormProps = {
  onSubmit?: (values: SignInValues) => Promise<void> | void
  onSuccess?: (values: SignInValues) => void
  onSwitchToSignUp?: () => void
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  return "Unable to sign in right now. Please try again."
}

export function SignInForm({
  onSubmit,
  onSuccess,
  onSwitchToSignUp,
}: SignInFormProps) {
  const emailId = useId()
  const passwordId = useId()
  const emailErrorId = `${emailId}-error`
  const passwordErrorId = `${passwordId}-error`

  const [showPassword, setShowPassword] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const handleValidSubmit = async (values: SignInValues) => {
    setSubmitError(null)
    try {
      await (onSubmit ? onSubmit(values) : signIn(values))
      onSuccess?.(values)
    } catch (error) {
      setSubmitError(getErrorMessage(error))
    }
  }

  return (
    <form
      onSubmit={handleSubmit(handleValidSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/35 bg-destructive/8 p-3 text-xs leading-5 text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={emailId}>Email</Label>
        <Input
          id={emailId}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? emailErrorId : undefined}
          {...register("email")}
        />
        {errors.email ? (
          <p
            id={emailErrorId}
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={passwordId}>Password</Label>
        <div className="relative">
          <Input
            id={passwordId}
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            className="pr-10"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? passwordErrorId : undefined}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p
            id={passwordErrorId}
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        size="lg"
        className="mt-1 h-10 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>

      {onSwitchToSignUp ? (
        <p className="text-center text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignUp}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Sign up
          </button>
        </p>
      ) : null}
    </form>
  )
}
