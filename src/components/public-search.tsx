
'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useFirebase } from '@/firebase';
import type { Member } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Users, UserCheck, Search, Landmark, Calendar, AlertCircle, Wallet, Receipt, BarChart3, ChevronDown, ChevronUp, UserX } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { clientSideMemberSearch } from '@/lib/utils';
import { formatPaymentDate } from '@/lib/report-utils';
import { Badge } from '@/components/ui/badge';

const StatCard = ({ title, value, icon, iconBgColor, fullWidth = false }: { title: string; value: string | number; icon: React.ReactNode, iconBgColor: string, fullWidth?: boolean }) => (
  <Card className={`overflow-hidden shadow-lg transition-transform hover:scale-105 border-none bg-background/50 backdrop-blur-sm ${fullWidth ? 'col-span-2 lg:col-span-4' : ''}`}>
    <CardContent className="flex items-center justify-between p-4">
      <div className={`flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-2xl shadow-inner ${iconBgColor}`}>
        {icon}
      </div>
      <div className="text-right flex-1 pr-4">
        <CardTitle className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
        <p className="mt-1 text-lg md:text-xl font-black text-foreground">{value}</p>
      </div>
    </CardContent>
  </Card>
);

export default function PublicSearch() {
  const { members = [], getMemberStatus, getStats } = useFirebase();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [result, setResult] = useState<Member | null>(null);
  const [showFinanceReport, setShowFinanceReport] = useState(false);
  const [reportYear, setReportYear] = useState<string>(Math.max(2025, new Date().getFullYear()).toString());
  const { toast } = useToast();

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    const results = clientSideMemberSearch(searchTerm, members.map(m => m.name));
    setSuggestions(results);
  }, [searchTerm, members]);

  const selectSuggestion = (name: string) => {
    setSearchTerm(name);
    setSuggestions([]);
    const found = members.find(m => m.name.trim() === name);
    if (found) setResult(found);
    setShowFinanceReport(false);
  };

  const handleQuery = () => {
    const trimmedTerm = searchTerm.trim();
    const normalizedTerm = trimmedTerm.replace(/أ|إ|آ/g, 'ا');
    if (normalizedTerm === 'اجمالي' || normalizedTerm === 'إجمالي') {
      setShowFinanceReport(true);
      setResult(null);
      return;
    }
    const found = members.find(m => m.name.trim() === trimmedTerm);
    if (found) {
      setResult(found);
      setSuggestions([]);
      setShowFinanceReport(false);
    } else {
      toast({ variant: 'destructive', title: 'عذراً', description: 'الاسم غير موجود في السجلات.' });
    }
  };

  const status = result && getMemberStatus ? getMemberStatus(result.amount, result.year, reportYear, result.paymentDate, result.isCanceled) : null;
  const stats = getStats ? getStats(reportYear) : null;
  const formatCurrency = (amount: number) => `${amount.toLocaleString()} د.ل`;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <Card className="w-full border-0 shadow-none md:border md:shadow-2xl bg-card/80 backdrop-blur-md overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-primary via-blue-400 to-secondary w-full" />
        <div className="bg-gradient-to-b from-primary/10 via-primary/5 to-transparent pt-8 pb-2 px-6 flex justify-center">
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-white p-1.5 shadow-xl ring-4 ring-primary/20 overflow-hidden">
            <img
              src="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg"
              alt="غلاف وشعار قبيلة بوعوجه"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
        </div>
        <CardHeader className="text-center pb-2 pt-2">
          <CardTitle className="font-headline text-4xl md:text-6xl text-primary font-black tracking-tighter">جمعية آل بوعوجة</CardTitle>
          <p className="text-muted-foreground font-medium mt-2">منظومة الإدارة الذكية والشفافية المالية</p>
        </CardHeader>
        
        <CardContent className="space-y-8 p-6 md:p-12">
          {/* محرك البحث */}
          <div className="space-y-4">
            <div className="relative group">
              <Input
                placeholder="ابحث عن اسمك الرباعي هنا..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setResult(null); }}
                className="rounded-2xl p-8 text-lg md:text-2xl text-center border-2 border-primary/10 focus:border-primary/40 shadow-sm transition-all bg-background/50"
              />
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-primary/40 group-focus-within:text-primary transition-colors" />
              
              {suggestions.length > 0 && (
                <div className="absolute top-full z-50 mt-2 w-full rounded-2xl border bg-card shadow-2xl max-h-72 overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
                  {suggestions.map(name => (
                    <div 
                      key={name} 
                      className="cursor-pointer p-5 text-right hover:bg-primary/5 text-lg font-bold border-b last:border-0 transition-colors" 
                      onClick={() => selectSuggestion(name)}
                    >
                      {name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Button 
                size="lg" 
                className="rounded-2xl px-12 py-7 text-xl font-black shadow-xl hover:shadow-primary/20 transition-all hover:-translate-y-1" 
                onClick={handleQuery}
              >
                استعلام عن الحالة
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="rounded-2xl px-8 py-7 text-lg font-bold border-2 gap-2"
                onClick={() => setShowFinanceReport(!showFinanceReport)}
              >
                {showFinanceReport ? <ChevronUp className="h-5 w-5" /> : <BarChart3 className="h-5 w-5" />}
                {showFinanceReport ? "إخفاء التقارير" : "عرض التقارير المالية"}
              </Button>
            </div>
          </div>

          {/* نتيجة بحث العضو */}
          {result && status && (
            <div className={`rounded-3xl p-8 text-white animate-in slide-in-from-top-6 duration-500 shadow-2xl relative overflow-hidden ${status.isCanceled ? 'bg-gradient-to-br from-red-600 to-red-900' : 'bg-gradient-to-br from-primary via-blue-600 to-blue-800'}`}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-center md:items-start gap-8">
                <div className="text-center md:text-right space-y-4">
                  <h3 className="text-3xl md:text-5xl font-black tracking-tight drop-shadow-md">{result.name}</h3>
                  <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                    <Badge className={`px-6 py-2 rounded-xl font-black text-base border-none shadow-xl ${status.isFullyPaid && !status.isCanceled ? 'bg-emerald-500 text-white' : 'bg-white text-destructive'}`}>
                      {status.text} {status.lastFullYear ? `لغاية ${status.lastFullYear}` : ''}
                    </Badge>
                  </div>
                </div>
                {status.isCanceled && (
                  <div className="bg-white/20 backdrop-blur-xl p-6 rounded-3xl border border-white/30 max-w-[280px] shadow-lg">
                     <div className="flex items-center gap-2 mb-2 justify-center text-white">
                        <AlertCircle className="h-5 w-5" />
                        <span className="font-black text-sm">تنبيه الميثاق</span>
                     </div>
                     <p className="text-xs font-bold leading-relaxed text-center opacity-90">تم إلغاء هذا الاشتراك من قِبل إدارة الجمعية.</p>
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10 text-sm border-t border-white/20 pt-10">
                <div className="space-y-1"><p className="opacity-70 font-bold text-[10px] tracking-widest uppercase">تاريخ الانضمام</p><p className="text-xl font-black">{result.year}</p></div>
                <div className="space-y-1"><p className="opacity-70 font-bold text-[10px] tracking-widest uppercase">الرصيد التراكمي</p><p className="text-xl font-black">{result.amount.toLocaleString()} د.ل</p></div>
                <div className="space-y-1"><p className="opacity-70 font-bold text-[10px] tracking-widest uppercase">الحالة السنوية</p><p className="text-xl font-black">{status.text.split(' ')[0]}</p></div>
                <div className="space-y-1"><p className="opacity-70 font-bold text-[10px] tracking-widest uppercase">آخر تحديث</p><p className="text-xl font-black">{formatPaymentDate(result.paymentDate, '---')}</p></div>
              </div>
            </div>
          )}

          {/* التقارير المالية العامة */}
          {showFinanceReport && stats && (
              <div className="space-y-8 pt-8 border-t border-dashed animate-in fade-in slide-in-from-bottom-8 duration-700">
                  <div className="flex flex-col items-center gap-6">
                    <div className="text-center">
                      <h3 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-2">التقارير المالية</h3>
                      <p className="text-muted-foreground text-sm font-medium">الوضع المالي المحدث للجمعية</p>
                    </div>
                    
                    <div className="flex items-center gap-4 bg-muted/50 p-3 rounded-3xl border shadow-inner">
                      <Calendar className="h-6 w-6 text-primary animate-pulse" />
                      <span className="text-sm font-black text-primary">سنة التقرير:</span>
                      <Select value={reportYear} onValueChange={setReportYear}>
                        <SelectTrigger className="w-[140px] bg-background border-none shadow-sm font-black text-lg rounded-2xl"><SelectValue /></SelectTrigger>
                        <SelectContent className="rounded-2xl">{years.map(y => <SelectItem key={y} value={y} className="font-bold">{y}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
                      <StatCard title={`إجمالي أعضاء حتى ${reportYear}`} value={stats.totalMembers} icon={<Users className="h-6 w-6 text-white" />} iconBgColor="bg-blue-500" />
                      <StatCard title={`المسددين لعام ${reportYear}`} value={stats.paidMembers} icon={<UserCheck className="h-6 w-6 text-white" />} iconBgColor="bg-green-500" />
                      <StatCard title={`غير المسددين لعام ${reportYear}`} value={stats.unpaidMembers} icon={<UserX className="h-6 w-6 text-white" />} iconBgColor="bg-red-500" />
                      <StatCard title={`المتبقي للتحصيل لعام ${reportYear}`} value={formatCurrency(stats.remainingForYear)} icon={<AlertCircle className="h-6 w-6 text-white" />} iconBgColor="bg-orange-500" />
                      
                      <StatCard title="إجمالي الإيرادات التراكمية" value={formatCurrency(stats.totalBalance)} icon={<Landmark className="h-6 w-6 text-white" />} iconBgColor="bg-blue-600" fullWidth />
                      <StatCard title="إجمالي المصروفات التراكمية" value={formatCurrency(stats.totalExpenses)} icon={<Receipt className="h-6 w-6 text-white" />} iconBgColor="bg-orange-600" fullWidth />
                      <StatCard title="صافي الخزينة الحالي" value={formatCurrency(stats.netBalance)} icon={<Wallet className="h-6 w-6 text-white" />} iconBgColor="bg-emerald-600" fullWidth />
                  </div>
              </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
