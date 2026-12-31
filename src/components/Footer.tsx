import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export default function Footer() {
  return (
    <footer className="border-t border-[#e4ddd1] bg-[#13202e] text-[#e7e2d8]">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <BrandLogo dark autoLaunch={false} />
            <p className="max-w-sm text-sm leading-relaxed text-[#c6ced9]">
              Connecting Nanded businesses, workshops, farms, and founders with verified local specialists—contacts stay private until unlocked.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Directory
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#c6ced9]">
              <li>
                <Link href="/experts" className="hover:text-white transition-colors">
                  Experts
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-white transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/submit-problem" className="hover:text-white transition-colors">
                  Submit a Problem
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Account
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#c6ced9]">
              <li>
                <Link href="/user-desk" className="hover:text-white transition-colors">
                  My User Desk
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-white transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-[#9aa6b5] sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              Badges reflect checked ID &amp; degrees; medical, legal &amp; tax work is handled by qualified professionals.
            </span>
          </span>
          <span className="shrink-0">Launcher • Nanded, Maharashtra</span>
        </div>
      </div>
    </footer>
  );
}
