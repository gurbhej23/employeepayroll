import Button from "./Button";

const actionStyles = {
  view: "rounded-lg p-2 transition text-blue-600 hover:bg-blue-50 !rounded-lg !p-2 !text-blue-600 hover:!bg-blue-50",
  edit: "rounded-lg p-2 transition text-amber-600 hover:bg-amber-50 !rounded-lg !p-2 !text-amber-600 hover:!bg-amber-50",
  delete: "rounded-lg p-2 transition text-red-600 hover:bg-red-50 !rounded-lg !p-2 !text-red-600 hover:!bg-red-50",
};

export default function IconButton({
  icon,
  action,
  label,
  title = label,
  variant = "ghost",
  size = "icon",
  className = "",
  ...props
}) {
  return (
    <Button
      {...props}
      icon={icon}
      size={size}
      variant={variant}
      aria-label={label || props["aria-label"] || title}
      title={title}
      className={`${actionStyles[action] || ""} ${action ? "!h-9 !w-9 !p-2" : ""} ${className}`}
    />
  );
}
