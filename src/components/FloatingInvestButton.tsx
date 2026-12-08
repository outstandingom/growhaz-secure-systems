export const FloatingInvestButton = () => {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-2">
      <a
        href="https://wa.me/919425659504?text=Hi%20GrowHaz%2C%20I%27d%20like%20to%20know%20more."
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center gap-2 focus:outline-none"
        aria-label="Chat with GrowHaz on WhatsApp"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-teal-400 to-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all duration-300 hover:-translate-y-1 hover:scale-110 hover:shadow-[0_0_25px_rgba(6,182,212,0.6)]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12.04 2a9.93 9.93 0 0 0-8.48 15.1L2 22l5.04-1.32A9.93 9.93 0 1 0 12.04 2Zm0 18.06a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-2.99.78.8-2.91-.2-.3a8.12 8.12 0 1 1 6.82 3.74Zm4.45-6.08c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.92-1.18-.71-.63-1.19-1.42-1.33-1.66-.14-.24-.01-.37.1-.49.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.46-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.15 1.51.09.46-.07 1.43-.59 1.63-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z" />
          </svg>
        </span>
        <span className="text-xs font-semibold tracking-wide text-cyan-50 bg-[#0B1120]/90 border border-cyan-500/30 px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md">
          Chat Now
        </span>
      </a>
    </div>
  );
};
