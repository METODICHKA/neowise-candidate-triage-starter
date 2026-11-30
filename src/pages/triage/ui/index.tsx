import { Alert, Button, Form, Input, Tag } from "antd";
import { hasDraft, type TriageTopic } from "../../../entities/triage";
import { useTriageForm } from "./hooks/useTriageForm";
import { useTriageFormStore } from "./store/triageFormStore";

const topicLabels = {
  delivery: "Доставка",
  pricing: "Стоимость",
  other: "Другое",
} satisfies Record<TriageTopic, string>;

const questions = [
  "Когда будет доставка?",
  "Как узнать стоимость услуги?",
  "Как изменить контактные данные?",
];

export function TriagePage() {
  const { formState, messageRef, handleSubmit, handleMessageChange, handleSelectQuestion, handleClear, handleBlur } =
    useTriageForm();
  const result = useTriageFormStore((store) => store.result);
  const copyFeedback = useTriageFormStore((store) => store.copyFeedback);
  const handleCopyDraft = useTriageFormStore((store) => store.copyDraft);
  const isSubmitting = formState.isSubmitting;
  const submitLabel = isSubmitting ? "Разбираем заявку…" : "Разобрать заявку";
  const messageError = formState.touched.message ? formState.errors.message : undefined;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 text-slate-900 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <header className="mb-7">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Входящие заявки</h1>
          <p className="mt-2 text-base leading-7 text-slate-600">
            Вставьте текст заявки, чтобы получить тему и черновик ответа.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-5 sm:p-7">
            <Form.Item
              htmlFor="message"
              label="Текст заявки"
              layout="vertical"
              className="mb-0!"
              validateStatus={messageError ? "error" : undefined}
              help={messageError ? <span id="message-error" role="alert">{messageError}</span> : undefined}
            >
              <Input.TextArea
                id="message"
                name="message"
                rows={6}
                size="large"
                ref={messageRef}
                value={formState.values.message}
                onChange={handleMessageChange}
                onBlur={handleBlur}
                readOnly={isSubmitting}
                placeholder="Например, когда будет доставка?"
                aria-invalid={Boolean(messageError)}
                aria-describedby={messageError ? "message-error" : undefined}
              />
            </Form.Item>
            <div className="mt-4" role="group" aria-labelledby="faq-label">
              <p id="faq-label" className="mb-2 text-sm font-medium text-slate-600">
                Часто задаваемые вопросы
              </p>
              <div className="flex flex-wrap gap-2">
                {questions.map((question) => (
                  <Button
                    key={question}
                    htmlType="button"
                    size="small"
                    disabled={isSubmitting}
                    onClick={() => handleSelectQuestion(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <Button htmlType="button" size="large" disabled={isSubmitting} onClick={handleClear}>
              Очистить
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              loading={isSubmitting}
              disabled={isSubmitting}
              aria-label={submitLabel}
            >
              {submitLabel}
            </Button>
          </div>
        </form>

        <div id="result" aria-live="polite">
          {result?.status === "ready" && (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-600">Тема заявки</span>
                <Tag color="green">{topicLabels[result.topic]}</Tag>
              </div>
              {hasDraft(result.draft) && (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">Черновик ответа</h2>
                    <Button htmlType="button" size="small" onClick={handleCopyDraft}>
                      Копировать
                    </Button>
                  </div>
                  <p className="mt-2 rounded-xl bg-slate-50 p-4 leading-7 whitespace-pre-wrap break-words">
                    {result.draft}
                  </p>
                  {copyFeedback && <p className="mt-2 text-sm text-slate-600">{copyFeedback}</p>}
                </>
              )}
            </section>
          )}
          {result?.status === "manual_review" && (
            <Alert
              className="mt-5"
              type="warning"
              showIcon
              title="Разберите заявку вручную"
              description="Автоматический разбор недоступен."
            />
          )}
        </div>
      </div>
    </main>
  );
}
