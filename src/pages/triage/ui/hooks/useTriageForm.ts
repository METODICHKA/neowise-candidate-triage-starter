import { type ChangeEvent, type ComponentRef, type SubmitEvent, useRef } from "react";
import type { Input } from "antd";
import { type InferType, object, string } from "yup";
import { useForm } from "../../../../shared/ui/Form";
import { useTriageFormStore } from "../store/triageFormStore";

const triageFormSchema = object({ message: string().trim().required("Введите текст заявки.") });
const initialValues: InferType<typeof triageFormSchema> = { message: "" };

export function useTriageForm() {
  const messageRef = useRef<ComponentRef<typeof Input.TextArea>>(null);
  const submitRequest = useTriageFormStore((store) => store.submitRequest);
  const clearResult = useTriageFormStore((store) => store.clearResult);
  const { formState, formActions } = useForm({
    initialValues,
    validationSchema: triageFormSchema,
    onSubmit: ({ message }) => submitRequest(message.trim()),
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formState.isSubmitting) return;

    if (!formState.values.message.trim()) messageRef.current?.focus();
    formActions.handleSubmit(event);
  }

  function handleMessageChange(event: ChangeEvent<HTMLTextAreaElement>) {
    clearResult();
    formActions.handleChange(event);
  }

  function handleSelectQuestion(question: string) {
    clearResult();
    void formActions.setFieldValue("message", question);
    messageRef.current?.focus();
  }

  function handleClear() {
    clearResult();
    formActions.resetForm();
    messageRef.current?.focus();
  }

  return {
    formState,
    messageRef,
    handleSubmit,
    handleMessageChange,
    handleSelectQuestion,
    handleClear,
    handleBlur: formActions.handleBlur,
  };
}
