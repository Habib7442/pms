"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  LayoutDashboard,
  Users,
  UserSquare2,
  LogOut,
  User,
  HelpCircle
} from "lucide-react";
import { DbStaff } from "@/lib/auth";

interface SidebarProps {
  staff: DbStaff;
}

/**
 * Premium Clinical Navigation Sidebar.
 * Automatically resolves active highlighting using Next.js client router hooks.
 * Styled under the Light Clinical Teal theme.
 */
export function Sidebar({ staff }: SidebarProps) {
  const pathname = usePathname();

  // Dynamically resolve active path highlighting based on pathname
  let activePath: "dashboard" | "patients" | "staff" | "settings" | "help" | "" = "";
  if (pathname === "/") {
    activePath = "dashboard";
  } else if (pathname.startsWith("/patients")) {
    activePath = "patients";
  } else if (pathname.startsWith("/admin/staff")) {
    activePath = "staff";
  } else if (pathname.startsWith("/settings")) {
    activePath = "settings";
  } else if (pathname.startsWith("/help")) {
    activePath = "help";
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

  const handleLogout = () => {
    signOut({ callbackUrl: "/sign-in" });
  };

  return (
    <aside className="w-64 border-r border-sidebar-border bg-sidebar flex flex-col justify-between h-screen sticky top-0 shadow-sm flex-shrink-0">
      <div className="flex flex-col">
        {/* Top Branding Section */}
        <Link 
          href="/" 
          className="h-20 flex items-center gap-3 px-6 border-b border-sidebar-border hover:bg-[#FAF7EC]/40 transition-colors"
        >
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 overflow-hidden flex-shrink-0">
            <img 
              src="/header_logo.png" 
              alt="ENT Clinic Silchar Logo" 
              className="h-8 w-8 object-contain"
            />
          </div>
          <span className="font-bold tracking-tight text-[#0F172A] text-sm font-sans uppercase leading-tight">
            ENT Clinic Silchar
          </span>
        </Link>

        {/* Navigation Menu */}
        <div className="p-4 space-y-6">
          <div>
            <p className="text-[10px] font-extrabold text-[#473E2B] uppercase tracking-wider px-3 mb-3 font-mono">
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
                      className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 border ${
                        isActive
                          ? "bg-[#F0FDFA] text-[#0D9488] border-[#CCFBF1]/40 shadow-xs"
                          : "text-[#1E293B] hover:text-black hover:bg-[#FAF7EC]/55 border-transparent"
                      }`}
                    >
                      <Icon className={`h-4.5 w-4.5 ${isActive ? "text-[#0D9488]" : "text-[#475569]"}`} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
            </nav>
          </div>

          <div>
            <p className="text-[10px] font-extrabold text-[#473E2B] uppercase tracking-wider px-3 mb-3 font-mono">
              GENERAL
            </p>
            <nav className="space-y-1.5">
              <Link
                href="/settings"
                className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 border ${
                  activePath === "settings"
                    ? "bg-[#F0FDFA] text-[#0D9488] border-[#CCFBF1]/40 shadow-xs"
                    : "text-[#1E293B] hover:text-black hover:bg-[#FAF7EC]/55 border-transparent"
                }`}
              >
                <User className={`h-4.5 w-4.5 ${activePath === "settings" ? "text-[#0D9488]" : "text-[#475569]"}`} />
                <span>My Profile</span>
              </Link>
              <Link
                href="/help"
                className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all duration-200 border ${
                  activePath === "help"
                    ? "bg-[#F0FDFA] text-[#0D9488] border-[#CCFBF1]/40 shadow-xs"
                    : "text-[#1E293B] hover:text-black hover:bg-[#FAF7EC]/55 border-transparent"
                }`}
              >
                <HelpCircle className={`h-4.5 w-4.5 ${activePath === "help" ? "text-[#0D9488]" : "text-[#475569]"}`} />
                <span>Help Support</span>
              </Link>
            </nav>
          </div>
        </div>
      </div>

      {/* Logout Gated Block */}
      <div className="p-4 border-t border-sidebar-border bg-background">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold tracking-wide text-red-600 hover:text-red-700 hover:bg-red-50/50 w-full transition-all duration-200 text-left cursor-pointer border border-transparent"
        >
          <LogOut className="h-4.5 w-4.5 text-red-600" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
