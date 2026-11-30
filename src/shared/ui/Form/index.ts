import { type FormikConfig, type FormikValues, useFormik } from "formik";

export function useForm<Values extends FormikValues>(config: FormikConfig<Values>) {
  const { values, errors, touched, isSubmitting, handleChange, handleBlur, handleSubmit, resetForm, setFieldValue } =
    useFormik(config);

  return {
    formState: { values, errors, touched, isSubmitting },
    formActions: { handleChange, handleBlur, handleSubmit, resetForm, setFieldValue },
  };
}
