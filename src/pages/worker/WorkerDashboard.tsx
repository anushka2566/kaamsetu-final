import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useRequests } from "@/contexts/RequestContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Menu, Sun, Moon, Bell, LayoutDashboard, ClipboardList,
  History, MessageSquare, Users, LogOut, User, ChevronDown,
  Briefcase, CheckCircle2, Clock, Star, TrendingUp
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Popover, PopoverContent, PopoverTrigger
} from "@/components/ui/popover";
import { motion } from "framer-motion";
import type { JobRequest } from "@/contexts/RequestContext";
import WorkAssistantChat from "@/components/WorkAssistantChat";
import LanguageSelector from "@/components/LanguageSelector";
import { useLastSeen } from "@/hooks/useLastSeen";
import { countUnreadItems, getMessageSeenKey, getNotificationSeenKey, markSeen, readSeenAt } from "@/lib/unread";

const statusColors = {
  available: "bg-green-500",
  busy: "bg-yellow-500",
  offline: "bg-muted-foreground/50",
};

interface RecentMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
  isRead: boolean;
}

const WorkerDashboard = () => {
  const { user, logout, setWorkerStatus } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { getRequestsForUser } = useRequests();
  const { t } = useLanguage();
  const navigate = useNavigate();
  useLastSeen();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [requests, setRequests] = useState<JobRequest[]>([]);
  const [recentMessages, setRecentMessages] = useState<RecentMessage[]>([]);
  const [lastSeenNotifAt, setLastSeenNotifAt] = useState(0);
  const [lastSeenMsgAt, setLastSeenMsgAt] = useState(0);

  const notificationSeenKey = user?.id ? getNotificationSeenKey("worker", user.id) : null;
  const messageSeenKey = user?.id ? getMessageSeenKey("worker", user.id) : null;

  useEffect(() => {
    if (user?.id) {
      getRequestsForUser(user.id, "worker").then(setRequests);
      fetchRecentMessages();
    }
  }, [user?.id, getRequestsForUser]);

  useEffect(() => {
    if (!notificationSeenKey || !messageSeenKey) return;

    setLastSeenNotifAt(readSeenAt(notificationSeenKey));
    setLastSeenMsgAt(readSeenAt(messageSeenKey));
  }, [notificationSeenKey, messageSeenKey]);

  // Poll for updates every 10s
  useEffect(() => {
    if (!user?.id) return;
    const interval = setInterval(() => {
      getRequestsForUser(user.id, "worker").then(setRequests);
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

    // Get unique sender IDs and fetch their names
    const senderIds = [...new Set(messages.map(m => m.sender_id))];
    const { data: profiles } = await supabase
      .from("profiles_public")
      .select("user_id, name")
      .in("user_id", senderIds);

    const nameMap = new Map((profiles || []).map(p => [p.user_id, p.name]));

    // Group by sender, take latest message per sender
    const latestBySender = new Map<string, RecentMessage>();
    messages.forEach(m => {
      if (!latestBySender.has(m.sender_id)) {
        latestBySender.set(m.sender_id, {
          id: m.id,
          senderId: m.sender_id,
          senderName: nameMap.get(m.sender_id) || "Unknown",
          text: m.text,
          timestamp: new Date(m.created_at),
          isRead: false,
        });
      }
    });

    setRecentMessages(Array.from(latestBySender.values()).slice(0, 5));
  };

  const pendingRequests = requests.filter(r => r.status === "pending");
  const activeRequests = requests.filter(r => r.status === "accepted");
  const completedRequests = requests.filter(r => r.status === "completed");

  const unseenNotifs = countUnreadItems(pendingRequests, lastSeenNotifAt, (request) => request.updatedAt);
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

    navigate("/worker/messages");
  };

  // Calculate average rating
  const ratedJobs = completedRequests.filter(r => r.rating);
  const avgRating = ratedJobs.length > 0
    ? (ratedJobs.reduce((sum, r) => sum + (r.rating || 0), 0) / ratedJobs.length).toFixed(1)
    : "N/A";

  const sidebarItems = [
    { icon: LayoutDashboard, label: t("dash.myDashboard"), path: "/worker/dashboard" },
    { icon: ClipboardList, label: t("requests.title"), path: "/worker/requests", badge: pendingRequests.length },
    { icon: History, label: t("common.history"), path: "/worker/history" },
    { icon: MessageSquare, label: t("common.messages"), path: "/worker/messages", badge: unseenMsgs },
    { icon: Users, label: t("common.contacts"), path: "/worker/contacts" },
    { icon: User, label: t("common.profile"), path: "/worker/profile" },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10">
            {user?.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
            <AvatarFallback className="gradient-primary text-primary-foreground">{user?.name?.[0] || "W"}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground text-sm">{user?.name || "Worker"}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {sidebarItems.map(item => (
          <button key={item.path} onClick={() => { navigate(item.path); setSidebarOpen(false); }}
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

  const formatTimeAgo = (date: Date) => {
    const mins = Math.floor((Date.now() - date.getTime()) / 60000);
    if (mins < 1) return t("time.justNow");
    if (mins < 60) return `${mins}${t("time.mAgo")}`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}${t("time.hAgo")}`;
    return `${Math.floor(hrs / 24)}${t("time.dAgo")}`;
  };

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
                <AvatarFallback className="gradient-primary text-primary-foreground text-xs">{user?.name?.[0] || "W"}</AvatarFallback>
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
                  {pendingRequests.map(r => (
                    <button key={r.id} onClick={() => navigate("/worker/requests")}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left border-b border-border/50">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <ClipboardList className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{t("dash.newRequestFrom")} {r.customerName}</p>
                        <p className="text-xs text-muted-foreground">{r.workType} • {formatTimeAgo(r.createdAt)}</p>
                      </div>
                    </button>
                  ))}
                  {recentMessages.map(m => (
                    <button key={m.id} onClick={handleOpenMessages}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 text-left border-b border-border/50">
                      <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                        <MessageSquare className="w-4 h-4 text-accent-foreground" />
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
        {/* Status Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-bold text-foreground text-lg">{t("dash.status")}</h2>
              <p className="text-muted-foreground text-sm">{t("dash.setAvailability")}</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${statusColors[user?.status || "offline"]}`} />
                  <span className="capitalize">{user?.status || "offline"}</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {(["available", "busy", "offline"] as const).map(s => (
                  <DropdownMenuItem key={s} onClick={() => setWorkerStatus(s)} className="gap-2 capitalize">
                    <span className={`w-2 h-2 rounded-full ${statusColors[s]}`} />{s}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Clock, label: t("dash.pending"), value: pendingRequests.length, color: "text-yellow-500" },
            { icon: Briefcase, label: t("dash.activeJobs"), value: activeRequests.length, color: "text-primary" },
            { icon: CheckCircle2, label: t("dash.completed"), value: completedRequests.length, color: "text-green-500" },
            { icon: Star, label: t("dash.rating"), value: avgRating, color: "text-yellow-500" },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}
              className="glass-card rounded-xl p-4 text-center">
              <stat.icon className={`w-6 h-6 mx-auto mb-1 ${stat.color}`} />
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Incoming Requests */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-5 cursor-pointer hover:border-primary/30 transition-colors"
            onClick={() => navigate("/worker/requests")}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-foreground">{t("dash.requests")}</h3>
              <Badge variant={pendingRequests.length > 0 ? "destructive" : "secondary"}>{pendingRequests.length} {t("dash.new")}</Badge>
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("dash.noPending")}</p>
            ) : (
              pendingRequests.slice(0, 3).map(r => (
                <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 mb-1">
                  <Avatar className="w-8 h-8"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs">{r.customerName[0]}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{r.customerName}</p>
                    <p className="text-xs text-muted-foreground truncate">{r.workType} • {r.location}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{formatTimeAgo(r.createdAt)}</span>
                </div>
              ))
            )}
            {pendingRequests.length > 3 && (
              <p className="text-xs text-primary font-medium mt-2">+{pendingRequests.length - 3} {t("dash.more")}</p>
            )}
          </motion.div>

          {/* Recent Messages */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="glass-card rounded-2xl p-5 cursor-pointer hover:border-primary/30 transition-colors"
            onClick={handleOpenMessages}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-foreground">{t("common.messages")}</h3>
              {unseenMsgs > 0 && (
                <Badge variant="destructive">{unseenMsgs} new</Badge>
              )}
            </div>
            {recentMessages.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("dash.noMessages")}</p>
            ) : (
              recentMessages.slice(0, 3).map(m => (
                <div key={m.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 mb-1">
                  <Avatar className="w-8 h-8"><AvatarFallback className="bg-secondary text-secondary-foreground text-xs">{m.senderName[0]}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{m.senderName}</p>
                    <p className="text-xs text-muted-foreground truncate">{m.text}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{formatTimeAgo(m.timestamp)}</span>
                </div>
              ))
            )}
          </motion.div>
        </div>

        {/* Active Jobs */}
        {activeRequests.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-foreground">Active Jobs</h3>
              <Badge variant="secondary">{activeRequests.length} active</Badge>
            </div>
            {activeRequests.slice(0, 4).map(r => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 mb-1 transition-colors">
                <Avatar className="w-10 h-10"><AvatarFallback className="bg-primary/10 text-primary">{r.customerName[0]}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{r.customerName}</p>
                  <p className="text-xs text-muted-foreground">{r.workType} • {r.location}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); navigate(`/worker/messages?user=${r.customerId}`); }}>
                    <MessageSquare className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: ClipboardList, label: "Requests", path: "/worker/requests", badge: pendingRequests.length },
            { icon: MessageSquare, label: "Messages", path: "/worker/messages", badge: unseenMsgs },
            { icon: History, label: "History", path: "/worker/history" },
            { icon: User, label: "My Profile", path: "/worker/profile" },
          ].map(action => (
            <Button key={action.path} variant="outline" onClick={() => action.path === "/worker/messages" ? handleOpenMessages() : navigate(action.path)}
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
      <WorkAssistantChat />
    </div>
  );
};

export default WorkerDashboard;
