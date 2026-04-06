import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export type UserRole = "worker" | "customer";
export type WorkerStatus = "available" | "busy" | "offline";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  skill?: string;
  location?: string;
  experience?: number;
  description?: string;
  status?: WorkerStatus;
  phone?: string;
  profileCompleted?: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  selectedRole: UserRole | null;
  setSelectedRole: (role: UserRole | null) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
  setWorkerStatus: (status: WorkerStatus) => Promise<void>;
  getAllWorkers: () => Promise<User[]>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function fetchUserProfile(supabaseUser: SupabaseUser): Promise<User | null> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", supabaseUser.id)
    .single();

  if (!profile) return null;

  let workerData: any = null;
  if (profile.role === "worker") {
    const { data } = await supabase
      .from("worker_profiles")
      .select("*")
      .eq("user_id", supabaseUser.id)
      .single();
    workerData = data;
  }

  return {
    id: supabaseUser.id,
    name: profile.name,
    email: profile.email,
    role: profile.role as UserRole,
    avatar: profile.avatar_url || undefined,
    phone: profile.phone || undefined,
    skill: workerData?.skill || undefined,
    location: workerData?.location || undefined,
    experience: workerData?.experience || undefined,
    description: workerData?.description || undefined,
    status: workerData?.status as WorkerStatus || undefined,
    profileCompleted: workerData?.profile_completed || false,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        // Use setTimeout to avoid deadlock with Supabase auth
        setTimeout(async () => {
          const profile = await fetchUserProfile(session.user);
          setUser(profile);
          setLoading(false);
        }, 0);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const profile = await fetchUserProfile(session.user);
        setUser(profile);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role: selectedRole || "customer" },
      },
    });
    if (error) throw new Error(error.message);
  }, [selectedRole]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSelectedRole(null);
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    if (!user) return;

    // Update profiles table
    const profileUpdate: any = {};
    if (data.name) profileUpdate.name = data.name;
    if (data.phone) profileUpdate.phone = data.phone;
    if (data.avatar) profileUpdate.avatar_url = data.avatar;

    if (Object.keys(profileUpdate).length > 0) {
      await supabase.from("profiles").update(profileUpdate).eq("user_id", user.id);
    }

    // Update worker_profiles table
    if (user.role === "worker") {
      const workerUpdate: any = { profile_completed: true };
      if (data.skill) workerUpdate.skill = data.skill;
      if (data.location) workerUpdate.location = data.location;
      if (data.experience !== undefined) workerUpdate.experience = data.experience;
      if (data.description) workerUpdate.description = data.description;

      await supabase.from("worker_profiles").update(workerUpdate).eq("user_id", user.id);
    }

    // Refresh local state
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const profile = await fetchUserProfile(session.user);
      setUser(profile);
    }
  }, [user]);

  const setWorkerStatus = useCallback(async (status: WorkerStatus) => {
    if (!user) return;
    await supabase.from("worker_profiles").update({ status }).eq("user_id", user.id);
    setUser(prev => prev ? { ...prev, status } : null);
  }, [user]);

  const getAllWorkers = useCallback(async (): Promise<User[]> => {
    const { data: workers } = await supabase
      .from("worker_profiles_public")
      .select("*")
      .eq("profile_completed", true);

    if (!workers) return [];

    return workers.map((worker: any) => ({
      id: worker.user_id,
      name: worker.name || "Worker",
      email: "",
      role: "worker" as UserRole,
      avatar: worker.avatar_url || undefined,
      phone: worker.phone || undefined,
      skill: worker.skill || undefined,
      location: worker.location || undefined,
      experience: worker.experience || undefined,
      description: worker.description || undefined,
      status: worker.status as WorkerStatus,
      profileCompleted: worker.profile_completed,
    }));
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(error.message);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, isAuthenticated: !!user, loading, selectedRole, setSelectedRole,
      login, signup, logout, updateProfile, setWorkerStatus, getAllWorkers, resetPassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
