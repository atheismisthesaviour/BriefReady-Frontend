import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
}

export function BrandLogo({ href = "/", size = "md" }: BrandLogoProps) {
  const iconBox = size === "sm" ? "h-8 w-8 rounded-xl" : "h-9 w-9 rounded-xl";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus:outline-none"
      aria-label="BriefReady Home"
    >
      <span
        className={`${iconBox} bg-[#B9512D] text-[#FFFDF9] inline-flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="4"
            y="3"
            width="13"
            height="17"
            rx="3"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M8 8h5M8 12h6M8 16h3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="18.5" cy="17.5" r="3.5" fill="#F8F0E3" />
          <path
            d="M17.2 17.5l1 1 1.8-1.9"
            stroke="#B9512D"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`${textSize} font-extrabold tracking-tight text-[#292A27]`}
      >
        Brief<span className="text-[#B9512D]">Ready</span>
      </span>
    </Link>
  );
}
