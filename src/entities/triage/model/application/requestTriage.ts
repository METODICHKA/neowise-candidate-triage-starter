import { postTriage } from "../../../../shared/api/index.js";
import { getTriageTopic, type TriageResult } from "../domain/triageResult.js";

export async function requestTriage(text: string): Promise<TriageResult> {
  const response = await postTriage(text).catch(() => null);
  if (response && typeof response === "object" && "status" in response && response.status === "ready") {
    const topic = "topic" in response ? getTriageTopic(response.topic) : undefined;
    if (topic) {
      const draft = "draft" in response && typeof response.draft === "string" ? response.draft : "";
      return { status: "ready", topic, draft };
    }
  }
  return { status: "manual_review", topic: null, draft: null };
}
