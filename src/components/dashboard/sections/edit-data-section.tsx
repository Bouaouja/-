
'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import type { Member } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Settings, Trash2, Search, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { intelligentMemberSearch } from '@/lib/actions';

const memberSchema = z.object({
  id: z.string(),
  name: z.string().min(1, { message: 'الاسم مطلوب' }),
  amount: z.coerce.number().min(0, { message: 'المبلغ يجب أن يكون رقماً موجباً' }),
  phone: z.string().min(1, { message: 'رقم الهاتف مطلوب' }),
  year: z.string().min(4, { message: 'سنة البداية مطلوبة' }),
  paymentDate: z.string().optional(),
  isCanceled: z.boolean().optional(),
});

export default function EditDataSection() {
  const { members, updateMember, deleteMember } = useFirebase();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(false);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
  });
  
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
    form.reset();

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
      form.reset({
        id: member.id,
        name: member.name,
        amount: member.amount,
        phone: member.phone,
        year: member.year || '2025',
        paymentDate: member.paymentDate || '',
        isCanceled: Boolean(member.isCanceled),
      });
    }
  };
  
  const onSubmit = (values: z.infer<typeof memberSchema>) => {
    const result = updateMember(values as any);
    if (result.success) {
      toast({ title: 'نجاح', description: result.message });
      setSelectedMember(null);
      setSearchTerm('');
      form.reset();
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: result.message });
    }
  };

  const handleDelete = () => {
    if (!selectedMember) return;
    deleteMember(selectedMember.id);
    toast({ title: 'نجاح', description: 'تم حذف العضو بنجاح' });
    setSelectedMember(null);
    setSearchTerm('');
    form.reset();
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <Settings className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold">إدارة وتعديل البيانات</h1>
      </div>
      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Input
              type="text"
              placeholder="ابحث باسم العضو للتعديل..."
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

          {selectedMember && (
            <div className="mt-6 rounded-lg bg-muted/30 p-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField control={form.control} name="name" render={({ field }) => ( <FormItem><FormLabel>الاسم الكامل</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField control={form.control} name="amount" render={({ field }) => ( <FormItem><FormLabel>إجمالي المبلغ المدفوع</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="year" render={({ field }) => ( 
                      <FormItem>
                        <FormLabel>سنة بداية الاشتراك</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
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
                    )} />
                  </div>

                  <FormField control={form.control} name="phone" render={({ field }) => ( <FormItem><FormLabel>رقم الهاتف</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
                  <FormField control={form.control} name="paymentDate" render={({ field }) => ( <FormItem><FormLabel>تاريخ آخر دفعة</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />

                  <FormField
                    control={form.control}
                    name="isCanceled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-background">
                        <div className="space-y-0.5 text-right">
                          <FormLabel className="text-base font-bold text-destructive">إلغاء الاشتراك (ملغى يدوياً)</FormLabel>
                          <p className="text-xs text-muted-foreground">فعّل هذا الخيار لإدراج العضو ضمن قائمة الاشتراكات الملغية يدوياً.</p>
                        </div>
                        <FormControl>
                          <Switch
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2">
                    <Button type="submit" size="lg">حفظ التعديلات</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" type="button" size="lg"><Trash2 className="ml-2 h-5 w-5"/>حذف العضو</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
                          <AlertDialogDescription>هل أنت متأكد من حذف ({selectedMember.name})؟ سيؤدي هذا لإزالة جميع بياناته ومبالغه المدفوعة.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>إلغاء</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">تأكيد الحذف</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </form>
              </Form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
