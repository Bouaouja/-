
'use client';
import { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { ShieldCheck, Check, X, Trash2, Search, Landmark, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export default function SubscriptionManagementSection() {
  const { subscriptionPayments, isSubPaymentsLoading, approveSubscriptionPayment, rejectSubscriptionPayment, deleteSubscriptionPayment, activeUser } = useFirebase();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPayments = useMemo(() => {
    return (subscriptionPayments || []).filter(p => {
      const term = searchTerm.toLowerCase();
      return (
        (p.memberName && p.memberName.toLowerCase().includes(term)) || 
        (p.referenceNumber && p.referenceNumber.toLowerCase().includes(term))
      );
    }).sort((a, b) => {
      // Manual sorting if firestore orderBy is disabled
      const dateA = a.createdAt?.seconds || 0;
      const dateB = b.createdAt?.seconds || 0;
      return dateB - dateA;
    });
  }, [subscriptionPayments, searchTerm]);

  const handleApprove = async (id: string) => {
    try {
      await approveSubscriptionPayment(id);
      toast({ title: 'تم الاعتماد ✅', description: 'تم تحديث رصيد العضو بنجاح.' });
    } catch (e) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'حدث خطأ أثناء الاعتماد.' });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 gap-1">مقبول</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="gap-1">مرفوض</Badge>;
      default:
        return <Badge variant="outline" className="text-yellow-600 border-yellow-500 bg-yellow-50 gap-1">قيد الانتظار</Badge>;
    }
  };

  if (activeUser?.role !== 'admin') {
    return <div className="p-8 text-center text-destructive font-bold">عذراً، لا تملك صلاحية الوصول لهذه الصفحة.</div>;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ShieldCheck className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold">تدقيق واعتماد الاشتراكات</h1>
        </div>
        <div className="relative w-full max-w-sm">
          <Input 
            placeholder="ابحث باسم العضو أو الرقم المرجعي..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      <Card className="shadow-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">العضو</TableHead>
                  <TableHead className="text-right">المبلغ / السنة</TableHead>
                  <TableHead className="text-right">الوسيلة / المرجع</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-center">الإيصال</TableHead>
                  <TableHead className="text-center">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isSubPaymentsLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-32">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">جاري تحميل البيانات...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredPayments.length > 0 ? (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id} className="hover:bg-muted/30">
                      <TableCell className="text-xs whitespace-nowrap">{payment.date}</TableCell>
                      <TableCell className="font-bold">{payment.memberName}</TableCell>
                      <TableCell>
                        <div className="font-bold text-primary">{payment.amount} د.ل</div>
                        <div className="text-[10px] text-muted-foreground">لسنة: {payment.year}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs flex items-center gap-1"><Landmark className="h-3 w-3"/> {payment.method}</div>
                        <div className="text-[10px] font-mono bg-muted px-1 rounded mt-1">المرجع: {payment.referenceNumber}</div>
                      </TableCell>
                      <TableCell>{getStatusBadge(payment.status)}</TableCell>
                      <TableCell className="text-center">
                        {payment.receiptImage ? (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-8">عرض</Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                              <img src={payment.receiptImage} alt="Receipt" className="w-full h-auto rounded-lg shadow-xl" />
                            </DialogContent>
                          </Dialog>
                        ) : '---'}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          {payment.status === 'pending' && (
                            <>
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-8" onClick={() => handleApprove(payment.id)}>
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="destructive" className="h-8" onClick={() => rejectSubscriptionPayment(payment.id)}>
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-destructive h-8 w-8">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>حذف السجل</AlertDialogTitle>
                                <AlertDialogDescription>هل أنت متأكد من حذف هذا السجل نهائياً؟</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteSubscriptionPayment(payment.id)} className="bg-destructive">حذف</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">لا توجد طلبات اشتراك مسجلة.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
