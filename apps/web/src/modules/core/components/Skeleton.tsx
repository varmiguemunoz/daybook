interface Props {
  lines?: number;
  className?: string;
}

export function Skeleton({ lines = 3, className }: Props) {
  return (
    <div className={`skeleton ${className ?? ''}`.trim()} aria-busy="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="skel skeleton-line" style={{ width: `${64 + ((index * 23) % 34)}%` }} />
      ))}
    </div>
  );
}
