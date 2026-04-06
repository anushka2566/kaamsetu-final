import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRequests } from "@/contexts/RequestContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MapPin, Wrench, Star, Phone, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import type { JobRequest } from "@/contexts/RequestContext";

const CustomerHistory = () => {
  const { user } = useAuth();
  const { getRequestsForUser, completeRequest, rateRequest } = useRequests();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<JobRequest[]>([]);
  const [ratingData, setRatingData] = useState<Record<string, { rating: number; review: string }>>({});

  const loadRequests = async () => {
    if (user?.id) {
      const data = await getRequestsForUser(user.id, "customer");
      setRequests(data);
    }
  };

  useEffect(() => { loadRequests(); }, [user?.id]);

  const handleRate = async (id: string) => {
    const data = ratingData[id];
    if (!data?.rating) return;
    await rateRequest(id, data.rating, data.review);
    toast.success(t("history.submitReview") + "!");
    loadRequests();
  };

  const handleComplete = async (id: string) => {
    await completeRequest(id);
    toast.success(t("history.markComplete") + "!");
    loadRequests();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate("/customer/dashboard")}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="font-heading font-bold text-foreground">{t("history.title")}</h1>
        </div>
      </header>
      <main className="max-w-2xl mx-auto p-4 space-y-4">
        {requests.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">{t("history.noHistory")}</p>
        ) : (
          requests.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="glass-card rounded-2xl p-5">
              <div className="flex items-start gap-4">
                <Avatar className="w-12 h-12"><AvatarFallback className="gradient-primary text-primary-foreground">{r.workerName[0]}</AvatarFallback></Avatar>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-medium text-foreground">{r.workerName}</h3>
                    <Badge variant="secondary" className="capitalize text-xs">{t(`status.${r.status}`)}</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                    <span className="flex items-center gap-1"><Wrench className="w-3.5 h-3.5" />{r.workType}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{r.location}</span>
                  </div>
                  {r.status === "accepted" && (
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" className="gap-1"><Phone className="w-3.5 h-3.5" /> {t("history.call")}</Button>
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => navigate(`/customer/messages?user=${r.workerId}`)}>
                        <MessageSquare className="w-3.5 h-3.5" /> {t("requests.message")}
                      </Button>
                      <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => handleComplete(r.id)}>{t("history.markComplete")}</Button>
                    </div>
                  )}
                  {r.status === "completed" && !r.rating && (
                    <div className="mt-3 space-y-3 p-3 rounded-xl bg-muted/50">
                      <p className="text-sm font-medium text-foreground">{t("history.rateWorker")}</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map(s => (
                          <button key={s} onClick={() => setRatingData(prev => ({ ...prev, [r.id]: { ...prev[r.id], rating: s, review: prev[r.id]?.review || "" } }))}>
                            <Star className={`w-6 h-6 ${(ratingData[r.id]?.rating || 0) >= s ? "fill-warning text-warning" : "text-muted"}`} />
                          </button>
                        ))}
                      </div>
                      <Textarea placeholder={t("history.writeReview")} value={ratingData[r.id]?.review || ""}
                        onChange={e => setRatingData(prev => ({ ...prev, [r.id]: { ...prev[r.id], rating: prev[r.id]?.rating || 0, review: e.target.value } }))} rows={2} />
                      <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => handleRate(r.id)}>{t("history.submitReview")}</Button>
                    </div>
                  )}
                  {r.rating && (
                    <div className="flex items-center gap-1 mt-2">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star key={j} className={`w-4 h-4 ${j < r.rating! ? "fill-warning text-warning" : "text-muted"}`} />
                      ))}
                      {r.review && <span className="text-xs text-muted-foreground ml-2">"{r.review}"</span>}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </main>
    </div>
  );
};

export default CustomerHistory;
