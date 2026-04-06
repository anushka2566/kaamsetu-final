import React, { createContext, useContext, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type RequestStatus = "pending" | "accepted" | "rejected" | "completed";

export interface JobRequest {
  id: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  workType: string;
  location: string;
  message: string;
  status: RequestStatus;
  createdAt: Date;
  updatedAt: Date;
  rating?: number;
  review?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: Date;
}

interface RequestContextType {
  sendRequest: (req: Omit<JobRequest, "id" | "createdAt" | "updatedAt" | "status">) => Promise<void>;
  acceptRequest: (id: string) => Promise<void>;
  rejectRequest: (id: string) => Promise<void>;
  completeRequest: (id: string) => Promise<void>;
  rateRequest: (id: string, rating: number, review: string) => Promise<void>;
  sendMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => Promise<void>;
  getMessagesForConversation: (userId1: string, userId2: string) => Promise<ChatMessage[]>;
  getRequestsForUser: (userId: string, role: "worker" | "customer") => Promise<JobRequest[]>;
}

const RequestContext = createContext<RequestContextType | undefined>(undefined);

export function RequestProvider({ children }: { children: React.ReactNode }) {
  const sendRequest = useCallback(async (req: Omit<JobRequest, "id" | "createdAt" | "updatedAt" | "status">) => {
    const { error } = await supabase.from("job_requests").insert({
      customer_id: req.customerId,
      worker_id: req.workerId,
      work_type: req.workType,
      location: req.location,
      message: req.message,
      status: "pending",
    });

    if (error) throw error;
  }, []);

  const acceptRequest = useCallback(async (id: string) => {
    const { error } = await (supabase as any).rpc("worker_accept_request", { _request_id: id });
    if (error) throw error;
  }, []);

  const rejectRequest = useCallback(async (id: string) => {
    const { error } = await (supabase as any).rpc("worker_reject_request", { _request_id: id });
    if (error) throw error;
  }, []);

  const completeRequest = useCallback(async (id: string) => {
    const { error } = await (supabase as any).rpc("customer_complete_request", { _request_id: id });
    if (error) throw error;
  }, []);

  const rateRequest = useCallback(async (id: string, rating: number, review: string) => {
    const { error } = await (supabase as any).rpc("customer_rate_request", {
      _request_id: id,
      _rating: rating,
      _review: review || null,
    });
    if (error) throw error;
  }, []);

  const sendMessage = useCallback(async (msg: Omit<ChatMessage, "id" | "timestamp">) => {
    const { error } = await supabase.from("chat_messages").insert({
      sender_id: msg.senderId,
      receiver_id: msg.receiverId,
      text: msg.text,
    });

    if (error) throw error;
  }, []);

  const getMessagesForConversation = useCallback(async (userId1: string, userId2: string): Promise<ChatMessage[]> => {
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .or(`and(sender_id.eq.${userId1},receiver_id.eq.${userId2}),and(sender_id.eq.${userId2},receiver_id.eq.${userId1})`)
      .order("created_at", { ascending: true });

    return (data || []).map(m => ({
      id: m.id,
      senderId: m.sender_id,
      receiverId: m.receiver_id,
      text: m.text,
      timestamp: new Date(m.created_at),
    }));
  }, []);

  const getRequestsForUser = useCallback(async (userId: string, role: "worker" | "customer"): Promise<JobRequest[]> => {
    const column = role === "worker" ? "worker_id" : "customer_id";
    const { data } = await supabase
      .from("job_requests")
      .select("*")
      .eq(column, userId)
      .order("created_at", { ascending: false });

    if (!data) return [];

    const userIds = [...new Set(data.flatMap(r => [r.customer_id, r.worker_id]))];
    const { data: profiles } = await (supabase as any)
      .from("profiles_public")
      .select("user_id, name")
      .in("user_id", userIds);

    const nameMap = new Map<string, string>((profiles || []).map((p: { user_id: string; name: string }) => [p.user_id, p.name]));

    return data.map(r => ({
      id: r.id,
      customerId: r.customer_id,
      customerName: nameMap.get(r.customer_id) || "Customer",
      workerId: r.worker_id,
      workerName: nameMap.get(r.worker_id) || "Worker",
      workType: r.work_type,
      location: r.location,
      message: r.message || "",
      status: r.status as RequestStatus,
      createdAt: new Date(r.created_at),
      updatedAt: new Date(r.updated_at),
      rating: r.rating || undefined,
      review: r.review || undefined,
    }));
  }, []);

  return (
    <RequestContext.Provider value={{
      sendRequest, acceptRequest, rejectRequest, completeRequest,
      rateRequest, sendMessage, getMessagesForConversation, getRequestsForUser,
    }}>
      {children}
    </RequestContext.Provider>
  );
}

export function useRequests() {
  const ctx = useContext(RequestContext);
  if (!ctx) throw new Error("useRequests must be used within RequestProvider");
  return ctx;
}
