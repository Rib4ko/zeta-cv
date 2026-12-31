import { Logo } from "./Logo";

/** The top of the pages outside the app. A plain link, because the next page may be in another language. */
export function SiteHeader({ home }: { home: string }) {
  return (
    <header className="border-b border-line">
      <a href={home} className="mx-auto flex min-h-14 max-w-[680px] items-center px-4">
        <Logo className="h-4 w-auto" />
      </a>
    </header>
  );
}
