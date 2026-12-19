import type { SVGProps } from "react";

// The site mark. Colours come from the view: the hexagon and the letters take the ink, the two brackets take the spot.
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 360 360" fill="currentColor" fillRule="evenodd" aria-hidden="true" {...props}>
      <path d="M180 10 328 95V265L180 350 32 265V95Z" fill="none" stroke="currentColor" strokeWidth="20" strokeLinejoin="round" />
      <path
        fill="var(--spot)"
        d="M114 145.5V110C114 84 126 71.25 151 71.25H239.5V91.5H170C159.5 91.5 154.5 97.5 154.5 109V145.5ZM243.5 217.25V252C243.5 277.5 231.5 290 207 290H118.25V269.75H187C198 269.75 203 264 203 252V217.25Z"
      />
      <path d="M91.25 204V157.5H149.25V180.5Q149.25 186.25 143.5 186.25H135.75L146 196.5C151.5 202 144 209.75 138 204.25L119.25 186.25H102.75V204ZM102.75 169V175H134.75C138.75 175 138.75 169 134.75 169Z" />
      <path d="M214.5 157.5H161.75Q155.75 157.5 155.75 163.5V204H209.25C216.75 204 216.75 192.5 209.25 192.5H170.5C166.25 192.5 166.25 186.25 170.5 186.25H214.5V175H170.5C166.25 175 166.25 169 170.5 169H214.5Z" />
      <path d="M221.5 186.25V163C221.5 155.25 233 155.25 233 163V175H267.75V157.5H279.25V178.5Q279.25 186.25 271.5 186.25H256.25V199.25C256.25 207 244.75 207 244.75 199.25V186.25Z" />
    </svg>
  );
}
