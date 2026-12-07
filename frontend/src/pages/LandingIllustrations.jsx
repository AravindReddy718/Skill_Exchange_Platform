export function CodingIllustration({ size = 76 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="80" height="80" rx="16" fill="var(--accent-mint-soft)" />
      {/* Shoulders */}
      <path
        d="M18 68C18 55.8497 27.8497 46 40 46C52.1503 46 62 55.8497 62 68"
        fill="#0D9488"
      />
      {/* Head */}
      <circle cx="40" cy="31" r="12" fill="#FDBA8C" />
      {/* Hair */}
      <path
        d="M28 30C28 22.8203 33.3726 17 40 17C46.6274 17 52 22.8203 52 30C50 26.5 46 25 40 25C34 25 30 26.5 28 30Z"
        fill="#334155"
      />
      {/* Eyes */}
      <circle cx="36" cy="31.5" r="1.4" fill="#1E293B" />
      <circle cx="44" cy="31.5" r="1.4" fill="#1E293B" />
      {/* Smile */}
      <path
        d="M36.5 35.5C37.5 36.8 42.5 36.8 43.5 35.5"
        stroke="#9A3412"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Laptop */}
      <rect x="23" y="51" width="34" height="20" rx="3" fill="#1E293B" />
      <rect x="25.5" y="53.5" width="29" height="15" rx="1.5" fill="#F8FAFC" />
      <path
        d="M35 61L32 58.5L35 56M45 56L48 58.5L45 61M41.5 55.5L38.5 62"
        stroke="#0D9488"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MusicIllustration({ size = 76 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="80" height="80" rx="16" fill="var(--accent-amber-soft)" />
      {/* Shoulders */}
      <path
        d="M18 68C18 55.8497 27.8497 46 40 46C52.1503 46 62 55.8497 62 68"
        fill="#D97706"
      />
      {/* Head */}
      <circle cx="40" cy="32" r="12" fill="#F5C396" />
      {/* Hair */}
      <path
        d="M27 32C27 23.5 32.8 18 40 18C47.2 18 53 23.5 53 32C53 35 52 38 50.5 40C50 32 46 26 40 26C34 26 30 32 29.5 40C28 38 27 35 27 32Z"
        fill="#1E293B"
      />
      {/* Headphones */}
      <path
        d="M25.5 33C25.5 23.5 32 16.5 40 16.5C48 16.5 54.5 23.5 54.5 33"
        stroke="#0F172A"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="23" y="29" width="5" height="10" rx="2.5" fill="#0D9488" />
      <rect x="52" y="29" width="5" height="10" rx="2.5" fill="#0D9488" />
      {/* Eyes & Smile */}
      <circle cx="36" cy="33" r="1.4" fill="#1E293B" />
      <circle cx="44" cy="33" r="1.4" fill="#1E293B" />
      <path
        d="M36.5 37C37.8 38.4 42.2 38.4 43.5 37"
        stroke="#9A3412"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Music note */}
      <path
        d="M60 22V14L67 12.5V20.5"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="58.5" cy="22.5" r="2" fill="#D97706" />
      <circle cx="65.5" cy="21" r="2" fill="#D97706" />
    </svg>
  );
}

export function AlexAvatar({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill="var(--accent-mint-soft)" />
      <path
        d="M10 40C10 32.8203 15.3726 27 22 27C28.6274 27 34 32.8203 34 40"
        fill="#0D9488"
      />
      <circle cx="22" cy="18" r="7" fill="#FDBA8C" />
      <path
        d="M15 17.5C15 13.3579 18.134 10 22 10C25.866 10 29 13.3579 29 17.5C27.5 15.5 25 14.5 22 14.5C19 14.5 16.5 15.5 15 17.5Z"
        fill="#334155"
      />
      <circle cx="19.5" cy="18.5" r="1" fill="#1E293B" />
      <circle cx="24.5" cy="18.5" r="1" fill="#1E293B" />
      <path
        d="M20 21C21 22 23 22 24 21"
        stroke="#9A3412"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SarahAvatar({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill="var(--accent-amber-soft)" />
      <path
        d="M10 40C10 32.8203 15.3726 27 22 27C28.6274 27 34 32.8203 34 40"
        fill="#D97706"
      />
      <path
        d="M13.5 22C13.5 14 17 10 22 10C27 10 30.5 14 30.5 22C30.5 25 29.5 27 28 28.5H16C14.5 27 13.5 25 13.5 22Z"
        fill="#475569"
      />
      <circle cx="22" cy="18.5" r="6.5" fill="#F5C396" />
      <circle cx="19.8" cy="18.8" r="1" fill="#1E293B" />
      <circle cx="24.2" cy="18.8" r="1" fill="#1E293B" />
      <path
        d="M20 21.2C21 22.1 23 22.1 24 21.2"
        stroke="#9A3412"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AlexVideoIllustration({ size = 112 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="120" height="120" rx="20" fill="var(--accent-mint-soft)" />
      {/* Desk */}
      <rect x="14" y="92" width="92" height="8" rx="4" fill="#CBD5E1" />
      {/* Body */}
      <path
        d="M32 92C32 76.536 44.536 64 60 64C75.464 64 88 76.536 88 92"
        fill="#0D9488"
      />
      {/* Waving hand */}
      <path
        d="M28 74C24 68 23 60 27 56C30 53 34 57 35 63"
        stroke="#FDBA8C"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Head */}
      <circle cx="60" cy="44" r="17" fill="#FDBA8C" />
      <path
        d="M43 42C43 32.0589 50.6112 24 60 24C69.3888 24 77 32.0589 77 42C74 37.5 68 35 60 35C52 35 46 37.5 43 42Z"
        fill="#334155"
      />
      <circle cx="54" cy="45" r="2" fill="#1E293B" />
      <circle cx="66" cy="45" r="2" fill="#1E293B" />
      <path
        d="M55 51C57 53 63 53 65 51"
        stroke="#9A3412"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Laptop */}
      <rect x="42" y="72" width="36" height="20" rx="3" fill="#1E293B" />
      <circle cx="60" cy="82" r="2.2" fill="#94A3B8" />
    </svg>
  );
}

export function SarahVideoIllustration({ size = 112 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="120" height="120" rx="20" fill="var(--accent-amber-soft)" />
      {/* Desk */}
      <rect x="14" y="92" width="92" height="8" rx="4" fill="#CBD5E1" />
      {/* Hair back */}
      <path
        d="M39 54C39 34 48 25 60 25C72 25 81 34 81 54C81 62 78 68 74 72H46C42 68 39 62 39 54Z"
        fill="#475569"
      />
      {/* Body */}
      <path
        d="M32 92C32 76.536 44.536 64 60 64C75.464 64 88 76.536 88 92"
        fill="#D97706"
      />
      {/* Head */}
      <circle cx="60" cy="45" r="16" fill="#F5C396" />
      <circle cx="54.5" cy="46" r="2" fill="#1E293B" />
      <circle cx="65.5" cy="46" r="2" fill="#1E293B" />
      <path
        d="M55.5 51.5C57.5 53.3 62.5 53.3 64.5 51.5"
        stroke="#9A3412"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Laptop */}
      <rect x="42" y="72" width="36" height="20" rx="3" fill="#334155" />
      <circle cx="60" cy="82" r="2.2" fill="#CBD5E1" />
    </svg>
  );
}
