import type {
  FieldError,
  FieldErrors,
  FieldValues,
  Resolver,
} from "react-hook-form"
import type { z } from "zod"

export function zodResolver<TValues extends FieldValues>(
  schema: z.ZodType<TValues>
): Resolver<TValues> {
  return async (values) => {
    const result = schema.safeParse(values)

    if (result.success) {
      return {
        values: result.data,
        errors: {},
      }
    }

    const errors: Record<string, FieldError> = {}

    for (const issue of result.error.issues) {
      const path = issue.path.join(".")
      if (!path || path in errors) continue

      errors[path] = {
        type: issue.code,
        message: issue.message,
      }
    }

    return {
      values: {},
      errors: errors as FieldErrors<TValues>,
    }
  }
}
