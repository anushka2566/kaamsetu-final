import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth, type User as AppUser } from "@/contexts/AuthContext";
import { useRequests } from "@/contexts/RequestContext";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, MapPin, Wrench, Star, Send, MessageSquare, CheckCircle2, Phone } from "lucide-react";
import { toast } from "sonner";
import type { JobRequest } from "@/contexts/RequestContext";
import WorkerGallery from "@/components/WorkerGallery";

const VisitWorkerProfile = () => {
  const { workerId } = useParams();
  const navigate = useNavigate();
  const { user, getAllWorkers } = useAuth();
  const { sendRequest, getRequestsForUser } = useRequests();
  const [message, setMessage] = useState("");
  const [requestSent, setRequestSent] = useState(false);
  const [worker, setWorker] = useState<AppUser | null>(null);
  const [existingRequest, setExistingRequest] = useState<JobRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [avgRating, setAvgRating] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      const workers = await getAllWorkers();
      setWorker(workers.find(w => w.id === workerId) || null);
      if (user?.id) {
        const requests = await getRequestsForUser(user.id, "customer");
        setExistingRequest(requests.find(r => r.workerId === workerId && (r.status === "pending" || r.status === "accepted")) || null);
      }
      if (workerId) {
        const { data: reviews } = await supabase.from("job_requests").select("rating").eq("worker_id", workerId).not("rating", "is", null);
        if (reviews && reviews.length > 0) {
          setAvgRating(reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length);
          setReviewCount(reviews.length);
        }
      }
      setLoading(false);
    };
    load();
  }, [workerId, user?.id, getAllWorkers, getRequestsForUser]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground">Loading...</p></div>;
  }

  if (!worker) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground">Worker not found</p></div>;
  }

  const handleSendRequest = async () => {
    if (!user) return;
    await sendRequest({
      customerId: user.id, customerName: user.name,
      workerId: worker.id, workerName: worker.name,
      workType: worker.skill || "", location: worker.location || "",
      message: message || "I'd like to hire you",
    });
    setRequestSent(true);
    toast.success("Request Sent Successfully!");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="font-heading font-bold text-foreground">Worker Profile</h1>
        </div>
      </header>
      <main className="max-w-2xl mx-auto p-4 space-y-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6">
          <div className="flex flex-col items-center text-center mb-6">
            <Avatar className="w-24 h-24 mb-3">
              {worker.avatar ? <AvatarImage src={worker.avatar} alt={worker.name} /> : null}
              <AvatarFallback className="gradient-primary text-primary-foreground text-3xl">{worker.name[0]}</AvatarFallback>
            </Avatar>
            <h2 className="text-2xl font-heading font-bold text-foreground">{worker.name}</h2>
            {avgRating && (
              <div className="flex items-center gap-1 mt-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < Math.round(avgRating) ? "fill-warning text-warning" : "text-muted"}`} />
                ))}
                <span className="text-sm text-muted-foreground ml-1">{avgRating.toFixed(1)} ({reviewCount} reviews)</span>
              </div>
            )}
          </div>
          <div className="space-y-3 mb-6">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"><Wrench className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">Work Type</p><p className="font-medium text-foreground">{worker.skill}</p></div></div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"><MapPin className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">Location</p><p className="font-medium text-foreground">{worker.location}</p></div></div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"><Star className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">Experience</p><p className="font-medium text-foreground">{worker.experience} years</p></div></div>
            {worker.phone && (
              <a href={`tel:${worker.phone}`} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-primary/10 transition-colors">
                <Phone className="w-5 h-5 text-green-500" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium text-foreground">{worker.phone}</p>
                </div>
                <Button size="sm" variant="outline" className="gap-1.5 text-green-600 border-green-500/30 hover:bg-green-500/10" onClick={(e) => { e.preventDefault(); window.location.href = `tel:${worker.phone}`; }}>
                  <Phone className="w-3.5 h-3.5" /> Call
                </Button>
              </a>
            )}
          </div>
          {worker.description && <p className="text-sm text-muted-foreground mb-6">{worker.description}</p>}

          {requestSent || existingRequest?.status === "pending" ? (
            <div className="text-center p-4 rounded-xl bg-primary/5 border border-primary/20">
              <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-2" />
              <p className="font-heading font-bold text-foreground">Request Sent Successfully</p>
              <p className="text-sm text-muted-foreground">Waiting for the worker to respond</p>
            </div>
          ) : existingRequest?.status === "accepted" ? (
            <div className="space-y-3">
              <div className="text-center p-4 rounded-xl bg-primary/5 border border-primary/20 mb-3">
                <p className="font-heading font-bold text-foreground">Request Accepted!</p>
                <p className="text-sm text-muted-foreground">Continue the conversation inside messages.</p>
              </div>
              <div className="flex gap-3">
                <Button className="flex-1 gradient-primary text-primary-foreground gap-2" onClick={() => navigate(`/customer/messages`)}><MessageSquare className="w-4 h-4" /> Message</Button>
                {worker.phone && (
                  <Button variant="outline" className="flex-1 gap-2" onClick={() => window.location.href = `tel:${worker.phone}`}><Phone className="w-4 h-4" /> Call</Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Describe the work you need..." rows={3} />
              <div className="flex gap-3">
                <Button className="flex-1 gradient-primary text-primary-foreground gap-2" onClick={handleSendRequest}><Send className="w-4 h-4" /> Send Request</Button>
                <Button className="flex-1 gap-2" variant="outline" onClick={() => navigate(`/customer/messages`)}><MessageSquare className="w-4 h-4" /> Message</Button>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-5">
          <WorkerGallery workerId={workerId!} />
        </motion.div>
      </main>
    </div>
  );
};

export default VisitWorkerProfile;
