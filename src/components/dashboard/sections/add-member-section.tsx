
'use client';
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus } from 'lucide-react';
import SubscriptionReceiptCard, { type SubscriptionReceiptData } from '@/components/dashboard/subscription-receipt-card';
import { TREASURER_NAME } from '@/lib/report-utils';

const memberSchema = z.object({
  name: z.string().min(1, { message: 'الاسم مطلوب' }),
  amount: z.coerce.number().min(0, { message: 'المبلغ يجب أن يكون رقماً موجباً' }),
  phone: z.string().min(1, { message: 'رقم الهاتف مطلوب' }),
  year: z.string().min(4, { message: 'سنة الانضمام مطلوبة' }),
});

export default function AddMemberSection() {
  const { addMember, activeUser } = useFirebase();
  const { toast } = useToast();
  const [lastReceipt, setLastReceipt] = useState<SubscriptionReceiptData | null>(null);

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: '',
      amount: 0,
      phone: '',
      year: '2025',
    },
  });

  const onSubmit = (values: z.infer<typeof memberSchema>) => {
    const result = addMember(values);
    if (result.success) {
      if (values.amount > 0) {
        const formattedDate = new Date().toLocaleDateString('ar-EG', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
        setLastReceipt({
          receiptNumber: `SUB-${values.year}-${String(Date.now()).slice(-5)}`,
          memberName: values.name,
          phone: values.phone,
          year: values.year,
          paidAmount: values.amount,
          previousBalance: 0,
          newTotalBalance: values.amount,
          paymentDate: formattedDate,
          paymentMethod: 'نقدي',
          staffName: activeUser?.name || TREASURER_NAME,
          description: `دفع اشتراك عند تسجيل عضوية جديدة لعام ${values.year}`,
        });
      }
      toast({
        title: 'نجاح',
        description: values.amount > 0 ? `${result.message} وتم إصدار إيصال الدفع.` : result.message,
      });
      form.reset();
    } else {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: result.message,
      });
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <UserPlus className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold">إضافة عضو جديد</h1>
      </div>

      {lastReceipt && (
        <div className="max-w-2xl mx-auto">
          <SubscriptionReceiptCard
            receipt={lastReceipt}
            onClose={() => setLastReceipt(null)}
          />
        </div>
      )}

      <Card className="max-w-2xl mx-auto">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>الاسم الرباعي الكامل</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: عبد الله محمد أحمد علي" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>إجمالي المبلغ المدفوع (الرصيد الافتتاحي)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="أدخل المبلغ بالدينار" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="year"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>سنة الانضمام للجمعية</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر السنة" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {years.map(y => (
                            <SelectItem key={y} value={y}>{y}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>رقم الهاتف</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: 091XXXXXXX" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" className="w-full !mt-8">حفظ البيانات</Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
