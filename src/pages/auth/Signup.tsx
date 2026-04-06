import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff, Wrench, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import LanguageSelector from "@/components/LanguageSelector";
import TermsDialog from "@/components/TermsDialog";

const Signup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const { signup, selectedRole, user, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === "worker" ? "/worker/dashboard" : "/customer/dashboard", { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      toast.error(t("auth.acceptTerms"));
      return;
    }
    setIsLoading(true);
    try {
      await signup(name, email, password);
      toast.success("Account created successfully! Welcome to KaamSetu!");
    } catch (error: any) {
      toast.error(error.message || "Signup failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-8 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}><ArrowLeft className="w-5 h-5" /></Button>
            <Wrench className="w-6 h-6 text-primary" />
            <span className="text-xl font-heading font-bold text-foreground">KaamSetu</span>
          </div>
          <LanguageSelector compact />
        </div>
        <h2 className="text-2xl font-heading font-bold text-foreground mb-1">{t("auth.signup")}</h2>
        <p className="text-muted-foreground text-sm mb-6">
          {selectedRole === "worker" ? t("auth.signupWorker") : t("auth.signupCustomer")}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">{t("auth.name")}</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder={t("auth.fullName")} required />
          </div>
          <div>
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="relative">
            <Label htmlFor="password">{t("auth.password")} ({t("auth.minChars")})</Label>
            <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-8 text-muted-foreground">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-start gap-2">
            <Checkbox id="terms" checked={acceptedTerms} onCheckedChange={(checked) => setAcceptedTerms(checked === true)} className="mt-1" />
            <label htmlFor="terms" className="text-sm text-muted-foreground leading-tight">
              {t("auth.terms").split("Terms & Conditions")[0]}
              <TermsDialog>
                <button type="button" className="text-primary font-medium hover:underline">{t("auth.termsConditions")}</button>
              </TermsDialog>
              {" " + t("auth.and") + " "}
              <TermsDialog>
                <button type="button" className="text-primary font-medium hover:underline">{t("auth.privacyPolicy")}</button>
              </TermsDialog>
            </label>
          </div>

          <Button type="submit" className="w-full gradient-primary text-primary-foreground" disabled={isLoading || !acceptedTerms}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : t("auth.signup")}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-4">
          {t("auth.already")} <Link to="/auth/signin" className="text-primary font-medium hover:underline">{t("auth.signin")}</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Signup;
