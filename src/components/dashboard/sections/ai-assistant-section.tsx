'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { Bot, Send, Loader2, Sparkles, Copy } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'حلّل لي الوضع المالي الحالي للجمعية ونسبة التحصيل واقترح توصيات لتحسين الموارد.',
  'صِغ لي رسالة تذكير مهذبة ومختصرة لإرسالها عبر الواتساب للأعضاء المتأخرين عن سداد اشتراك العام الحالي.',
  'اكتب مسودة قرار إداري رسمي بخصوص تنظيم سداد الاشتراكات الشهرية والسنوية وتحديث بيانات العائلات.',
  'أعد لي جدول أعمال مقترح لاجتماع الجمعية العمومية القادم لجمعية آل بوعوجة.',
];

export default function AiAssistantSection() {
  const { members, expenses, warnings, getStats } = useFirebase();
  const { revenues, debts, membershipRequests, complaints, decisions } = useAssociation();
  const { toast } = useToast();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'مرحباً بكم في المساعد الإداري الذكي لجمعية آل بوعوجة. يمكنني مساعدتكم في تحليل البيانات المالية، صياغة القرارات الرسمية، إعداد محاضر الاجتماعات، وكتابة رسائل الأعضاء. كيف أخدمكم اليوم؟',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const curYear = Math.max(2025, new Date().getFullYear()).toString();
  const stats = useMemo(() => getStats(curYear), [getStats, curYear]);

  const contextSummary = useMemo(() => {
    const revTotal = revenues.reduce((s, r) => s + r.amount, 0);
    const manualDebtRem = debts.reduce((s, d) => s + Math.max(0, d.amount - d.paidAmount), 0);
    return [
      `السنة الحالية: ${curYear}`,
      `إجمالي الأعضاء المسجلين: ${members.length}`,
      `المسددون لعام ${curYear}: ${stats.paidMembers} | غير المسددين: ${stats.unpaidMembers}`,
      `إجمالي تحصيل الاشتراكات التراكمي: ${stats.totalBalance} د.ل`,
      `إيرادات وتبرعات إضافية: ${revTotal} د.ل`,
      `إجمالي المصروفات: ${stats.totalExpenses} د.ل`,
      `صافي رصيد الاشتراكات بعد المصروفات: ${stats.netBalance} د.ل`,
      `المتبقي للتحصيل لعام ${curYear}: ${stats.remainingForYear} د.ل`,
      `تحذيرات تأخر السداد (5 أشهر فأكثر): ${warnings.length} عضو`,
      `الديون الخاصة المتبقية: ${manualDebtRem} د.ل`,
      `طلبات العضوية قيد الانتظار: ${membershipRequests.filter((r) => r.status === 'pending').length}`,
      `الشكاوى والاقتراحات المفتوحة: ${complaints.filter((c) => c.status !== 'resolved').length}`,
      `عدد القرارات الإدارية المسجلة: ${decisions.length}`,
    ].join('\n');
  }, [curYear, members.length, stats, revenues, debts, warnings.length, membershipRequests, complaints, decisions.length]);

  const sendPrompt = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          history: nextHistory.slice(-8),
          contextSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر الحصول على رد من المساعد الذكي.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'تنبيه المساعد الذكي',
        description: err?.message || 'حدث خطأ أثناء الاتصال بالخادم.',
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `تعذر إتمام الطلب حالياً: ${err?.message || 'خطأ غير متوقع'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Bot className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">المساعد الإداري بالذكاء الاصطناعي</h1>
          <p className="text-sm text-muted-foreground">استشارات إدارية ومالية ذكية وصياغة رسمية للقرارات والرسائل استناداً لبيانات الجمعية</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q, idx) => (
          <Button key={idx} variant="outline" size="sm" className="text-xs h-auto py-2" onClick={() => sendPrompt(q)} disabled={loading}>
            <Sparkles className="ml-1.5 h-3.5 w-3.5 text-primary shrink-0" />
            {q}
          </Button>
        ))}
      </div>

      <Card className="shadow-md">
        <CardHeader className="border-b py-3">
          <CardTitle className="text-base">المحادثة الإدارية المباشرة</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div className="space-y-3 max-h-[440px] overflow-y-auto p-2">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line relative ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted border text-foreground'
                  }`}
                >
                  {msg.content}
                  {msg.role === 'assistant' && i > 0 && (
                    <div className="mt-2 flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[11px] px-2"
                        onClick={() => {
                          navigator.clipboard.writeText(msg.content);
                          toast({ title: 'تم النسخ', description: 'تم نسخ النص إلى الحافظة.' });
                        }}
                      >
                        <Copy className="ml-1 h-3 w-3" /> نسخ النص
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                جاري التفكير وإعداد الرد الإداري...
              </div>
            )}
          </div>

          <div className="flex gap-2 items-end pt-2 border-t">
            <Textarea
              placeholder="اكتب طلبك للمساعد الإداري هنا (مثال: اكتب إعلاناً بموعد سداد اشتراك الشهر القادم)..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt();
                }
              }}
            />
            <Button size="lg" onClick={() => sendPrompt()} disabled={loading || !input.trim()}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
