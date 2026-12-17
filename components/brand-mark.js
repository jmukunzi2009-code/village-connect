export default function BrandMark({ size = 40, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-grid shrink-0 place-items-center rounded-full border border-current/70 font-serif italic leading-none ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.58 }}
    >
      <span className="-translate-y-px">V</span>
      <span className="absolute right-[7%] top-[7%] h-[13%] w-[13%] rounded-full bg-[#f4a052] ring-2 ring-white" />
    </span>
  );
}
