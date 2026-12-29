import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FileText,
  Hash,
  KeyRound,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Radar,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  Sun,
  Upload,
  User,
  UserRoundPlus,
  X,
} from 'lucide-react';

const LUCIDE = {
  vagas: Radar,
  curriculo: FileText,
  guia: BookOpen,
  notificacoes: Bell,
  ajustes: SlidersHorizontal,
  back: ArrowLeft,
  search: Search,
  check: Check,
  upload: Upload,
  install: Download,
  themeAuto: Monitor,
  themeLight: Sun,
  themeDark: Moon,
  external: ExternalLink,
  star: Star,
  switchAccount: UserRoundPlus,
  signOut: LogOut,
  close: X,
  sync: RefreshCw,
  mail: Mail,
  key: KeyRound,
  user: User,
  code: Hash,
};

const SHAPES = {
  vagas: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 12l6-6" />
      <circle className="marca-ponto" cx="18" cy="6" r="2.2" />
    </>
  ),
  curriculo: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M9 12h6M9 16h6M9 8h2" />
    </>
  ),
  guia: (
    <>
      <path d="M12 6c-1.5-1.2-3.5-2-8-2v14c4.5 0 6.5.8 8 2 1.5-1.2 3.5-2 8-2V4c-4.5 0-6.5.8-8 2z" />
      <path d="M12 6v14" />
    </>
  ),
  notificacoes: (
    <>
      <path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z" />
      <path d="M10 21h4" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  upload: (
    <>
      <path d="M12 16V5M7.5 9.5L12 5l4.5 4.5" />
      <path d="M4 15v4h16v-4" />
    </>
  ),
  install: (
    <>
      <path d="M12 4v10M7.5 10l4.5 4.5L16.5 10" />
      <path d="M4 16v4h16v-4" />
    </>
  ),
  theme: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 000-17z" fill="currentColor" />
    </>
  ),
  themeAuto: (
    <>
      <rect x="3" y="4.5" width="18" height="13" rx="2" />
      <path d="M9 21h6M12 17.5V21" />
      <path d="M12 6.5v10a5 5 0 000-10z" fill="currentColor" stroke="none" />
    </>
  ),
  themeLight: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19" />
    </>
  ),
  themeDark: <path d="M20 15.5A8.5 8.5 0 118.5 4a7 7 0 0011.5 11.5z" />,
  themeContrast: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 010-17z" fill="currentColor" stroke="none" />
    </>
  ),
  flagBr: (
    <g stroke="none">
      <rect x="2" y="5" width="20" height="14" rx="2" fill="#009b3a" />
      <polygon points="12,7 19,12 12,17 5,12" fill="#fedf00" />
      <circle cx="12" cy="12" r="3" fill="#002776" />
      <path d="M9.4 13.2c1.7-.9 3.5-1.1 5.2-.5" fill="none" stroke="#fff" strokeWidth="0.8" />
    </g>
  ),
  flagUs: (
    <g stroke="none">
      <rect x="2" y="5" width="20" height="14" rx="2" fill="#fff" />
      <path d="M2 7h20M2 11h20M2 15h20M2 19h20" stroke="#b22234" strokeWidth="2" />
      <rect x="2" y="5" width="9" height="7" rx="2" fill="#3c3b6e" />
      <g fill="#fff">
        <circle cx="4" cy="7" r="0.7" />
        <circle cx="6.5" cy="7" r="0.7" />
        <circle cx="9" cy="7" r="0.7" />
        <circle cx="5.2" cy="9.5" r="0.7" />
        <circle cx="7.8" cy="9.5" r="0.7" />
      </g>
    </g>
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.599.111.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.012 1.838 1.012 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.338 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.207.96-.267 1.8-.399 1.8-.399s.84.132 1.8.399c2.295-1.02 3.3-1.207 3.3-1.207.645 1.653.24 2.873.12 3.176.77.882 1.235 1.54 1.235 2.22 0 4.61-2.807 5.625-5.48 5.92.43.345.815 1.02.815 2.12 0 1.525-.014 2.76-.014 3.14 0 .315.72.69 1.46.843A12.017 12.017 0 0 0 24 12.297c0-6.627-5.37-12-12-12z"
    />
  ),
  linkedin: (
    <path
      fill="currentColor"
      stroke="none"
      d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 110-4.12 2.06 2.06 0 010 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.55C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.72C24 .77 23.2 0 22.22 0z"
    />
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 14v6H4V6h6" />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />,
  switchAccount: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6" />
      <path d="M15 6h6M18.5 3.5L21 6l-2.5 2.5" />
    </>
  ),
  signOut: (
    <>
      <path d="M14 4H5v16h9" />
      <path d="M10 12h10M16.5 8.5L20 12l-3.5 3.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  sync: (
    <>
      <path d="M20 12a8 8 0 11-2.3-5.6" />
      <path d="M20 3v4h-4" />
    </>
  ),
};

export const Icon = ({ name, className }) => {
  const Lucide = LUCIDE[name];
  if (Lucide)
    return <Lucide aria-hidden="true" focusable="false" className={className} data-icon={name} strokeWidth={1.75} />;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className} data-icon={name}>
      {SHAPES[name]}
    </svg>
  );
};
