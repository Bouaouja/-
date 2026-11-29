'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import type { Member } from '@/lib/types';
import { MessageSquare, Search, Loader2, Users, Copy, Send } from 'lucide-react';
import { WhatsappIcon } from '@/components/icons';
import { intelligentMemberSearch } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';

export default function MessagesSection() {
  const { members, getMemberStatus } = useFirebase();
  const { familiesBranches, alertSettings } = useAssociation();
  const { toast } = useToast();

  // Single-member search state
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Bulk broadcast state
  const [audienceFilter, setAudienceFilter] = useState<'all' | 'unpaid' | 'partial' | 'paid' | 'family'>('unpaid');
  const [selectedFamily, setSelectedFamily] = useState('');
  const [bulkMessage, setBulkMessage] = useState(
    alertSettings.autoMessageTemplate ||
      'تحية طيبة من جمعية آل بوعوجة 🌹\nالأخ العضو: {الاسم}\nنود إعلامكم بحالة اشتراككم لعام {السنة}: {الحالة}.\nشاكرين تعاونكم.'
  );

  const performSearch = useCallback(async (term: string) => {
    if (!term.trim()) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const memberNames = members.map((m) => m.name);
      const result = await intelligentMemberSearch({ searchTerm: term, existingMemberNames: memberNames });
      setSuggestions(result.suggestedNames);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, [members]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setSearchTerm(term);
    setSelectedMember(null);
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    if (term.trim() === '') setSuggestions([]);
    else debounceTimeout.current = setTimeout(() => performSearch(term), 300);
  };

  useEffect(() => {
    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, []);

  const handleSuggestionClick = (name: string) => {
    setSearchTerm(name);
    setSuggestions([]);
    const member = members.find((m) => m.name === name);
    if (member) setSelectedMember(member);
  };

  const formatPhone = (raw: string) => {
    const digits = (raw || '').replace(/[^\d+]/g, '');
    if (digits.startsWith('09') && digits.length === 10) return `218${digits.slice(1)}`;
    return digits.replace(/^\+/, '');
  };

  const handleSendMsg = (mode: 'wa' | 'sms') => {
    if (!selectedMember) return;
    const status = getMemberStatus(selectedMember.amount, selectedMember.year, undefined, selectedMember.paymentDate, selectedMember.isCanceled);
    const msg = `تحية طيبة من جمعية آل بوعوجة 🌹\n\nالسيد العضو المحترم: ${selectedMember.name}\nنحيطكم علماً بحالة اشتراككم لعام ${status.year}.\nالحالة: ${status.text}\nالمبلغ المسدد لهذه السنة: ${status.amountInYear} دينار.\n\nنشكركم على دعمكم المستمر.`;
    const waPhone = formatPhone(selectedMember.phone);
    const url =
      mode === 'wa'
        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
        : `sms:${selectedMember.phone}?body=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const bulkRecipients = useMemo(() => {
    const curYear = Math.max(2025, new Date().getFullYear()).toString();
    return members.filter((m) => {
      if (!m.phone) return false;
      const st = getMemberStatus(m.amount, m.year, curYear, m.paymentDate, m.isCanceled);
      if (audienceFilter === 'unpaid') return st.text.includes('غير مسدد') && !st.isCanceled;
      if (audienceFilter === 'partial') return st.text.includes('جزئي') && !st.isCanceled;
      if (audienceFilter === 'paid') return st.isFullyPaid && !st.isCanceled;
      if (audienceFilter === 'family') return selectedFamily ? m.familyName === selectedFamily || m.branchName === selectedFamily : true;
      return true;
    });
  }, [members, getMemberStatus, audienceFilter, selectedFamily]);

  const personalize = (template: string, m: Member) => {
    const st = getMemberStatus(m.amount, m.year, undefined, m.paymentDate, m.isCanceled);
    return template
      .replace(/\{الاسم\}/g, m.name)
      .replace(/\{السنة\}/g, st.year)
      .replace(/\{الحالة\}/g, st.text)
      .replace(/\{المبلغ\}/g, String(m.amount || 0));
  };

  const handleBulkSms = () => {
    if (bulkRecipients.length === 0) return;
    const phones = bulkRecipients.map((m) => m.phone).join(',');
    const genericBody = bulkMessage.replace(/\{الاسم\}/g, 'العضو الكريم');
    window.location.href = `sms:${phones}?body=${encodeURIComponent(genericBody)}`;
  };

  const handleCopyPhones = () => {
    const list = bulkRecipients.map((m) => `${m.name}: ${m.phone}`).join('\n');
    navigator.clipboard.writeText(list);
    toast({ title: 'تم النسخ', description: `تم نسخ أرقام ${bulkRecipients.length} عضو إلى الحافظة.` });
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <MessageSquare className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">مركز الرسائل والإرسال الجماعي</h1>
          <p className="text-sm text-muted-foreground">مراسلة الأعضاء فردياً أو جماعياً عبر واتساب وSMS وفق فئات الاشتراك</p>
        </div>
      </div>

      <Tabs defaultValue="bulk">
        <TabsList>
          <TabsTrigger value="bulk">رسائل جماعية للأعضاء (WhatsApp / SMS)</TabsTrigger>
          <TabsTrigger value="single">مراسلة عضو محدد</TabsTrigger>
        </TabsList>

        <TabsContent value="bulk" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> تجهيز حملة الرسائل الجماعية</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>الفئة المستهدفة</Label>
                  <Select value={audienceFilter} onValueChange={(v) => setAudienceFilter(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الأعضاء</SelectItem>
                      <SelectItem value="unpaid">غير المسددين للعام الحالي</SelectItem>
                      <SelectItem value="partial">المسددين جزئياً</SelectItem>
                      <SelectItem value="paid">المسددين بالكامل</SelectItem>
                      <SelectItem value="family">حسب العائلة أو الفرع</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {audienceFilter === 'family' && (
                  <div className="space-y-1.5">
                    <Label>اختر العائلة / الفرع</Label>
                    <Select value={selectedFamily} onValueChange={setSelectedFamily}>
                      <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                      <SelectContent>
                        {familiesBranches.map((fb) => (
                          <SelectItem key={fb.id} value={fb.name}>{fb.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>نص الرسالة (المتغيرات المتاحة: {'{الاسم}'}، {'{السنة}'}، {'{الحالة}'}، {'{المبلغ}'})</Label>
                <Textarea value={bulkMessage} onChange={(e) => setBulkMessage(e.target.value)} rows={4} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-bold text-primary">
                  عدد المستلمين المطابقين: {bulkRecipients.length} عضو
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={handleCopyPhones} disabled={bulkRecipients.length === 0}>
                    <Copy className="ml-2 h-4 w-4" /> نسخ قائمة الأرقام
                  </Button>
                  <Button onClick={handleBulkSms} disabled={bulkRecipients.length === 0} className="bg-slate-800 hover:bg-slate-700">
                    <Send className="ml-2 h-4 w-4" /> إرسال SMS جماعي ({bulkRecipients.length})
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">قائمة الإرسال المباشر عبر واتساب / SMS لكل مستلم</CardTitle></CardHeader>
            <CardContent className="max-h-96 overflow-y-auto space-y-2">
              {bulkRecipients.length > 0 ? (
                bulkRecipients.map((m) => {
                  const text = personalize(bulkMessage, m);
                  const waUrl = `https://wa.me/${formatPhone(m.phone)}?text=${encodeURIComponent(text)}`;
                  const smsUrl = `sms:${m.phone}?body=${encodeURIComponent(text)}`;
                  return (
                    <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border bg-muted/20">
                      <div>
                        <p className="font-bold text-sm">{m.name}</p>
                        <p className="text-xs text-muted-foreground" dir="ltr">{m.phone}</p>
                      </div>
                      <div className="flex gap-2">
                        <a href={waUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" className="bg-[#25D366] hover:bg-[#25D366]/90 h-8">
                            <WhatsappIcon className="ml-1 h-4 w-4" /> واتساب
                          </Button>
                        </a>
                        <a href={smsUrl}>
                          <Button size="sm" variant="outline" className="h-8">SMS</Button>
                        </a>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-muted-foreground py-8">لا يوجد أعضاء بأرقام هواتف ضمن الفئة المحددة.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="single">
          <Card>
            <CardContent className="p-6">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="ابحث باسم العضو لإرسال رسالة..."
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
                      <div key={name} className="cursor-pointer p-3 text-right hover:bg-accent" onClick={() => handleSuggestionClick(name)}>
                        {name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedMember && (
                <div className="mt-6 space-y-4 rounded-lg border border-primary/50 bg-muted/30 p-6">
                  <div>
                    <h4 className="text-lg font-bold">المستلم: {selectedMember.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      حالة العضو: {getMemberStatus(selectedMember.amount, selectedMember.year, undefined, selectedMember.paymentDate, selectedMember.isCanceled).text} لعام{' '}
                      {getMemberStatus(selectedMember.amount, selectedMember.year, undefined, selectedMember.paymentDate, selectedMember.isCanceled).year}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Button onClick={() => handleSendMsg('wa')} size="lg" className="w-full bg-[#25D366] hover:bg-[#25D366]/90">
                      <WhatsappIcon className="ml-2 h-6 w-6" />
                      إرسال عبر WhatsApp
                    </Button>
                    <Button onClick={() => handleSendMsg('sms')} size="lg" className="w-full bg-gray-800 hover:bg-gray-700">
                      <MessageSquare className="ml-2 h-6 w-6" />
                      إرسال عبر SMS
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
