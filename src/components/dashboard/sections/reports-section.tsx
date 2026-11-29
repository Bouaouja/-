
'use client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { BarChart3, Users, UserCheck, UserX, Landmark, ScrollText, Settings, Receipt, Wallet, Calendar, AlertCircle } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

const StatCard = ({ title, value, icon, iconBgColor }: { title: string; value: string | number; icon: React.ReactNode, iconBgColor: string }) => (
    <Card className="overflow-hidden shadow-lg transition-transform hover:scale-105">
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <p className="mt-1 text-xl md:text-2xl font-bold">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-full ${iconBgColor}`}>
          {icon}
        </div>
      </CardContent>
    </Card>
);

export default function ReportsSection() {
  const { logs, getStats, getSubscriptionFee, setSubscriptionFeeForYear } = useFirebase();
  const { toast } = useToast();
  const [selectedYear, setSelectedYear] = useState<string>(Math.max(2025, new Date().getFullYear()).toString());
  const [newFee, setNewFee] = useState('');

  const currentYearFee = useMemo(() => getSubscriptionFee(selectedYear), [getSubscriptionFee, selectedYear]);

  useEffect(() => {
    setNewFee(currentYearFee.toString());
  }, [currentYearFee]);

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  const stats = useMemo(() => {
    return getStats(selectedYear);
  }, [getStats, selectedYear]);

  const handleFeeChange = () => {
    const fee = parseInt(newFee, 10);
    if (!isNaN(fee) && fee > 0) {
      setSubscriptionFeeForYear(selectedYear, fee);
      toast({ title: 'نجاح', description: `تم تحديث قيمة الاشتراك لعام ${selectedYear} بنجاح.` });
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الرجاء إدخال قيمة صحيحة.' });
    }
  };

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString()} د.ل`;
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BarChart3 className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold">التقارير المالية</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-background border rounded-lg px-3 py-1 shadow-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">سنة التقرير:</span>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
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
            
            <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline"><Settings className="ml-2 h-4 w-4"/>تعديل اشتراك {selectedYear}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                <DialogTitle>تعديل قيمة الاشتراك السنوي لعام {selectedYear}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="fee-input" className="text-right col-span-1">القيمة الحالية:</Label>
                        <p className="col-span-3 font-bold">{formatCurrency(currentYearFee)}</p>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="fee-input" className="text-right col-span-1">القيمة الجديدة:</Label>
                        <Input id="fee-input" value={newFee} onChange={(e) => setNewFee(e.target.value)} type="number" className="col-span-3" />
                    </div>
                </div>
                <DialogFooter>
                <DialogClose asChild><Button type="button" variant="secondary">إلغاء</Button></DialogClose>
                <DialogClose asChild><Button onClick={handleFeeChange}>حفظ التغييرات لعام {selectedYear}</Button></DialogClose>
                </DialogFooter>
            </DialogContent>
            </Dialog>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard title={`إجمالي أعضاء حتى ${selectedYear}`} value={stats.totalMembers} icon={<Users className="h-5 w-5 text-white" />} iconBgColor="bg-blue-500" />
        <StatCard title={`المسددين لعام ${selectedYear}`} value={stats.paidMembers} icon={<UserCheck className="h-5 w-5 text-white" />} iconBgColor="bg-green-500" />
        <StatCard title={`غير المسددين لعام ${selectedYear}`} value={stats.unpaidMembers} icon={<UserX className="h-5 w-5 text-white" />} iconBgColor="bg-red-500" />
        <StatCard title={`المتبقي للتحصيل لعام ${selectedYear}`} value={formatCurrency(stats.remainingForYear)} icon={<AlertCircle className="h-5 w-5 text-white" />} iconBgColor="bg-orange-400" />
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
        <StatCard title="إجمالي الإيرادات التراكمية" value={formatCurrency(stats.totalBalance)} icon={<Landmark className="h-5 w-5 text-white" />} iconBgColor="bg-blue-600" />
        <StatCard title="إجمالي المصروفات التراكمية" value={formatCurrency(stats.totalExpenses)} icon={<Receipt className="h-5 w-5 text-white" />} iconBgColor="bg-orange-500" />
        <StatCard title="صافي الخزينة الحالي" value={formatCurrency(stats.netBalance)} icon={<Wallet className="h-5 w-5 text-white" />} iconBgColor="bg-emerald-600" />
      </div>

      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center gap-4">
          <ScrollText className="h-6 w-6 text-primary"/>
          <CardTitle className="text-xl">📜 سجل آخر العمليات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">العملية</TableHead>
                  <TableHead className="text-right">الموظف</TableHead>
                  <TableHead className="text-right">المبلغ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs && logs.length > 0 ? logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{log.time}</TableCell>
                    <TableCell>{log.type}</TableCell>
                    <TableCell>{log.userName}</TableCell>
                    <TableCell className="font-semibold">{log.amount}</TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center h-24">لا توجد عمليات مسجلة.</TableCell>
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
