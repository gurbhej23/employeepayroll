export function Card({
  as: Component = "section",
  className = "",
  children,
  ...props
}) {
  return (
    <Component
      className={`min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 ${className}`}
    >
      <div className="min-w-0">
        {title && (
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
        )}
        {description && (
          <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className = "", children, ...props }) {
  return (
    <div className={`p-5 sm:p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}
