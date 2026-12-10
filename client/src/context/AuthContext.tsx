import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, getStoredToken, setStoredToken } from "../lib/api";
import type { Pet, User } from "../types";

interface AuthContextValue {
  user: User | null;
  pet: Pet | null;
  aiConfigured: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    petName?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  setPet: React.Dispatch<React.SetStateAction<Pet | null>>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [pet, setPet] = useState<Pet | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setPet(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: User; pet: Pet; aiConfigured: boolean }>(
        "/api/auth/me"
      );
      setUser(data.user);
      setPet(data.pet);
      setAiConfigured(data.aiConfigured);
    } catch {
      setStoredToken(null);
      setUser(null);
      setPet(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{
      token: string;
      user: User;
      pet: Pet;
      aiConfigured: boolean;
    }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    setPet(data.pet);
    setAiConfigured(data.aiConfigured);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    petName?: string;
  }) => {
    const data = await apiRequest<{
      token: string;
      user: User;
      pet: Pet;
      aiConfigured: boolean;
    }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    setPet(data.pet);
    setAiConfigured(data.aiConfigured);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setPet(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        pet,
        aiConfigured,
        loading,
        login,
        register,
        logout,
        refreshAuth,
        setPet,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
