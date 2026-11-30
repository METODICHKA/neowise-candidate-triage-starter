const topics = ["delivery", "pricing", "other"] as const;

export type TriageTopic = (typeof topics)[number];
export type TriageResult =
  | { status: "ready"; topic: TriageTopic; draft: string }
  | { status: "manual_review"; topic: null; draft: null };

export function getTriageTopic(value: unknown): TriageTopic | undefined {
  return topics.find((topic) => topic === value);
}

export function hasDraft(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}
