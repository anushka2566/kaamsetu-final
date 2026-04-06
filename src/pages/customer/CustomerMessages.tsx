import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRequests } from "@/contexts/RequestContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Send, CheckCheck, Search } from "lucide-react";
import type { ChatMessage } from "@/contexts/RequestContext";
import { getMessageSeenKey, markSeen } from "@/lib/unread";

const formatTime = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const CustomerMessages = () => {
  const { user } = useAuth();
  const { sendMessage, getRequestsForUser, getMessagesForConversation } = useRequests();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [newMsg, setNewMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [contacts, setContacts] = useState<{ id: string; name: string; avatar?: string }[]>([]);
  const [conversation, setConversation] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSeenKey = user?.id ? getMessageSeenKey("customer", user.id) : null;

  useEffect(() => {
    if (user?.id) {
      getRequestsForUser(user.id, "customer").then((data) => {
        const connected = data.filter(r => r.status === "accepted" || r.status === "completed");
        const unique = connected
          .map(r => ({ id: r.workerId, name: r.workerName }))
          .filter((c, i, self) => self.findIndex(x => x.id === c.id) === i);
        setContacts(unique);
      });
    }
  }, [user?.id, getRequestsForUser]);

  useEffect(() => {
    if (selectedContact && user?.id) {
      getMessagesForConversation(user.id, selectedContact).then(setConversation);
      const interval = setInterval(() => {
        getMessagesForConversation(user.id, selectedContact).then(setConversation);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedContact, user?.id, getMessagesForConversation]);

  const filteredContacts = contacts.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.length]);

  useEffect(() => {
    if (!messageSeenKey) return;
    markSeen(messageSeenKey);
  }, [messageSeenKey, selectedContact, conversation.length]);

  const handleSend = async () => {
    if (!newMsg.trim() || !selectedContact || !user) return;
    await sendMessage({ senderId: user.id, receiverId: selectedContact, text: newMsg });
    setNewMsg("");
    const msgs = await getMessagesForConversation(user.id, selectedContact);
    setConversation(msgs);
  };

  const selectedContactData = contacts.find(c => c.id === selectedContact);

  return (
    <div className="min-h-screen bg-background flex flex-col h-screen">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-3xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => selectedContact ? setSelectedContact(null) : navigate("/customer/dashboard")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          {selectedContact ? (
            <div className="flex items-center gap-3">
              <Avatar className="w-9 h-9">
                {selectedContactData?.avatar ? <AvatarImage src={selectedContactData.avatar} /> : null}
                <AvatarFallback className="gradient-primary text-primary-foreground">{selectedContactData?.name?.[0]}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-heading font-semibold text-foreground text-sm">{selectedContactData?.name}</p>
                <p className="text-xs text-muted-foreground">Connected worker</p>
              </div>
            </div>
          ) : (
            <h1 className="font-heading font-bold text-foreground">{t("messages.title")}</h1>
          )}
        </div>
      </header>

      {!selectedContact ? (
        <main className="max-w-3xl mx-auto w-full flex-1 flex flex-col">
          <div className="p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder={t("messages.searchContacts")} className="pl-9" />
            </div>
          </div>
          {filteredContacts.length === 0 ? (
            <p className="text-center text-muted-foreground py-16">{t("messages.noContacts")}</p>
          ) : (
            <div className="divide-y divide-border">
              {filteredContacts.map(c => (
                <button key={c.id} onClick={() => setSelectedContact(c.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors">
                  <Avatar className="w-12 h-12">
                    {c.avatar ? <AvatarImage src={c.avatar} /> : null}
                    <AvatarFallback className="gradient-primary text-primary-foreground text-lg">{c.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-semibold text-foreground">{c.name}</p>
                    <p className="text-sm text-muted-foreground truncate">Tap to start chatting</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>
      ) : (
        <>
          <main className="flex-1 overflow-y-auto" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}>
            <div className="max-w-3xl mx-auto p-4 space-y-1">
              {conversation.length === 0 && (
                <div className="text-center py-16">
                  <div className="inline-block px-4 py-2 rounded-lg bg-muted/80 text-muted-foreground text-sm">{t("messages.noMessages")} 👋</div>
                </div>
              )}
              {conversation.map((m, idx) => {
                const isMine = m.senderId === user?.id;
                const showTime = idx === 0 || conversation[idx - 1]?.senderId !== m.senderId;
                return (
                  <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"} ${showTime ? "mt-3" : "mt-0.5"}`}>
                    <div className={`max-w-[75%] px-3.5 py-2 rounded-2xl text-sm shadow-sm ${isMine ? "gradient-primary text-primary-foreground rounded-br-md" : "bg-card text-foreground rounded-bl-md border border-border"}`}>
                      <p>{m.text}</p>
                      <div className={`flex items-center gap-1 justify-end mt-0.5 ${isMine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        <span className="text-[10px]">{formatTime(m.timestamp)}</span>
                        {isMine && <CheckCheck className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </main>
          <div className="sticky bottom-0 bg-card/95 backdrop-blur-md border-t border-border p-3">
            <div className="max-w-3xl mx-auto flex gap-2">
              <Input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder={t("messages.typeMessage")} className="flex-1 rounded-full"
                onKeyDown={e => e.key === "Enter" && handleSend()} />
              <Button onClick={handleSend} className="gradient-primary text-primary-foreground rounded-full w-10 h-10 p-0" size="icon" disabled={!newMsg.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerMessages;
