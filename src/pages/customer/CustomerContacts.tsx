import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRequests } from "@/contexts/RequestContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const CustomerContacts = () => {
  const { user } = useAuth();
  const { getRequestsForUser } = useRequests();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (user?.id) {
      getRequestsForUser(user.id, "customer").then(data => {
        const accepted = data.filter(r => r.status === "accepted" || r.status === "completed");
        const unique = accepted.map(r => ({ id: r.workerId, name: r.workerName }))
          .filter((c, i, self) => self.findIndex(x => x.id === c.id) === i);
        setContacts(unique);
      });
    }
  }, [user?.id, getRequestsForUser]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate("/customer/dashboard")}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="font-heading font-bold text-foreground">{t("contacts.title")}</h1>
        </div>
      </header>
      <main className="max-w-2xl mx-auto p-4">
        {contacts.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">{t("contacts.noContacts")}</p>
        ) : (
          contacts.map(c => (
            <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer"
              onClick={() => navigate(`/customer/worker/${c.id}`)}>
              <Avatar><AvatarFallback className="gradient-primary text-primary-foreground">{c.name[0]}</AvatarFallback></Avatar>
              <span className="font-medium text-foreground">{c.name}</span>
            </div>
          ))
        )}
      </main>
    </div>
  );
};

export default CustomerContacts;
