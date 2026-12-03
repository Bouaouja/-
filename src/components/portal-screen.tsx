'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Loader2, EyeOff, Eye, Sun, Moon, MessageCircle } from 'lucide-react';
import PublicSearch from '@/components/public-search';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { useTheme } from 'next-themes';

function AdminLogin({ onToggle, isFirstUser }: { onToggle?: () => void; isFirstUser: boolean }) {
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, addStaff } = useFirebase();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleAction = async () => {
    if (isFirstUser && !name) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الرجاء إدخل اسم المدير.' });
      return;
    }
    if (!username || !password) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الرجاء إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }
    setIsLoading(true);
    if (isFirstUser) {
      const result = await addStaff({ name, user: username, pass: password, role: 'admin' });
      if (result.success) {
        toast({ title: 'نجاح', description: 'تم إنشاء حساب المدير. جاري تسجيل الدخول...' });
        await login(username, password);
      } else {
        toast({ variant: 'destructive', title: 'خطأ في التسجيل', description: result.message });
      }
    } else {
      const { success } = await login(username, password);
      if (!success) {
        toast({ variant: 'destructive', title: 'خطأ في تسجيل الدخول', description: 'البيانات المدخلة غير صحيحة.' });
      }
    }
    setIsLoading(false);
  };

  return (
    <Card className="w-full max-w-lg border-0 shadow-none md:border md:shadow-xl">
      <CardHeader className="text-center">
        <div className="w-24 h-24 rounded-full bg-white p-1 shadow-md ring-2 ring-primary/20 overflow-hidden mx-auto mb-3">
          <img
            src="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg"
            alt="شعار قبيلة بوعوجه"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <CardTitle className="font-headline text-3xl md:text-4xl text-primary">
          {isFirstUser ? 'تسجيل المدير الأول' : 'دخول الموظفين'}
        </CardTitle>
        {isFirstUser && <p className="text-muted-foreground">هذه الشاشة لإنشاء حساب المدير الأول للنظام.</p>}
      </CardHeader>
      <CardContent className="space-y-4 p-6 md:p-8">
        {isFirstUser && (
          <Input
            type="text"
            placeholder="الاسم الكامل للمدير"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl p-6 text-lg text-right"
          />
        )}
        <Input
          type="text"
          placeholder="اسم المستخدم"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-xl p-6 text-lg text-right"
        />
        <div className="relative">
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="كلمة السر"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl p-6 text-lg text-right"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 text-muted-foreground"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        <Button size="lg" className="w-full rounded-xl p-6 text-lg" onClick={handleAction} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="ml-2 h-5 w-5 animate-spin" />
              {isFirstUser ? 'جاري الإنشاء...' : 'جاري الدخول...'}
            </>
          ) : isFirstUser ? (
            'إنشاء حساب المدير'
          ) : (
            'دخول'
          )}
        </Button>
        {!isFirstUser && onToggle && (
          <Button variant="link" className="w-full text-muted-foreground" onClick={onToggle}>
            العودة للبحث العام
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function PortalScreen() {
  const { firestore, showLoginPortal, setShowLoginPortal } = useFirebase();
  const { theme, setTheme } = useTheme();
  const [isFirstUser, setIsFirstUser] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkFirstUser() {
      if (!firestore) return;
      try {
        const staffCollectionRef = collection(firestore, 'staff');
        const q = query(staffCollectionRef, limit(1));
        const snapshot = await getDocs(q);
        setIsFirstUser(snapshot.empty);
      } catch {
        setIsFirstUser(false);
      }
    }
    checkFirstUser();
  }, [firestore]);

  if (isFirstUser === null) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (isFirstUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <AdminLogin isFirstUser={true} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-[0.04] dark:opacity-[0.05] select-none"
      >
        <img
          src="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg"
          alt=""
          className="w-[520px] max-w-[85vw] aspect-square object-contain rounded-full"
        />
      </div>

      <div className="fixed top-4 right-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-full h-12 w-12 shadow-lg bg-background"
        >
          {theme === 'dark' ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
        </Button>
      </div>

      {showLoginPortal ? (
        <div className="relative z-10 w-full flex justify-center">
          <AdminLogin onToggle={() => setShowLoginPortal(false)} isFirstUser={false} />
        </div>
      ) : (
        <div className="relative z-10 flex w-full flex-col items-center gap-6">
          <PublicSearch />

          <div className="flex flex-col items-center gap-6 w-full max-w-4xl">
            <Button variant="link" className="text-primary text-xl font-bold" onClick={() => setShowLoginPortal(true)}>
              دخول الموظفين ←
            </Button>

            {/* قسم ميثاق الجمعية */}
            <Card className="w-full border-primary/20 bg-muted/30 shadow-sm">
              <CardContent className="p-6 md:p-10 text-right space-y-6">
                <h3 className="text-center font-bold text-2xl text-primary mb-6">بسم الله الرحمن الرحيم</h3>

                <p className="leading-relaxed text-lg font-semibold">
                  إنه في يوم 13 / 12 / 2025م، اجتمعت قبيلة عوجة بمنزل السيد/ أحمد جبريل عبد المالك، وذلك بخصوص إنشاء جمعية عيت عوجة للوفيات، وقد أقرّ الحاضرون النقاط التالية:
                </p>

                <div className="space-y-4 text-base md:text-lg">
                  <div className="flex items-start gap-3">
                    <span className="text-primary font-bold mt-1">•</span>
                    <p>تدفع الجمعية لمنتسبيها مبلغ 10,000 في حالة الوفاة لمن تجاوز عمره (5) سنوات، ومبلغ 5,000 لمن يتراوح عمره من سنة إلى (5) سنوات.</p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="text-primary font-bold mt-1">•</span>
                    <p>بعد يوم الدفن، تُعفى عائلة المتوفى من وجبات اللحم، ويُترك لهم حرية الاختيار.</p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="text-primary font-bold mt-1">•</span>
                    <p>تهتم هذه الجمعية بحالات الوفاة لمنتسبيها فقط، ولا تتطرق إلى أي التزامات أخرى.</p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="text-primary font-bold mt-1">•</span>
                    <p>الانقطاع لمدة (6) أشهر يُعدّ إلغاءً للاشتراك في هذه الجمعية.</p>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="text-primary font-bold mt-1">•</span>
                    <p>لا تُقبل الرغبة في الانضمام للجمعية عند حدوث حالة وفاة.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* قسم التواصل */}
            <Card className="w-full border-primary/10 bg-muted/30 backdrop-blur-sm rounded-3xl overflow-hidden shadow-sm">
              <CardContent className="p-6 md:p-10 text-right space-y-6">
                <div className="flex items-center gap-3 mb-2 justify-end">
                  <h4 className="text-xl font-black text-primary">للتواصل أو الاستفسار</h4>
                  <MessageCircle className="h-6 w-6 text-emerald-600" />
                </div>

                <p className="text-sm md:text-lg leading-relaxed font-semibold text-foreground/80">
                  للتواصل أو الاستفسار عن جمعية آل بوعوجة، أو في حال وجود أي مشكلة أو استفسار بخصوص دفع الاشتراك، يُرجى التواصل مع إدارة الجمعية عبر أيقونة الواتساب التالية:
                </p>

                <div className="pt-2 flex justify-center">
                  <a
                    href="https://wa.me/218921430874"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="تواصل عبر واتساب"
                    className="group flex flex-col items-center gap-3 p-5 rounded-3xl bg-background/80 border border-emerald-500/20 shadow-sm transition-all hover:scale-105 hover:border-emerald-500/50 hover:shadow-md"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 transition-transform group-hover:scale-110">
                      <MessageCircle className="h-9 w-9" />
                    </span>
                    <span className="text-base font-black text-emerald-600">تواصل عبر واتساب</span>
                  </a>
                </div>

                <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 text-center">
                  <p className="text-sm font-bold text-primary">
                    نسعد بخدمتكم والرد على جميع استفساراتكم في أقرب وقت.
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="text-center pb-12 opacity-30 mt-8">
              <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.5em]">SMART MANAGEMENT SYSTEM • 2025</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
