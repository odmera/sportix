import type { SVGProps } from "react";

export function LixpresLogo(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            width="100"
            height="100"
            {...props}
        >
            <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 1 }} />
                    <stop offset="100%" style={{ stopColor: 'hsl(var(--accent))', stopOpacity: 1 }} />
                </linearGradient>
            </defs>
            <path
                d="M50 10 L90 50 L50 90 L10 50 Z"
                fill="url(#grad1)"
            />
            <path
                d="M30 30 L70 30 L70 70 L30 70 Z"
                fill="hsl(var(--background))"
            />
            <text
                x="50"
                y="58"
                fontFamily="Poppins, sans-serif"
                fontSize="40"
                fontWeight="bold"
                fill="url(#grad1)"
                textAnchor="middle"
            >
                L
            </text>
        </svg>
    );
}


export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M14.29 14.29a2 2 0 0 1-2.82 0L7 10" />
      <path d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z" />
      <path d="M12 12a6 6 0 0 0 6 6" />
      <path d="M7 10a2 2 0 0 1 0-2.83" />
    </svg>
  );
}
