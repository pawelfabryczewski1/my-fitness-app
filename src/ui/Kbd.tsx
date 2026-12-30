/** A key on the keyboard. Screen readers skip it: the button it belongs to already says what it does. */
export const Kbd = ({ children }: { children: string }) => (
  <kbd aria-hidden className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-current/40 px-1.5 font-sans text-[13px] leading-none font-semibold opacity-80">{children}</kbd>
);
