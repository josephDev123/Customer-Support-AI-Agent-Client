import { useId, useState } from "react"
import { useForm } from "react-hook-form"
import { AlertCircle, Eye, EyeOff, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { signUp } from "@/features/Auth/api/auth-api"
import { Input } from "@/features/Auth/components/ui/input"
import { Label } from "@/features/Auth/components/ui/label"
import { zodResolver } from "@/features/Auth/lib/zod-resolver"
import {
  signUpSchema,
  type SignUpValues,
} from "@/features/Auth/schemas/auth-schema"

export type SignUpFormProps = {
  onSubmit?: (values: SignUpValues) => Promise<void> | void
  onSuccess?: (values: SignUpValues) => void
  onSwitchToSignIn?: () => void
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  return "Unable to create your account right now. Please try again."
}

export function SignUpForm({
  onSubmit,
  onSuccess,
  onSwitchToSignIn,
}: SignUpFormProps) {
  const firstNameId = useId()
  const lastNameId = useId()
  const emailId = useId()
  const passwordId = useId()

  const firstNameErrorId = `${firstNameId}-error`
  const lastNameErrorId = `${lastNameId}-error`
  const emailErrorId = `${emailId}-error`
  const passwordErrorId = `${passwordId}-error`

  const [showPassword, setShowPassword] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
    },
  })

  const handleValidSubmit = async (values: SignUpValues) => {
    setSubmitError(null)
    try {
      await (onSubmit ? onSubmit(values) : signUp(values))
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={firstNameId}>First name</Label>
          <Input
            id={firstNameId}
            type="text"
            placeholder="Jane"
            autoComplete="given-name"
            aria-invalid={Boolean(errors.firstName)}
            aria-describedby={errors.firstName ? firstNameErrorId : undefined}
            {...register("firstName")}
          />
          {errors.firstName ? (
            <p
              id={firstNameErrorId}
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.firstName.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={lastNameId}>Last name</Label>
          <Input
            id={lastNameId}
            type="text"
            placeholder="Doe"
            autoComplete="family-name"
            aria-invalid={Boolean(errors.lastName)}
            aria-describedby={errors.lastName ? lastNameErrorId : undefined}
            {...register("lastName")}
          />
          {errors.lastName ? (
            <p
              id={lastNameErrorId}
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.lastName.message}
            </p>
          ) : null}
        </div>
      </div>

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
            placeholder="At least 8 characters"
            autoComplete="new-password"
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
            Creating account…
          </>
        ) : (
          "Create account"
        )}
      </Button>

      {onSwitchToSignIn ? (
        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToSignIn}
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Sign in
          </button>
        </p>
      ) : null}
    </form>
  )
}
