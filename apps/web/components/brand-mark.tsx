export default function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <span className="brand-mark-clip" />
      <span className="brand-mark-badge" />
    </span>
  );
}
