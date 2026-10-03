"use client";

import { useAuth } from "@clerk/nextjs";
import Link from "next/link";

import { LogoMark } from "@/components/logo";
import { REPO_URL } from "./landing-navbar";

export const LandingFooter = () => {
  const { isSignedIn } = useAuth();

  return (
    <footer className="border-t px-4 sm:px-6 py-8 flex flex-col sm:flex-row gap-4 items-center justify-between text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <LogoMark className="h-5 w-5 text-foreground" />
        Built with Next.js, Gemini, and Cloudflare Workers AI
      </span>
      <div className="flex gap-x-5">
        <Link href="#tools" className="hover:text-foreground transition-colors">Tools</Link>
        <Link href="#pricing" className="hover:text-foreground transition-colors">Pricing</Link>
        <Link href={isSignedIn ? "/dashboard" : "/sign-in"} className="hover:text-foreground transition-colors">
          {isSignedIn ? "Dashboard" : "Sign in"}
        </Link>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">
          GitHub
        </a>
      </div>
    </footer>
  );
};
