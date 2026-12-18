import "./NavoraIcon.css";

interface NavoraIconProps {
  size?: number;
  className?: string;
}

export default function NavoraIcon({
  size = 44,
  className = "",
}: NavoraIconProps) {
  return (
    <div
      className={`navora-icon ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.6,
      }}
      aria-hidden="true"
    >
      N
    </div>
  );
}
