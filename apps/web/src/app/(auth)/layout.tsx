"use client";

import Image from "next/image";
import Link from "next/link";
import { AuthProvider } from "@/providers/auth-provider";
import { DothLogo, HorizonRibbon } from "@/components/brand/brand";
import { marketingFonts } from "@/components/marketing/fonts";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <div className={`${marketingFonts} grid min-h-screen bg-background lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]`}>
        <aside className="relative flex flex-col overflow-hidden bg-doth-obsidian text-doth-alabaster">
          <div className="flex items-center justify-between px-5 py-5 lg:px-12 lg:py-10">
            <Link href="/" aria-label="Doth home">
              <DothLogo />
            </Link>
          </div>
          <div className="hidden flex-1 flex-col justify-center px-12 lg:flex">
            <p className="text-[15px] font-semibold text-doth-chartreuse">by SabaothCloud</p>
            <p className="mt-4 max-w-md font-display text-[clamp(2rem,3vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.025em]">
              Describe it. Doth builds it, runs it and hosts it.
            </p>
            <Image src="/art/auth.svg" alt="" width={480} height={500} className="mt-8 w-full max-w-sm xl:max-w-md" />
          </div>
          <HorizonRibbon notches className="mt-auto h-3 sm:h-4 lg:h-11" />
        </aside>

        <main className="flex items-center justify-center px-4 py-10 sm:py-16">
          <div className="w-full max-w-md">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">{children}</div>
            <p className="mt-6 text-center text-xs text-muted-foreground">
              By continuing, you agree to our{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </main>
      </div>
    </AuthProvider>
  );
}
