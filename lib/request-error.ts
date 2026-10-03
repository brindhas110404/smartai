// Turns an axios error into a message for a toast.
export function requestErrorMessage(error: any, fallback: string) {
  const status = error?.response?.status;
  if (status === 429) return "You're sending requests too quickly. Wait a minute and try again.";
  if (status === 413) return "That file is too large. Try a smaller image.";
  if (status === 400 && typeof error?.response?.data === "string") return error.response.data;
  return fallback;
}
