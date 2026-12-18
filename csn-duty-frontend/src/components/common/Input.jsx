export default function Input({
  label,
  id,
  error,
  required = false,
  className = '',
  ...props
}) {
  const inputId = id || props.name;

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label} {required && <span style={{ color: 'var(--danger-700)' }}>*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`form-control ${className}`.trim()}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}
