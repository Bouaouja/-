
'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { Heart, Trash2, Search, Landmark, ShieldCheck, ClipboardCheck, Image as ImageIcon, CheckCircle, XCircle, Clock, Check, X, Loader2, Hash } from 'lucide-react';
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

export default function DonationsSection() {
  const { donations, isDonationsLoading, deleteDonation, updateDonationStatus, activeUser } = useFirebase();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');

  const isAdmin = activeUser?.role === 'admin';

  const filteredDonations = (donations || []).filter(d => {
    const term = searchTerm.toLowerCase();
    return (
      (d.name && d.name.toLowerCase().includes(term)) || 
      (d.method && d.method.toLowerCase().includes(term)) ||
      (d.referenceNumber && d.referenceNumber.toLowerCase().includes(term)) ||
      (d.trackingId && d.trackingId.toLowerCase().includes(term))
    );
  });

  const handleDelete = (id: string) => {
    deleteDonation(id);
    toast({
      title: 'تم الحذف',
      description: 'تم حذف سجل التبرع بنجاح.',
    });
  };

  const handleStatusUpdate = (id: string, status: 'approved' | 'rejected') => {
    updateDonationStatus(id, status);
    toast({
      title: status === 'approved' ? 'تم القبول ✅' : 'تم الرفض ❌',
      description: status === 'approved' ? 'تم اعتماد التبرع وإضافته للخزينة.' : 'تم رفض المعاملة وإخراجها من الحسابات.',
    });
  };

  const copyToClipboard = (text: string, title: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast({
      title: 'تم النسخ',
      description: `تم نسخ ${title} للحافظة.`,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 gap-1"><CheckCircle className="h-3 w-3" /> مقبول</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" /> مرفوض</Badge>;
      default:
        return <Badge variant="outline" className="text-yellow-600 border-yellow-500 bg-yellow-50 gap-1"><Clock className="h-3 w-3" /> قيد الانتظار</Badge>;
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Heart className="h-6 w-6 md:h-8 md:w-8 text-emerald-600" />
          <h1 className="text-2xl md:text-3xl font-bold">إدارة وتدقيق التبرعات</h1>
        </div>
        <div className="relative w-full max-sm:max-w-none max-w-sm">
          <Input 
            placeholder="ابحث بالاسم أو الرقم المرجعي أو التتبع..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      <Card className="shadow-lg border-emerald-100">
        <CardHeader className="bg-emerald-50/30 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-emerald-600" />
            سجل طلبات التبرع والمساهمات
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">المتبرع</TableHead>
                  <TableHead className="text-right">رقم التتبع</TableHead>
                  <TableHead className="text-right">المبلغ</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">الوسيلة / المرجع</TableHead>
                  <TableHead className="text-center">الإيصال</TableHead>
                  <TableHead className="text-center">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isDonationsLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center h-32">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">جاري تحميل سجل التبرعات...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredDonations.length > 0 ? (
                  filteredDonations.map((donation) => (
                    <TableRow key={donation.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="text-xs whitespace-nowrap">{donation.date}</TableCell>
                      <TableCell className="font-bold">
                        {donation.name}
                        {donation.isAnonymous && <span className="mr-2 text-[10px] bg-gray-100 px-1 rounded text-gray-500">مجهول</span>}
                      </TableCell>
                      <TableCell>
                        <div 
                          className="flex items-center gap-1 text-[10px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded cursor-pointer hover:bg-blue-100 transition-colors"
                          onClick={() => copyToClipboard(donation.trackingId, 'رقم التتبع')}
                          title="انقر لنسخ رقم التتبع"
                        >
                          <Hash className="h-3 w-3" />
                          {donation.trackingId}
                        </div>
                      </TableCell>
                      <TableCell className="text-emerald-600 font-bold whitespace-nowrap">{donation.amount?.toLocaleString()} د.ل</TableCell>
                      <TableCell>{getStatusBadge(donation.status)}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-xs font-semibold text-primary">
                            <Landmark className="h-3 w-3" />
                            {donation.method}
                          </div>
                          {donation.referenceNumber && (
                            <div 
                              className="flex items-center gap-1 text-[10px] bg-muted px-1.5 py-0.5 rounded cursor-pointer hover:bg-muted-foreground/10 group"
                              onClick={() => copyToClipboard(donation.referenceNumber, 'رقم المرجع')}
                              title="انقر للنسخ"
                            >
                              <ShieldCheck className="h-3 w-3 text-emerald-600" />
                              <span className="font-mono">المرجع: {donation.referenceNumber}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {donation.receiptImage ? (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-8 gap-1">
                                <ImageIcon className="h-3.5 w-3.5" />
                                <span className="text-xs">عرض</span>
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                              <DialogHeader>
                                <DialogTitle>إيصال تبرع: {donation.name}</DialogTitle>
                              </DialogHeader>
                              <div className="mt-4 flex justify-center">
                                <img 
                                  src={donation.receiptImage} 
                                  alt="Receipt" 
                                  className="max-h-[70vh] object-contain rounded-lg border shadow-lg"
                                />
                              </div>
                            </DialogContent>
                          </Dialog>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">لا يوجد</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          {isAdmin && (!donation.status || donation.status === 'pending') && (
                            <>
                              <Button 
                                size="sm" 
                                className="bg-emerald-600 hover:bg-emerald-700 h-8 gap-1" 
                                onClick={() => handleStatusUpdate(donation.id, 'approved')}
                              >
                                <Check className="h-3.5 w-3.5" />
                                قبول
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive" 
                                className="h-8 gap-1"
                                onClick={() => handleStatusUpdate(donation.id, 'rejected')}
                              >
                                <X className="h-3.5 w-3.5" />
                                رفض
                              </Button>
                            </>
                          )}
                          
                          {isAdmin && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-8 w-8">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>تأكيد حذف التبرع</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    هل أنت متأكد من حذف تبرع ({donation.name})؟ سيتم إزالته نهائياً من كافة السجلات.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleDelete(donation.id)} className="bg-destructive hover:bg-destructive/90">
                                    حذف نهائي
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                          
                          {!isAdmin && (
                            <span className="text-[10px] text-muted-foreground italic">عرض فقط</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center h-24 text-muted-foreground">
                      لا توجد تبرعات مسجلة حالياً.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <div className="p-4 bg-muted/20 rounded-lg border border-dashed text-center">
        <p className="text-xs text-muted-foreground">ملاحظة: التبرعات "المقبولة" هي فقط التي تدخل في حساب "صافي الخزينة" في التقارير المالية.</p>
      </div>
    </div>
  );
}
