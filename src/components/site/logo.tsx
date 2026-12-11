import Link from "next/link";
import clsx from "clsx";

/** The mark: a page with a folded corner, the thing we turn into a website. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={clsx("h-7 w-7 shrink-0", className)}>
      <rect width="24" height="24" rx="6" className="fill-brand" />
      <path d="M7 5.5h7l3.5 3.5v9.5H7z" className="fill-white" />
      <path d="M14 5.5V9h3.5" className="fill-none stroke-brand" strokeWidth="1.2" />
      <path d="M9.5 12.5h5.5M9.5 15h3.5" className="stroke-brand" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ href = "/", className, label = "Portfolio OS home" }: { href?: string; className?: string; label?: string }) {
  return (
    <Link href={href} aria-label={label} className={clsx("flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand", className)}>
      <LogoMark />
      <span className="whitespace-nowrap text-[17px] font-semibold tracking-tight text-neutral-900">Portfolio OS</span>
    </Link>
  );
}
