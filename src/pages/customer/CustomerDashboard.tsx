import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, type User as AppUser } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useRequests } from "@/contexts/RequestContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import {
  Menu, Sun, Moon, Bell, LayoutDashboard, History, Users, LogOut,
  Search, MapPin, Wrench, Star, ArrowRight, MessageSquare, ClipboardList,
  Briefcase, CheckCircle2, Clock, Settings
} from "lucide-react";
import {
  Popover, PopoverContent, PopoverTrigger
} from "@/components/ui/popover";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { JobRequest } from "@/contexts/RequestContext";
import LanguageSelector from "@/components/LanguageSelector";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import { useLastSeen } from "@/hooks/useLastSeen";
import { countUnreadItems, getMessageSeenKey, getNotificationSeenKey, markSeen, readSeenAt } from "@/lib/unread";

const SKILLS = ["All", "Plumber", "Electrician", "Carpenter", "Cleaner", "Painter", "Mason", "AC Repair", "Mechanic"];

interface RecentMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
}

const CustomerDashboard = () => {
  const { user, logout, getAllWorkers } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { getRequestsForUser } = useRequests();
  const { t } = useLanguage();
  const navigate = useNavigate();
  useLastSeen();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [skillFilter, setSkillFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("");
  const [_showResults, setShowResults] = useState(false);
  const [allWorkers, setAllWorkers] = useState<AppUser[]>([]);
  const [requests, setRequests] = useState<JobRequest[]>([]);
  const [recentMessages, setRecentMessages] = useState<RecentMessage[]>([]);
  const [lastSeenNotifAt, setLastSeenNotifAt] = useState(0);
  const [lastSeenMsgAt, setLastSeenMsgAt] = useState(0);

  const notificationSeenKey = user?.id ? getNotificationSeenKey("customer", user.id) : null;
  const messageSeenKey = user?.id ? getMessageSeenKey("customer", user.id) : null;

  useEffect(() => {
    getAllWorkers().then(setAllWorkers);
    if (user?.id) {
      getRequestsForUser(user.id, "customer").then(setRequests);
      fetchRecentMessages();
    }
  }, [getAllWorkers, user?.id, getRequestsForUser]);

  useEffect(() => {
    if (!notificationSeenKey || !messageSeenKey) return;

    setLastSeenNotifAt(readSeenAt(notificationSeenKey));
    setLastSeenMsgAt(readSeenAt(messageSeenKey));
  }, [notificationSeenKey, messageSeenKey]);

  // Poll for updates
  useEffect(() => {
    if (!user?.id) return;
    const interval = setInterval(() => {
      getRequestsForUser(user.id, "customer").then(setRequests);
      fetchRecentMessages();
    }, 10000);
    return () => clearInterval(interval);
  }, [user?.id, getRequestsForUser]);

  const fetchRecentMessages = async () => {
    if (!user?.id) return;
    const { data: messages } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("receiver_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!messages || messages.length === 0) {
      setRecentMessages([]);
      return;
    }

    const senderIds = [...new Set(messages.map(m => m.sender_id))];
    const { data: profiles } = await supabase
      .from("profiles_public")
      .select("user_id, name")
      .in("user_id", senderIds);

    const nameMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

    const latestBySender = new Map<string, RecentMessage>();
    messages.forEach(m => {
      if (!latestBySender.has(m.sender_id)) {
        latestBySender.set(m.sender_id, {
          id: m.id,
          senderId: m.sender_id,
          senderName: nameMap.get(m.sender_id) || "Unknown",
          text: m.text,
          timestamp: new Date(m.created_at),
        });
      }
    });

    setRecentMessages(Array.from(latestBySender.values()).slice(0, 5));
  };

  const pendingRequests = requests.filter(r => r.status === "pending");
  const activeRequests = requests.filter(r => r.status === "accepted");
  const completedRequests = requests.filter(r => r.status === "completed");

  const unseenNotifs = countUnreadItems([...pendingRequests, ...activeRequests], lastSeenNotifAt, (request) => request.updatedAt);
  const unseenMsgs = countUnreadItems(recentMessages, lastSeenMsgAt, (message) => message.timestamp);
  const totalNotifications = unseenNotifs + unseenMsgs;

  const handleOpenNotifications = () => {
    if (!notificationSeenKey || !messageSeenKey) return;

    const now = new Date();
    markSeen(notificationSeenKey, now);
    markSeen(messageSeenKey, now);
    setLastSeenNotifAt(now.getTime());
    setLastSeenMsgAt(now.getTime());
  };

  const handleOpenMessages = () => {
    if (messageSeenKey) {
      const now = new Date();
      markSeen(messageSeenKey, now);
      setLastSeenMsgAt(now.getTime());
    }

    navigate("/customer/messages");
  };

  const applyFilters = (workers: AppUser[]) => {
    return workers.filter(w => {
      if (skillFilter !== "All") {
        const workerSkills = (w.skill || "").split(",").map(s => s.trim());
        if (!workerSkills.includes(skillFilter)) return false;
      }
      if (locationFilter && !w.location?.toLowerCase().includes(locationFilter.toLowerCase())) return false;
      return true;
    });
  };

  const availableWorkers = applyFilters(allWorkers.filter(w => w.status === "available"));
  const busyWorkers = applyFilters(allWorkers.filter(w => w.status === "busy"));
  const offlineWorkers = applyFilters(allWorkers.filter(w => w.status === "offline" || !w.status));

  const handleSearch = () => {
    getAllWorkers().then(setAllWorkers);
    setShowResults(true);
  };

  const formatTimeAgo = (date: Date) => {
    const mins = Math.floor((Date.now() - date.getTime()) / 60000);
    if (mins < 1) return t("time.justNow");
    if (mins < 60) return `${mins}${t("time.mAgo")}`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}${t("time.hAgo")}`;
    return `${Math.floor(hrs / 24)}${t("time.dAgo")}`;
  };

  const sidebarItems = [
    { icon: LayoutDashboard, label: t("common.profile"), path: "/customer/dashboard" },
    { icon: MessageSquare, label: t("common.messages"), path: "/customer/messages", badge: unseenMsgs },
    { icon: History, label: t("common.history"), path: "/customer/history" },
    { icon: Users, label: t("common.contacts"), path: "/customer/contacts" },
    { icon: Settings, label: t("common.settings"), path: "#settings" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10">
            {user?.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
            <AvatarFallback className="gradient-accent text-accent-foreground">{user?.name?.[0] || "C"}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground text-sm">{user?.name || "Customer"}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {sidebarItems.map(item => (
          <button key={item.path} onClick={() => {
            if (item.path === "#settings") { setShowSettings(!showSettings); setSidebarOpen(false); }
            else { navigate(item.path); setSidebarOpen(false); }
          }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-foreground hover:bg-muted transition-colors">
            <item.icon className="w-4 h-4 text-muted-foreground" />
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge && item.badge > 0 && (
              <span className="w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center">{item.badge}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="p-3 border-t border-border">
        <button onClick={() => logout()} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors">
          <LogOut className="w-4 h-4" />{t("common.logout")}
        </button>
      </div>
    </div>
  );

  const WorkerCard = ({ w, i }: { w: AppUser; i: number }) => (
    <motion.div key={w.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
      onClick={() => navigate(`/customer/worker/${w.id}`)}
      className="glass-card rounded-2xl p-5 cursor-pointer hover:border-primary/30 hover:shadow-xl transition-all group">
      <div className="flex items-center gap-3 mb-3">
        <Avatar className="w-12 h-12">
          {w.avatar ? <AvatarImage src={w.avatar} alt={w.name} /> : null}
          <AvatarFallback className="gradient-primary text-primary-foreground">{w.name[0]}</AvatarFallback>
        </Avatar>
        <div>
          <h4 className="font-medium text-foreground">{w.name}</h4>
              <p className="text-xs text-muted-foreground">{t("visit.statusAppears")}</p>
        </div>
      </div>
      <div className="space-y-1 text-sm text-muted-foreground">
        <p className="flex items-center gap-1.5"><Wrench className="w-3.5 h-3.5" />{w.skill}</p>
        <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{w.location}</p>
        <p className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5" />{w.experience} {t("dash.yrsExp")}</p>
      </div>
      <div className="mt-3 flex items-center text-primary text-sm font-medium group-hover:gap-2 transition-all">
        {t("dash.viewProfile")} <ArrowRight className="w-4 h-4 ml-1" />
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild><Button variant="ghost" size="icon"><Menu className="w-5 h-5" /></Button></SheetTrigger>
              <SheetContent side="left" className="w-64 p-0"><SidebarContent /></SheetContent>
            </Sheet>
            <div className="flex items-center gap-2">
              <Avatar className="w-8 h-8">
                {user?.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
                <AvatarFallback className="gradient-accent text-accent-foreground text-xs">{user?.name?.[0] || "C"}</AvatarFallback>
              </Avatar>
              <span className="font-heading font-semibold text-foreground hidden sm:block">{user?.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </Button>
            <Popover onOpenChange={(open) => { if (open) handleOpenNotifications(); }}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="w-5 h-5" />
                  {totalNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
                      {totalNotifications > 9 ? "9+" : totalNotifications}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="end">
                <div className="p-3 border-b border-border">
                  <h4 className="font-heading font-semibold text-foreground text-sm">{t("dash.notifications")}</h4>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {activeRequests.map(r => (
                    <button key={r.id} onClick={() => navigate("/customer/history")}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left border-b border-border/50">
                      <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{r.workerName} {t("dash.accepted")}</p>
                        <p className="text-xs text-muted-foreground">{r.workType} • {formatTimeAgo(r.createdAt)}</p>
                      </div>
                    </button>
                  ))}
                  {pendingRequests.map(r => (
                    <button key={r.id} onClick={() => navigate("/customer/history")}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left border-b border-border/50">
                      <div className="w-8 h-8 rounded-full bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
                        <Clock className="w-4 h-4 text-yellow-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{t("dash.waitingFor")} {r.workerName}</p>
                        <p className="text-xs text-muted-foreground">{r.workType} • {formatTimeAgo(r.createdAt)}</p>
                      </div>
                    </button>
                  ))}
                  {recentMessages.map(m => (
                    <button key={m.id} onClick={handleOpenMessages}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left border-b border-border/50">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <MessageSquare className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{m.senderName}</p>
                        <p className="text-xs text-muted-foreground truncate">{m.text}</p>
                      </div>
                    </button>
                  ))}
                   {totalNotifications === 0 && (
                    <div className="p-6 text-center text-muted-foreground text-sm">{t("dash.noNotifications")}</div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-6">
        {/* Settings Panel */}
        {showSettings && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-heading font-semibold text-foreground">{t("common.settings")}</h3>
            <div className="flex items-center justify-between">
              <span className="text-sm text-foreground">{t("common.language")}</span>
              <LanguageSelector compact />
            </div>
            <ChangePasswordDialog />
          </motion.div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Clock, label: t("dash.pending"), value: pendingRequests.length, color: "text-yellow-500" },
            { icon: Briefcase, label: t("dash.active"), value: activeRequests.length, color: "text-primary" },
            { icon: CheckCircle2, label: t("dash.completed"), value: completedRequests.length, color: "text-green-500" },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}
              className="glass-card rounded-xl p-4 text-center">
              <stat.icon className={`w-6 h-6 mx-auto mb-1 ${stat.color}`} />
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Active Jobs Summary */}
        {activeRequests.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-5">
            <h3 className="font-heading font-semibold text-foreground mb-3">{t("dash.yourActiveJobs")}</h3>
            {activeRequests.map(r => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 mb-1 transition-colors">
                <Avatar className="w-10 h-10"><AvatarFallback className="bg-primary/10 text-primary">{r.workerName[0]}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{r.workerName}</p>
                  <p className="text-xs text-muted-foreground">{r.workType} • {r.location}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => navigate(`/customer/messages?user=${r.workerId}`)}>
                  <MessageSquare className="w-3.5 h-3.5 mr-1" /> Chat
                </Button>
              </div>
            ))}
          </motion.div>
        )}

        {/* Search Workers */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card rounded-2xl p-6">
          <h2 className="font-heading font-bold text-foreground text-xl mb-4">{t("dash.searchWorkers")}</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <Select value={skillFilter} onValueChange={setSkillFilter}>
              <SelectTrigger><SelectValue placeholder={t("dash.filterBySkill")} /></SelectTrigger>
              <SelectContent>{SKILLS.map(s => <SelectItem key={s} value={s}>{s === "All" ? t("common.all") : s}</SelectItem>)}</SelectContent>
            </Select>
            <Input value={locationFilter} onChange={e => setLocationFilter(e.target.value)} placeholder={t("dash.searchByLocation")} />
            <Button onClick={handleSearch} className="gradient-primary text-primary-foreground gap-2">
              <Search className="w-4 h-4" /> {t("common.search")}
            </Button>
          </div>
        </motion.div>

        <Tabs defaultValue="available" className="w-full">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="available" className="gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />{t("dash.available")} ({availableWorkers.length})</TabsTrigger>
            <TabsTrigger value="busy" className="gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500" />{t("dash.busy")} ({busyWorkers.length})</TabsTrigger>
            <TabsTrigger value="offline" className="gap-1.5"><span className="w-2 h-2 rounded-full bg-muted-foreground/50" />{t("dash.offline")} ({offlineWorkers.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="available">
            {availableWorkers.length === 0 ? <p className="text-center text-muted-foreground py-12">{t("dash.noWorkersFound")}</p> : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">{availableWorkers.map((w, i) => <WorkerCard key={w.id} w={w} i={i} />)}</div>
            )}
          </TabsContent>
          <TabsContent value="busy">
            {busyWorkers.length === 0 ? <p className="text-center text-muted-foreground py-12">{t("dash.noWorkersFound")}</p> : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">{busyWorkers.map((w, i) => <WorkerCard key={w.id} w={w} i={i} />)}</div>
            )}
          </TabsContent>
          <TabsContent value="offline">
            {offlineWorkers.length === 0 ? <p className="text-center text-muted-foreground py-12">{t("dash.noWorkersFound")}</p> : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">{offlineWorkers.map((w, i) => <WorkerCard key={w.id} w={w} i={i} />)}</div>
            )}
          </TabsContent>
        </Tabs>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="grid grid-cols-3 gap-3">
          {[
            { icon: MessageSquare, label: t("common.messages"), path: "/customer/messages", badge: unseenMsgs },
            { icon: History, label: t("common.history"), path: "/customer/history" },
            { icon: Users, label: t("common.contacts"), path: "/customer/contacts" },
          ].map(action => (
            <Button key={action.path} variant="outline" onClick={() => action.path === "/customer/messages" ? handleOpenMessages() : navigate(action.path)}
              className="h-auto py-4 flex flex-col items-center gap-2 relative">
              <action.icon className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs">{action.label}</span>
              {action.badge && action.badge > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center">
                  {action.badge}
                </span>
              )}
            </Button>
          ))}
        </motion.div>
      </main>
    </div>
  );
};

export default CustomerDashboard;
