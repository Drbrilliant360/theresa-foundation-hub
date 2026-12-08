import type { z } from "zod";

/** Input validator for server functions that reports the first problem in plain words. */
export function validate<S extends z.ZodTypeAny>(schema: S) {
  return (input: unknown): z.infer<S> => {
    const result = schema.safeParse(input);
    if (result.success) return result.data;
    const issue = result.error.issues[0];
    const field = issue?.path.join(".");
    throw new Error(field ? `${field}: ${issue?.message}` : (issue?.message ?? "Invalid input"));
  };
}
