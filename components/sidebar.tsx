"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import {
  Activity,
  LayoutDashboard,
  Users,
  UserSquare2,
  LogOut,
  Settings,
  HelpCircle,
  User
} from "lucide-react";
import { DbStaff } from "@/lib/auth";

interface SidebarProps {
  staff: DbStaff;
}

/**
 * Premium Clinical Navigation Sidebar.
 * Automatically resolves active highlighting using Next.js client router hooks.
 */
export function Sidebar({ staff }: SidebarProps) {
  const pathname = usePathname();

  // Dynamically resolve active path highlighting based on pathname
  let activePath: "dashboard" | "patients" | "staff" | "settings" | "" = "";
  if (pathname === "/") {
    activePath = "dashboard";
  } else if (pathname.startsWith("/patients")) {
    activePath = "patients";
  } else if (pathname.startsWith("/admin/staff")) {
    activePath = "staff";
  } else if (pathname.startsWith("/settings")) {
    activePath = "settings";
  }

  const menuItems = [
    {
      id: "dashboard",
      name: "Dashboard",
      href: "/",
      icon: LayoutDashboard,
      roles: ["admin", "doctor", "receptionist"],
    },
    {
      id: "patients",
      name: "Patients",
      href: "/patients",
      icon: Users,
      roles: ["admin", "doctor", "receptionist"],
    },
    {
      id: "staff",
      name: "Staff Directory",
      href: "/admin/staff",
      icon: UserSquare2,
      roles: ["admin"], // Admin-only visible option
    },
  ];

  return (
    <aside className="w-64 border-r border-[#151f33] bg-[#070b12] flex flex-col justify-between h-screen sticky top-0">
      <div className="flex flex-col">
        {/* Top Branding Section - Aligned at h-20 to match Page Headers */}
        <div className="h-20 flex items-center gap-3 px-6 border-b border-[#151f33]">
          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-[rgba(139,92,246,0.08)] border border-[rgba(139,92,246,0.15)] text-[#8b5cf6]">
            <Activity className="h-4.5 w-4.5" />
          </div>
          <span className="font-bold tracking-tight text-zinc-100 text-sm font-sans uppercase">
            ENT Clinic Silchar
          </span>
        </div>

        {/* Navigation Menu */}
        <div className="p-4 space-y-6">
          <div>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-3 mb-3 font-mono">
              MENU
            </p>
            <nav className="space-y-1.5">
              {menuItems
                .filter(item => item.roles.includes(staff.role))
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = activePath === item.id;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${isActive
                          ? "bg-[rgba(139,92,246,0.08)] text-[#8b5cf6] border border-[rgba(139,92,246,0.15)]"
                          : "text-zinc-400 hover:text-zinc-100 hover:bg-[#121c30]/50 border border-transparent"
                        }`}
                    >
                      <Icon className={`h-4.5 w-4.5 ${isActive ? "text-[#8b5cf6]" : "text-zinc-500"}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
            </nav>
          </div>

          <div>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-3 mb-3 font-mono">
              GENERAL
            </p>
            <nav className="space-y-1.5">
              <Link
                href="/settings"
                className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 ${activePath === "settings"
                    ? "bg-[rgba(139,92,246,0.08)] text-[#8b5cf6] border border-[rgba(139,92,246,0.15)]"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-[#121c30]/50 border border-transparent"
                  }`}
              >
                <User className={`h-4.5 w-4.5 ${activePath === "settings" ? "text-[#8b5cf6]" : "text-zinc-500"}`} />
                <span>My Profile</span>
              </Link>
              <Link
                href="/help"
                className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide text-zinc-400 hover:text-zinc-100 hover:bg-[#121c30]/50 border border-transparent transition-all duration-200"
              >
                <HelpCircle className="h-4.5 w-4.5 text-zinc-500" />
                <span>Help Support</span>
              </Link>
            </nav>
          </div>
        </div>
      </div>

      {/* Logout Gated Block */}
      <div className="p-4 border-t border-[#151f33] bg-[#0b1220]/50">
        <SignOutButton>
          <button className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide text-red-400 hover:text-red-300 hover:bg-red-950/20 w-full transition-all duration-200 text-left cursor-pointer border border-transparent">
            <LogOut className="h-4.5 w-4.5 text-red-400" />
            <span>Logout</span>
          </button>
        </SignOutButton>
      </div>
    </aside>
  );
}
