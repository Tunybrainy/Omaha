import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function FieldShell({ label, error, hint, required, htmlFor, children, className }: FieldShellProps) {
  return (
    <div className={cn('w-full', className)}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-1 text-danger">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputProps extends ComponentProps<'input'> {
  label: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export function Input({ label, error, hint, wrapperClassName, className, id, required, ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell
      label={label}
      error={error}
      hint={hint}
      required={required}
      htmlFor={inputId}
      className={wrapperClassName}
    >
      <input
        id={inputId}
        className={cn('field', error && 'border-danger', className)}
        aria-invalid={Boolean(error) || undefined}
        required={required}
        {...props}
      />
    </FieldShell>
  );
}

interface TextareaProps extends ComponentProps<'textarea'> {
  label: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export function Textarea({ label, error, hint, wrapperClassName, className, id, required, ...props }: TextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell
      label={label}
      error={error}
      hint={hint}
      required={required}
      htmlFor={inputId}
      className={wrapperClassName}
    >
      <textarea
        id={inputId}
        className={cn('field min-h-28 resize-y', error && 'border-danger', className)}
        aria-invalid={Boolean(error) || undefined}
        required={required}
        {...props}
      />
    </FieldShell>
  );
}

interface SelectProps extends ComponentProps<'select'> {
  label: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
  children: ReactNode;
}

export function Select({ label, error, hint, wrapperClassName, className, id, required, children, ...props }: SelectProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell
      label={label}
      error={error}
      hint={hint}
      required={required}
      htmlFor={inputId}
      className={wrapperClassName}
    >
      <select
        id={inputId}
        className={cn('field appearance-none', error && 'border-danger', className)}
        aria-invalid={Boolean(error) || undefined}
        required={required}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}
