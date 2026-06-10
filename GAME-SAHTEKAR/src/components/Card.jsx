export default function Card({ children, glow = false, className = "", ...props }) {
  return (
    <div className={`card ${glow ? "glow" : ""} ${className}`} {...props}>
      {children}
    </div>
  );
}
