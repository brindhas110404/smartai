"use client";

import { useAuth } from "@clerk/nextjs";
import { Github } from "lucide-react";
import Link from "next/link";

import { Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ThemedUserButton } from "@/components/themed-user-button";
import { Button } from "./ui/button";

export const REPO_URL = "https://github.com/brindhas110404/smartai";

export const LandingNabvbar = () => {
  const { isSignedIn } = useAuth();

  return (
    <nav className="px-4 sm:px-6 py-4 flex items-center justify-between gap-x-4" aria-label="Main">
      <Link href="/" aria-label="SmartAI home">
        <Wordmark />
      </Link>
      <div className="flex items-center gap-x-1 sm:gap-x-2">
        <Link href="#tools" className="hidden sm:block px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          Tools
        </Link>
        <Link href="#how-it-works" className="hidden md:block px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          How it works
        </Link>
        <Link href="#pricing" className="hidden md:block px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          Pricing
        </Link>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="Source code on GitHub"
          className="hidden sm:block p-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Github className="w-5 h-5" />
        </a>
        <ThemeToggle />
        {!isSignedIn && (
          <Link href="/sign-in">
            <Button variant="ghost" className="rounded-full px-3 sm:px-4">
              Log in
            </Button>
          </Link>
        )}
        <Link href={isSignedIn ? "/dashboard" : "/sign-up"}>
          <Button className="rounded-full" variant={isSignedIn ? "outline" : "default"}>
            {isSignedIn ? "Open dashboard" : "Sign up"}
          </Button>
        </Link>
        {isSignedIn && (
          <div className="ml-1 flex items-center" title="You're signed in">
            <ThemedUserButton />
          </div>
        )}
      </div>
    </nav>
  );
};
