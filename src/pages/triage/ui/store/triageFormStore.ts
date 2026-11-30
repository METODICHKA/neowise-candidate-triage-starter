import { create } from "zustand";
import { hasDraft, requestTriage, type TriageResult } from "../../../../entities/triage";

type TriageFormStore = {
  result: TriageResult | null;
  copyFeedback: string | null;
  submitRequest: (text: string) => Promise<void>;
  clearResult: () => void;
  copyDraft: () => Promise<void>;
};

export const useTriageFormStore = create<TriageFormStore>((set, get) => ({
  result: null,
  copyFeedback: null,

  async submitRequest(text) {
    get().clearResult();
    set({ result: await requestTriage(text) });
  },

  clearResult() {
    set({ result: null, copyFeedback: null });
  },

  async copyDraft() {
    const { result } = get();
    if (result?.status !== "ready" || !hasDraft(result.draft)) return;

    let copyFeedback;
    try {
      await navigator.clipboard.writeText(result.draft);
      copyFeedback = "Скопировано";
    } catch {
      copyFeedback = "Не удалось скопировать черновик";
    }
    set((store) => store.result === result ? { copyFeedback } : store);
  },
}));
