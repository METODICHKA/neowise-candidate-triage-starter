import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TriagePage } from "../src/pages/triage";
import { useTriageFormStore } from "../src/pages/triage/ui/store/triageFormStore";

const draft = "Спасибо за обращение. Уточним детали заявки.";
const fetchTriage = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchTriage);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addListener: vi.fn(), removeListener: vi.fn() }));
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  useTriageFormStore.setState(useTriageFormStore.getInitialState(), true);
  fetchTriage.mockReset();
  vi.unstubAllGlobals();
});

describe("TriagePage", () => {
  it("validates whitespace and focuses the message without sending a request", async () => {
    const user = userEvent.setup();
    render(<TriagePage />);

    const input = screen.getByRole("textbox", { name: "Текст заявки" });
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));

    expect(await screen.findByText("Введите текст заявки.")).toBeTruthy();
    expect(document.activeElement).toBe(input);
    expect(fetchTriage).not.toHaveBeenCalled();
  });

  it("inserts a question, submits it on demand, then copies and clears the reply", async () => {
    fetchTriage.mockResolvedValueOnce(Response.json({ status: "ready", topic: "pricing", draft }));
    const user = userEvent.setup();
    render(<TriagePage />);

    const question = "Как узнать стоимость услуги?";
    const input = screen.getByRole("textbox", { name: "Текст заявки" });
    await user.click(screen.getByRole("button", { name: question }));

    expect(screen.getByDisplayValue(question)).toBe(input);
    expect(fetchTriage).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));

    expect(await screen.findByText(draft)).toBeTruthy();
    expect(screen.getByText("Стоимость")).toBeTruthy();
    expect(fetchTriage).toHaveBeenCalledWith("/api/triage", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ text: question }),
    }));

    await user.click(screen.getByRole("button", { name: "Копировать" }));
    expect(await screen.findByText("Скопировано")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe(draft);

    await user.click(screen.getByRole("button", { name: "Очистить" }));
    expect(screen.getByDisplayValue("")).toBe(input);
    expect(screen.queryByText(draft)).toBeNull();
    expect(screen.queryByText("Скопировано")).toBeNull();
    expect(document.activeElement).toBe(input);
  });

  it("clears the previous draft while waiting and handles manual review without a duplicate request", async () => {
    let resolveResponse!: (response: Response) => void;
    const pendingResponse = new Promise<Response>((resolve) => { resolveResponse = resolve; });
    fetchTriage
      .mockResolvedValueOnce(Response.json({ status: "ready", topic: "delivery", draft }))
      .mockReturnValueOnce(pendingResponse);
    const user = userEvent.setup();
    render(<TriagePage />);

    await user.type(screen.getByRole("textbox", { name: "Текст заявки" }), "Когда будет доставка?");
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));
    await screen.findByText(draft);
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));

    const submit = await screen.findByRole<HTMLButtonElement>("button", { name: "Разбираем заявку…" });
    expect(submit.disabled).toBe(true);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Текст заявки" }).readOnly).toBe(true);
    expect(screen.queryByText(draft)).toBeNull();
    await user.click(submit);
    expect(fetchTriage).toHaveBeenCalledTimes(2);

    resolveResponse(Response.json({ status: "manual_review", topic: null, draft: null }));
    expect(await screen.findByText("Разберите заявку вручную")).toBeTruthy();
    expect(screen.queryByText(draft)).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Разобрать заявку" }).disabled).toBe(false);
  });

  it("hides the previous result as soon as the request text changes", async () => {
    fetchTriage.mockResolvedValueOnce(Response.json({ status: "ready", topic: "delivery", draft }));
    const user = userEvent.setup();
    render(<TriagePage />);

    const input = screen.getByRole("textbox", { name: "Текст заявки" });
    await user.type(input, "Когда будет доставка?");
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));
    await screen.findByText(draft);

    await user.type(input, " Уточнение");
    expect(screen.queryByText(draft)).toBeNull();
    expect(screen.queryByRole("button", { name: "Копировать" })).toBeNull();
  });

  it("shows the topic without a draft heading or copy button for a blank draft", async () => {
    fetchTriage.mockResolvedValueOnce(Response.json({ status: "ready", topic: "other", draft: "  " }));
    const user = userEvent.setup();
    render(<TriagePage />);

    await user.click(screen.getByRole("button", { name: "Как изменить контактные данные?" }));
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));

    expect(await screen.findByText("Другое")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Черновик ответа" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Копировать" })).toBeNull();
  });

  it("falls back to manual review when the request fails", async () => {
    fetchTriage.mockRejectedValueOnce(new Error("Connection lost"));
    const user = userEvent.setup();
    render(<TriagePage />);

    await user.click(screen.getByRole("button", { name: "Когда будет доставка?" }));
    await user.click(screen.getByRole("button", { name: "Разобрать заявку" }));

    expect(await screen.findByText("Разберите заявку вручную")).toBeTruthy();
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Разобрать заявку" }).disabled)
      .toBe(false));
  });

  it("unlocks the form and cancels a request that never responds", async () => {
    fetchTriage.mockReturnValueOnce(new Promise<Response>(() => {}));
    const user = userEvent.setup();
    render(<TriagePage />);

    const question = "Когда будет доставка?";
    await user.click(screen.getByRole("button", { name: question }));
    const input = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Текст заявки" });
    const clear = screen.getByRole<HTMLButtonElement>("button", { name: "Очистить" });

    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Разобрать заявку" }));
      });

      expect(input.readOnly).toBe(true);
      expect(clear.disabled).toBe(true);

      await act(() => vi.advanceTimersByTimeAsync(1000));

      expect(screen.getByText("Разберите заявку вручную")).toBeTruthy();
      expect(input.readOnly).toBe(false);
      expect(input.value).toBe(question);
      expect(clear.disabled).toBe(false);
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Разобрать заявку" }).disabled).toBe(false);
      expect(fetchTriage.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
