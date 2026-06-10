export default function Badge({ children, variant = "", className = "" }) {
  return <span className={`badge ${variant} ${className}`}>{children}</span>;
}
