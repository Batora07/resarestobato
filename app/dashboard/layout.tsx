import type { ReactNode } from "react";
import { StaffBrand } from "../staff-brand";
import { Logout } from "./logout";
import "./staff.css";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="staff mx-auto max-w-3xl has-[.service-day]:max-w-6xl px-4 pb-16 sm:px-7">
      <header className="flex items-center justify-between border-b border-slate-200 py-4">
        <StaffBrand />
        <Logout />
      </header>
      <main>{children}</main>
    </div>
  );
}
