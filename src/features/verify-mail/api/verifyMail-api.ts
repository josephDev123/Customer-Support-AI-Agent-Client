export async function verifyMail(values: string): Promise<void> {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ token: values }),
  })

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      result?.message ??
      (response.status === 404
        ? "The requested resource could not be found."
        : "Unable to sign in. Please try again.")

    throw new Error(message)
  }

  return result
}
