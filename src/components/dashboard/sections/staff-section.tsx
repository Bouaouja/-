'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase } from '@/firebase';
import type { SectionId, Staff } from '@/lib/types';
import { ALL_SECTIONS, DEFAULT_USER_PERMISSIONS, SECTION_GROUPS } from '@/lib/permissions';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, Edit, Trash2, PlusCircle, ShieldAlert, Loader2, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const staffSchema = z.object({
  name: z.string().min(1, { message: 'الاسم مطلوب' }),
  user: z.string().min(3, { message: 'اسم المستخدم مطلوب' }),
  pass: z.string().min(6, { message: 'كلمة السر يجب أن تكون 6 أحرف على الأقل' }),
});

function StaffForm({ staffMember, onFinished }: { staffMember?: Staff; onFinished: () => void }) {
  const { addStaff, updateStaff } = useFirebase();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState<'admin' | 'user'>(staffMember?.role || 'user');
  const [permissions, setPermissions] = useState<SectionId[]>(
    staffMember?.permissions && staffMember.permissions.length > 0
      ? staffMember.permissions
      : DEFAULT_USER_PERMISSIONS
  );

  const formSchema = staffMember
    ? staffSchema.omit({ pass: true }).extend({ pass: z.string().optional() })
    : staffSchema;

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: staffMember
      ? { name: staffMember.name, user: staffMember.user, pass: '' }
      : { name: '', user: '', pass: '' },
  });

  const togglePermission = (id: SectionId) => {
    setPermissions((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const onSubmit = async (values: any) => {
    setIsLoading(true);
    if (staffMember) {
      updateStaff({
        ...staffMember,
        name: values.name,
        user: values.user,
        role,
        permissions: role === 'admin' ? undefined : permissions,
      });
      toast({ title: 'نجاح', description: 'تم تحديث بيانات وصلاحيات المستخدم.' });
      onFinished();
    } else {
      const result = await addStaff({
        ...values,
        role,
        permissions: role === 'admin' ? undefined : permissions,
      });
      if (result.success) {
        toast({ title: 'نجاح', description: result.message });
        onFinished();
      } else {
        toast({ variant: 'destructive', title: 'خطأ', description: result.message });
      }
    }
    setIsLoading(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>اسم الموظف الكامل</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="user"
            render={({ field }) => (
              <FormItem>
                <FormLabel>اسم المستخدم (للدخول)</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="pass"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{staffMember ? 'كلمة سر جديدة (اختياري)' : 'كلمة السر'}</FormLabel>
                <FormControl><Input type="password" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="space-y-2">
            <label className="text-sm font-medium block">مستوى الصلاحية (الدور)</label>
            <Select value={role} onValueChange={(v) => setRole(v as 'admin' | 'user')}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">مدير عام (كامل الصلاحيات)</SelectItem>
                <SelectItem value="user">موظف بصلاحيات مخصصة</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {role === 'user' && (
          <div className="border rounded-lg p-3 space-y-3 max-h-60 overflow-y-auto bg-muted/20">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                تحديد الأقسام المسموحة للموظف
              </span>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setPermissions(DEFAULT_USER_PERMISSIONS)}>
                  تحديد الكل
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => setPermissions([])}>
                  إلغاء الكل
                </Button>
              </div>
            </div>
            {SECTION_GROUPS.map((grp) => {
              const items = ALL_SECTIONS.filter((s) => s.group === grp.id && !s.adminOnly);
              if (items.length === 0) return null;
              return (
                <div key={grp.id} className="space-y-1.5">
                  <p className="text-xs font-bold text-primary">{grp.title}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {items.map((sec) => (
                      <label key={sec.id} className="flex items-center gap-2 text-xs cursor-pointer p-1 rounded hover:bg-muted">
                        <Checkbox
                          checked={permissions.includes(sec.id)}
                          onCheckedChange={() => togglePermission(sec.id)}
                        />
                        <span>{sec.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isLoading}>إلغاء</Button>
          </DialogClose>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
            حفظ البيانات والصلاحيات
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export default function StaffSection() {
  const { staff, deleteStaff, activeUser } = useFirebase();
  const { toast } = useToast();
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | undefined>(undefined);

  const isAdmin = activeUser?.role === 'admin';

  const handleDelete = (staffId: string) => {
    if (activeUser?.id === staffId) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'لا يمكنك حذف حسابك الخاص.' });
      return;
    }
    deleteStaff(staffId);
    toast({ title: 'نجاح', description: 'تم حذف الموظف.' });
  };

  const openEditForm = (staffMember: Staff) => {
    setEditingStaff(staffMember);
    setFormOpen(true);
  };

  const openAddForm = () => {
    setEditingStaff(undefined);
    setFormOpen(true);
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center text-center h-96">
        <ShieldAlert className="w-16 h-16 text-destructive mb-4" />
        <h2 className="text-2xl font-bold">وصول غير مسموح</h2>
        <p className="text-muted-foreground mt-2">عذراً، إدارة الصلاحيات والمستخدمين متاحة للمدير العام فقط.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Users className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إدارة صلاحيات المستخدمين والموظفين</h1>
            <p className="text-sm text-muted-foreground">إضافة حسابات الموظفين وتحديد الأدوار والأقسام المسموحة لكل مستخدم</p>
          </div>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddForm}>
              <PlusCircle className="ml-2 h-5 w-5" />
              إضافة مستخدم
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingStaff ? 'تعديل بيانات وصلاحيات المستخدم' : 'إضافة مستخدم جديد'}</DialogTitle>
            </DialogHeader>
            <StaffForm staffMember={editingStaff} onFinished={() => setFormOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">اسم المستخدم</TableHead>
                  <TableHead className="text-right">الدور</TableHead>
                  <TableHead className="text-right">الصلاحيات المفعلة</TableHead>
                  <TableHead className="text-right">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(staff || []).map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-semibold">{s.name}</TableCell>
                    <TableCell>{s.user}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${s.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-muted text-foreground'}`}>
                        {s.role === 'admin' ? 'مدير عام' : 'موظف'}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {s.role === 'admin'
                        ? 'كامل الأقسام (صلاحية مطلقة)'
                        : s.permissions
                        ? `${s.permissions.length} قسم مخصص`
                        : `${DEFAULT_USER_PERMISSIONS.length} قسم قياسي`}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="icon" onClick={() => openEditForm(s)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        {s.role !== 'admin' && s.id !== activeUser?.id && (
                          <Button variant="destructive" size="icon" onClick={() => handleDelete(s.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
