import Link from "next/link";
export function StaffBrand() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight text-primary"
    >
      <svg
        width="37"
        height="32"
        viewBox="0 0 64 50"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 36C7 5 56 5 57 36M3 36h58l-6 7H9zM32 13V8m-4-1h8M16 29q2-6 8-8" />
      </svg>
      Chez Lina
    </Link>
  );
}
