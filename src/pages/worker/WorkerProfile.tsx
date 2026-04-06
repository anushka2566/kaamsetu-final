import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Camera, Pencil, MapPin, Wrench, Star, Phone, User, Loader2, Settings } from "lucide-react";
import { toast } from "sonner";
import WorkAssistantChat from "@/components/WorkAssistantChat";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import LanguageSelector from "@/components/LanguageSelector";
import WorkerGallery from "@/components/WorkerGallery";

const ALL_SKILLS = ["Plumber", "Electrician", "Carpenter", "Cleaner", "Painter", "Mason", "AC Repair", "Mechanic"];

const parseSkills = (skill?: string): string[] => {
  if (!skill) return [];
  return skill.split(",").map(s => s.trim()).filter(Boolean);
};

const WorkerProfile = () => {
  const { user, updateProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(!user?.profileCompleted);
  const [saving, setSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: user?.name || "",
    skills: parseSkills(user?.skill),
    location: user?.location || "",
    experience: user?.experience?.toString() || "",
    description: user?.description || "",
    phone: user?.phone || "",
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const toggleSkill = (skill: string) => {
    setForm(p => ({
      ...p,
      skills: p.skills.includes(skill) ? p.skills.filter(s => s !== skill) : [...p.skills, skill],
    }));
  };

  const handleSave = async () => {
    if (!user) return;
    if (form.skills.length === 0) {
      toast.error("Please select at least one skill");
      return;
    }
    setSaving(true);
    try {
      let avatarUrl = user.avatar;
      if (avatarFile) {
        const fileExt = avatarFile.name.split('.').pop();
        const filePath = `${user.id}/avatar.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, avatarFile, { upsert: true });
        if (!uploadError) {
          const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
          avatarUrl = publicUrl;
        }
      }
      await updateProfile({
        name: form.name, skill: form.skills.join(", "), location: form.location,
        experience: parseInt(form.experience) || 0, description: form.description,
        phone: form.phone, avatar: avatarUrl,
      });
      toast.success("Profile saved successfully!");
      setIsEditing(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const displaySkills = parseSkills(user?.skill);

  // View Mode
  if (!isEditing && user?.profileCompleted) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
              <h1 className="font-heading font-bold text-foreground">{t("common.profile")}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
                <Settings className="w-5 h-5" />
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setIsEditing(true)}>
                <Pencil className="w-4 h-4" /> {t("profile.update")}
              </Button>
            </div>
          </div>
        </header>
        <main className="max-w-2xl mx-auto p-4 space-y-4">
          {showSettings && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="glass-card rounded-2xl p-5 space-y-4">
              <h3 className="font-heading font-semibold text-foreground">{t("common.settings")}</h3>
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground">{t("common.language")}</span>
                <LanguageSelector compact />
              </div>
              <ChangePasswordDialog />
              <div className="pt-2 border-t border-border">
                <Button
                  variant="destructive"
                  className="w-full gap-2"
                  onClick={async () => {
                    if (!confirm(t("settings.deleteConfirm") || "Are you sure you want to delete your account? This action cannot be undone.")) return;
                    try {
                      const { data: { session } } = await supabase.auth.getSession();
                      if (!session) throw new Error("Not authenticated");
                      const res = await supabase.functions.invoke("delete-account", {
                        headers: { Authorization: `Bearer ${session.access_token}` },
                      });
                      if (res.error) throw res.error;
                      // User is already deleted from auth, just clear local session and redirect
                      try { await supabase.auth.signOut({ scope: 'local' }); } catch {}
                      localStorage.clear();
                      window.location.href = "/";
                    } catch (err: any) {
                      toast.error(err.message || "Failed to delete account");
                    }
                  }}
                >
                  {t("settings.deleteAccount") || "Delete Account"}
                </Button>
              </div>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6">
            <div className="flex flex-col items-center text-center mb-6">
              <Avatar className="w-24 h-24 mb-3">
                {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
                <AvatarFallback className="gradient-primary text-primary-foreground text-3xl">{user.name?.[0] || "W"}</AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-heading font-bold text-foreground">{user.name}</h2>
              <div className="flex items-center gap-1 mt-1">
                <span className={`w-2.5 h-2.5 rounded-full ${user.status === "available" ? "bg-green-500" : user.status === "busy" ? "bg-yellow-500" : "bg-muted-foreground/50"}`} />
                <span className="text-sm text-muted-foreground capitalize">{user.status || "offline"}</span>
              </div>
            </div>
            <div className="space-y-3">
              {displaySkills.length > 0 && (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-muted/50">
                  <Wrench className="w-5 h-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">{t("profile.skill")}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {displaySkills.map(s => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {user.location && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <MapPin className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">{t("profile.location")}</p><p className="font-medium text-foreground">{user.location}</p></div>
                </div>
              )}
              {user.experience !== undefined && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <Star className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">{t("profile.experience")}</p><p className="font-medium text-foreground">{user.experience} {t("profile.years")}</p></div>
                </div>
              )}
              {user.phone && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <Phone className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">{t("profile.phone")}</p><p className="font-medium text-foreground">{user.phone}</p></div>
                </div>
              )}
              {user.email && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <User className="w-5 h-5 text-primary" /><div><p className="text-xs text-muted-foreground">{t("auth.email")}</p><p className="font-medium text-foreground">{user.email}</p></div>
                </div>
              )}
            </div>
            {user.description && (
              <div className="mt-4 p-3 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">{t("profile.about")}</p>
                <p className="text-sm text-foreground">{user.description}</p>
              </div>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-5">
            <WorkerGallery workerId={user.id} editable />
          </motion.div>
        </main>
        <WorkAssistantChat />
      </div>
    );
  }

  // Edit Mode
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => user?.profileCompleted ? setIsEditing(false) : navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-heading font-bold text-foreground">
            {user?.profileCompleted ? t("profile.update") : t("profile.createProfile")}
          </h1>
        </div>
      </header>
      <main className="max-w-2xl mx-auto p-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6 space-y-6">
          <div className="flex justify-center">
            <div className="relative">
              <Avatar className="w-24 h-24 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                {avatarPreview ? <AvatarImage src={avatarPreview} alt="Profile" /> : null}
                <AvatarFallback className="gradient-primary text-primary-foreground text-2xl">{form.name?.[0] || "W"}</AvatarFallback>
              </Avatar>
              <button onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md">
                <Camera className="w-4 h-4" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">{t("profile.tapUpload")}</p>
          <div className="space-y-4">
            <div><Label>{t("auth.name")}</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div>
              <Label>{t("profile.skill")} ({form.skills.length} selected)</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {ALL_SKILLS.map(skill => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      form.skills.includes(skill)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted text-muted-foreground border-border hover:border-primary/50"
                    }`}
                  >
                    {form.skills.includes(skill) && <span className="mr-1">✓</span>}
                    {skill}
                  </button>
                ))}
              </div>
              {form.skills.length === 0 && (
                <p className="text-xs text-destructive mt-1">Select at least one skill</p>
              )}
            </div>
            <div><Label>{t("profile.location")}</Label><Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="e.g., Mumbai" /></div>
            <div><Label>{t("profile.experience")} (years)</Label><Input type="number" value={form.experience} onChange={e => setForm(p => ({ ...p, experience: e.target.value }))} /></div>
            <div><Label>{t("profile.phone")}</Label><Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765 43210" /></div>
            <div><Label>{t("profile.about")}</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder={t("profile.tellCustomers")} /></div>
          </div>
          <Button onClick={handleSave} className="w-full gradient-primary text-primary-foreground gap-2" disabled={saving || form.skills.length === 0}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t("common.save")}
          </Button>
        </motion.div>
      </main>
      <WorkAssistantChat />
    </div>
  );
};

export default WorkerProfile;
