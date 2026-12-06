
'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import type { Member } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { CircleDollarSign, Search, Loader2, Calendar } from 'lucide-react';
import { intelligentMemberSearch } from '@/lib/actions';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SubscriptionReceiptCard, { type SubscriptionReceiptData } from '@/components/dashboard/subscription-receipt-card';
import { TREASURER_NAME } from '@/lib/report-utils';

export default function PaymentSection() {
  const { members, activeUser, processPayment, getMemberStatus } = useFirebase();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [paymentYear, setPaymentYear] = useState(Math.max(2025, new Date().getFullYear()).toString());
  const [paymentMethod, setPaymentMethod] = useState<'نقدي' | 'تحويل مصرفي' | 'صك'>('نقدي');
  const [lastReceipt, setLastReceipt] = useState<SubscriptionReceiptData | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  const performSearch = useCallback(async (term: string) => {
    if (!term.trim()) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const memberNames = members.map(m => m.name);
      const result = await intelligentMemberSearch({ searchTerm: term, existingMemberNames: memberNames });
      setSuggestions(result.suggestedNames);
    } catch (error) {
      console.error("Search failed:", error);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, [members]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setSearchTerm(term);
    setSelectedMember(null);
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    if (term.trim() === '') {
      setSuggestions([]);
    } else {
      debounceTimeout.current = setTimeout(() => {
        performSearch(term);
      }, 300);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, []);

  const handleSuggestionClick = (name: string) => {
    setSearchTerm(name);
    setSuggestions([]);
    const member = members.find(m => m.name === name);
    if (member) {
      setSelectedMember(member);
      const status = getMemberStatus(member.amount, member.year, undefined, member.paymentDate, member.isCanceled);
      if (status.lastFullYear) {
        const nextYear = parseInt(status.lastFullYear) + 1;
        if (nextYear <= 2125) {
            setPaymentYear(nextYear.toString());
        }
      } else {
        setPaymentYear(member.year || '2025');
      }
    }
    setPaymentAmount('');
    setPaymentDate(new Date().toLocaleDateString('en-CA'));
  };

  const handleProcessPayment = () => {
    const amount = Number(paymentAmount);
    if (!selectedMember || !amount || amount <= 0) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى إدخال مبلغ صحيح.',
      });
      return;
    }

    const formattedDate = new Date(paymentDate).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    processPayment(selectedMember.id, amount, formattedDate, paymentYear);

    const receiptNumber = `SUB-${paymentYear}-${String(Date.now()).slice(-5)}`;
    setLastReceipt({
      receiptNumber,
      memberName: selectedMember.name,
      memberNumber: selectedMember.memberNumber,
      phone: selectedMember.phone,
      year: paymentYear,
      paidAmount: amount,
      previousBalance: selectedMember.amount,
      newTotalBalance: selectedMember.amount + amount,
      paymentDate: formattedDate,
      paymentMethod,
      staffName: activeUser?.name || TREASURER_NAME,
      description: `سداد قيمة اشتراك جمعية آل بوعوجة لعام ${paymentYear}`,
    });

    toast({
      title: 'نجاح',
      description: `تم تسجيل دفع مبلغ ${amount} د.ل لعام ${paymentYear} وإصدار إيصال الدفع.`,
    });
    setSelectedMember(null);
    setSearchTerm('');
    setPaymentAmount('');
  };

  const currentStatus = selectedMember ? getMemberStatus(selectedMember.amount, selectedMember.year, paymentYear, selectedMember.paymentDate, selectedMember.isCanceled) : null;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <CircleDollarSign className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold">دفع قيمة اشتراك</h1>
      </div>

      {lastReceipt && (
        <SubscriptionReceiptCard
          receipt={lastReceipt}
          onClose={() => setLastReceipt(null)}
        />
      )}

      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Input
              type="text"
              placeholder="ابحث باسم العضو لتسجيل دفع..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="p-6 text-base"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              {loading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : <Search className="h-5 w-5 text-muted-foreground" />}
            </div>
            {suggestions.length > 0 && (
              <div className="absolute z-10 mt-1 w-full rounded-lg border bg-card shadow-lg max-h-60 overflow-y-auto">
                {suggestions.map((name) => (
                  <div
                    key={name}
                    className="cursor-pointer p-3 text-right hover:bg-accent"
                    onClick={() => handleSuggestionClick(name)}
                  >
                    {name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedMember && currentStatus && (
            <div className="mt-6 space-y-4 rounded-lg border border-secondary/50 bg-muted/30 p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h4 className="text-xl font-bold">{selectedMember.name}</h4>
                  <p className="text-sm text-muted-foreground">
                      إجمالي الرصيد الحالي: <span className="font-bold text-primary">{selectedMember.amount} د.ل</span> | 
                      الحالة لعام {paymentYear}: <b className={currentStatus.color}>{currentStatus.text}</b>
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-background p-2 rounded-lg border">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">سنة الدفع:</span>
                  <Select value={paymentYear} onValueChange={setPaymentYear}>
                    <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map(y => (
                        <SelectItem key={y} value={y}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                 <div className="space-y-2">
                  <Label htmlFor="paymentAmount">القيمة المراد دفعها الآن (د.ل):</Label>
                  <Input
                    id="paymentAmount"
                    type="number"
                    placeholder="أدخل المبلغ بالدينار"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="bg-background"
                  />
                  <p className="text-xs text-muted-foreground">ملاحظة: الاشتراك السنوي متغير حسب السنة المحددة.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentDate">تاريخ الدفعة:</Label>
                  <Input
                    id="paymentDate"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label>طريقة الدفع:</Label>
                  <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as 'نقدي' | 'تحويل مصرفي' | 'صك')}>
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="نقدي">نقدي</SelectItem>
                      <SelectItem value="تحويل مصرفي">تحويل مصرفي</SelectItem>
                      <SelectItem value="صك">صك</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleProcessPayment} size="lg" className="w-full bg-secondary hover:bg-secondary/90 !mt-6 text-lg py-6">
                تأكيد عملية الدفع وإصدار الإيصال لعام {paymentYear}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
