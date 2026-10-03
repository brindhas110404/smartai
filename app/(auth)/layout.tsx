import Link from "next/link";

import { Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const AuthLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-full flex flex-col bg-background">
    <header className="flex items-center justify-between px-4 sm:px-6 py-4">
      <Link href="/" aria-label="SmartAI home page">
        <Wordmark />
      </Link>
      <ThemeToggle />
    </header>
    <main className="flex-1 flex items-center justify-center px-4 pb-16">{children}</main>
  </div>
);

export default AuthLayout;
