"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Search, 
  UserPlus, 
  Phone, 
  MapPin, 
  Calendar, 
  AlertTriangle, 
  ChevronRight, 
  Loader2, 
  X,
  Users,
  Compass
} from "lucide-react";
import type { PatientSearchResult } from "@/actions/patients";
import { searchPatients } from "@/lib/client-actions";
import { DbStaff } from "@/lib/auth";

interface PatientsSearchClientProps {
  initialPatients: PatientSearchResult[];
  staff: DbStaff;
}

export function PatientsSearchClient({ initialPatients, staff }: PatientsSearchClientProps) {
  const [query, setQuery] = useState("");
  const [patients, setPatients] = useState<PatientSearchResult[]>(initialPatients);
  const [isSearching, setIsSearching] = useState(false);

  // Trigger fuzzy trigram search with an optimized 500ms input debounce and instant clear reset
  useEffect(() => {
    const trimmed = query.trim();
    
    if (trimmed.length < 2) {
      setIsSearching(false);
      setPatients(initialPatients);
      return;
    }

    setIsSearching(true);

    const delayDebounce = setTimeout(async () => {
      try {
        const result = await searchPatients(trimmed);
        if (result.success && result.data) {
          setPatients(result.data);
        }
      } catch (err) {
        console.error("Fuzzy search request failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [query, initialPatients]);

  // Relative / formatted encounter dates
  const formatLastVisit = (dateString: string | null) => {
    if (!dateString) return "No encounters logged";
    
    try {
      const date = new Date(dateString);
      const now = new Date();
      
      // Reset times to calculate date-level differences
      const d1 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const diffMs = d2.getTime() - d1.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays} days ago`;
      if (diffDays < 30) {
        const weeks = Math.floor(diffDays / 7);
        return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
      }
      
      return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch (e) {
      return "Invalid date";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Search Controls Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-2xl">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            {isSearching ? (
              <Loader2 className="h-5 w-5 text-[#0D9488] animate-spin" />
            ) : (
              <Search className="h-5 w-5 text-[#94A3B8]" />
            )}
          </div>
          <input
            type="text"
            placeholder="Search by full name, phone number, or registration ID (e.g. ENT-2026-0001)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-white border border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-3 pl-11 pr-10 outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488] text-sm shadow-sm"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94A3B8] hover:text-[#334155] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Register Patient Shortcut */}
        <Link 
          href="/patients/register" 
          className="flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white px-5 py-3 rounded-xl text-sm font-bold shadow-sm transition-all duration-200"
        >
          <UserPlus className="h-4.5 w-4.5" />
          <span>Register New Patient</span>
        </Link>
      </div>

      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono">
          {query.trim().length >= 2 
            ? `Search Results (${patients.length})` 
            : `Recent Demographic Files (${patients.length})`}
        </h3>
        {query.trim().length >= 2 && (
          <span className="text-[10px] text-[#94A3B8] font-mono">
            Typo-tolerant trigram match active
          </span>
        )}
      </div>

      {/* Main Results Grid */}
      {isSearching ? (
        /* Loading Skeletons */
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3].map((n) => (
            <div 
              key={n} 
              className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-5 bg-slate-100 rounded-md w-1/3"></div>
                <div className="h-6 bg-slate-100 rounded-full w-24"></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2 border-y border-[#E2E8F0]">
                <div className="h-4 bg-slate-100 rounded-md w-2/3"></div>
                <div className="h-4 bg-slate-100 rounded-md w-1/2"></div>
                <div className="h-4 bg-slate-100 rounded-md w-3/4"></div>
              </div>
              <div className="flex justify-between items-center pt-2">
                <div className="h-4 bg-slate-100 rounded-md w-40"></div>
                <div className="h-9 bg-slate-100 rounded-xl w-36"></div>
              </div>
            </div>
          ))}
        </div>
      ) : patients.length === 0 ? (
        /* No Results Empty State */
        <div className="bg-white border border-[#E2E8F0] shadow-sm p-12 text-center rounded-2xl flex flex-col items-center justify-center max-w-lg mx-auto space-y-5 my-8">
          <div className="flex items-center justify-center h-14 w-14 rounded-full bg-teal-50 border border-teal-100 text-[#0D9488]">
            <Users className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h4 className="font-extrabold text-[#0F172A] text-lg">No patient files found</h4>
            <p className="text-[#64748B] text-sm max-w-sm mx-auto">
              We couldn't find any clinic files matching <span className="text-[#0D9488] font-mono">"{query}"</span>. 
              Verify search spelling or proceed to register this patient in the database.
            </p>
          </div>
          <Link
            href="/patients/register"
            className="flex items-center gap-2 bg-white border border-[#CBD5E1] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register "{query}" Now</span>
          </Link>
        </div>
      ) : (
        /* Dynamic Patient Cards List */
        <div className="grid grid-cols-1 gap-4">
          {patients.map((patient) => {
            const hasAllergies = patient.allergies && patient.allergies.trim().length > 0;

            return (
              <div 
                key={patient.id} 
                className="bg-white border border-[#E2E8F0] shadow-sm hover:border-[#0D9488]/30 rounded-2xl p-6 transition-all duration-300 hover:shadow-[0_1px_4px_rgba(13,148,136,0.05)] hover:bg-slate-50/50 flex flex-col justify-between gap-5 group"
              >
                {/* Header Metadata Block */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h4 className="text-lg font-bold text-[#0F172A] font-sans tracking-tight group-hover:text-[#0D9488] transition-colors duration-200">
                      {patient.full_name}
                    </h4>
                    {/* Unique Sequential Registration Number */}
                    {patient.registration_no ? (
                      <span className="font-mono text-[11px] font-bold text-[#0D9488] bg-teal-50 border border-teal-200/60 px-2.5 py-0.5 rounded-full">
                        {patient.registration_no}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-[#64748B] italic bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-full">
                        No ID assigned
                      </span>
                    )}
                  </div>
                  
                  {/* Allergies Risk Flag */}
                  {hasAllergies && (
                    <div className="flex items-center gap-1.5 bg-[#FEF2F2] text-[#B91C1C] border border-[#FCA5A5]/40 px-3 py-1 rounded-xl text-[11px] font-bold w-fit animate-pulse">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Allergies: {patient.allergies}</span>
                    </div>
                  )}
                </div>

                {/* Demographics Grid Section */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-3 gap-x-6 py-4 border-y border-[#E2E8F0] text-sm text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#94A3B8] flex-shrink-0" />
                    <span>
                      {patient.age_years !== null ? `${patient.age_years} yrs` : "Age N/A"} 
                      {patient.sex ? ` · ${patient.sex.toUpperCase()}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#94A3B8] flex-shrink-0" />
                    <span>{patient.phone || "No phone recorded"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#94A3B8] flex-shrink-0" />
                    <span className="truncate max-w-[240px]" title={patient.address || undefined}>
                      {patient.address || "No address listed"}
                    </span>
                  </div>
                </div>

                {/* Actions & Last Encounter Timeline Indicator */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs">
                    <Compass className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span className="text-[#64748B] font-semibold uppercase tracking-wider font-mono">
                      Last Consult:
                    </span>
                    <span className="text-[#334155] font-bold bg-slate-50 border border-[#E2E8F0] px-2.5 py-0.5 rounded-lg">
                      {formatLastVisit(patient.last_visit_date)}
                    </span>
                  </div>

                  {/* Dynamic Action Trigger to Open Clinic Files */}
                  <Link 
                    href={`/patients/${patient.id}`} 
                    className="flex items-center justify-center gap-1.5 bg-white border border-[#CBD5E1] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-4.5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 shadow-sm flex-shrink-0"
                  >
                    <span>Open Clinical File</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
