import Button from "./Button";

export function PageHeaderAction({
  variant = "secondary",
  ...props
}) {
  return <Button variant={variant} {...props} />;
}

export default function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
  className = "",
}) {
  return (
    <header
      className={`flex flex-col justify-between gap-4 py-1 sm:flex-row sm:items-center ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
            {Icon && <Icon size={15} aria-hidden="true" />}
            <span>{eyebrow}</span>
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </header>
  );
}
