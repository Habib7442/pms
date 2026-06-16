"use client";

import { useRef } from "react";
import { useAuthStore, AuthUser } from "@/lib/store/auth-store";

interface AuthStoreInitializerProps {
  user: AuthUser | null;
}

export function AuthStoreInitializer({ user }: AuthStoreInitializerProps) {
  const initialized = useRef(false);
  
  if (!initialized.current) {
    if (user) {
      useAuthStore.setState({ user, isAuthenticated: true, loading: false });
    } else {
      useAuthStore.setState({ user: null, isAuthenticated: false, loading: false });
    }
    initialized.current = true;
  }
  
  return null;
}
