export const EyeIcon = ({ visible }) =>
    visible ? (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M2 12C4.5 7.5 8 5.5 12 5.5C16 5.5 19.5 7.5 22 12C19.5 16.5 16 18.5 12 18.5C8 18.5 4.5 16.5 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M3 3L21 21" strokeLinecap="round" />
        <path d="M10.6 5.7C11.1 5.6 11.5 5.5 12 5.5C16 5.5 19.5 7.5 22 12C21.1 13.6 20 15 18.7 16" strokeLinecap="round" />
        <path d="M6.6 7.6C4.8 8.8 3.3 10.3 2 12C4.5 16.5 8 18.5 12 18.5C13.9 18.5 15.6 18 17.2 17.1" strokeLinecap="round" />
        <path d="M9.9 9.9C9.3 10.4 9 11.2 9 12C9 13.7 10.3 15 12 15C12.8 15 13.6 14.7 14.1 14.1" strokeLinecap="round" />
      </svg>
    );
