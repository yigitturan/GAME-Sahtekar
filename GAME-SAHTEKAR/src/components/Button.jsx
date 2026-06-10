export default function Button({
  children,
  variant = "primary",
  size,
  className = "",
  ...props
}) {
  const classes = [
    "btn",
    variant !== "primary" ? variant : "",
    size === "small" ? "small" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
