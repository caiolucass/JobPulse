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
  avisos: (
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

export const Icon = ({ name }) => (
  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
    {SHAPES[name]}
  </svg>
);
