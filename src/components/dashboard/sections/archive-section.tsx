'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { FolderArchive, PlusCircle, Download, Trash2, Search, FileText } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  decisions: 'قرارات ولوائح',
  contracts: 'عقود واتفاقيات',
  financial: 'مستندات مالية',
  correspondence: 'مراسلات وخطابات',
  charter: 'ميثاق الجمعية',
  other: 'وثائق أخرى',
};

export default function ArchiveSection() {
  const { archiveDocs, addArchiveDoc, deleteArchiveDoc } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [docNumber, setDocNumber] = useState(`DOC-${new Date().getFullYear()}-001`);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'decisions' | 'contracts' | 'financial' | 'correspondence' | 'charter' | 'other'>('decisions');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [notes, setNotes] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState('');

  const filtered = useMemo(() => {
    return archiveDocs.filter((d) => {
      if (catFilter !== 'all' && d.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return d.title.toLowerCase().includes(q) || d.docNumber.toLowerCase().includes(q);
      }
      return true;
    });
  }, [archiveDocs, catFilter, search]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'تنبيه', description: 'يفضل ألا يتجاوز حجم الملف المرفق 1.5 ميجابايت.' });
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setFileDataUrl((reader.result as string) || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!title.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخال عنوان المستند.' });
      return;
    }
    addArchiveDoc({
      docNumber: docNumber.trim(),
      title: title.trim(),
      category,
      date,
      notes: notes.trim(),
      externalUrl: externalUrl.trim(),
      fileName,
      fileDataUrl,
    });
    toast({ title: 'تم الحفظ', description: 'تمت أرشفة المستند في الأرشيف الإلكتروني.' });
    setTitle('');
    setNotes('');
    setExternalUrl('');
    setFileName('');
    setFileDataUrl('');
    setOpenAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FolderArchive className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الأرشيف الإلكتروني والمستندات</h1>
            <p className="text-sm text-muted-foreground">حفظ وفهرسة الوثائق الرسمية والعقود والمستندات المرفقة</p>
          </div>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button><PlusCircle className="ml-2 h-4 w-4" /> أرشفة مستند جديد</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>إضافة وثيقة للأرشيف الإلكتروني</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>الرقم الأرشيفي</Label><Input value={docNumber} onChange={(e) => setDocNumber(e.target.value)} /></div>
                <div className="space-y-1"><Label>تاريخ المستند</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>عنوان الوثيقة</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div className="space-y-1">
                <Label>التصنيف</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>رفع ملف مرفق (صورة أو PDF)</Label>
                <Input type="file" accept="image/*,.pdf" onChange={handleFileChange} />
                {fileName && <p className="text-xs text-emerald-600">تم إرفاق: {fileName}</p>}
              </div>
              <div className="space-y-1">
                <Label>أو رابط خارجي للمستند (اختياري)</Label>
                <Input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://..." />
              </div>
              <div className="space-y-1"><Label>ملاحظات ووصف</Label><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleSave}>حفظ في الأرشيف</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative w-full md:w-80">
              <Input placeholder="بحث بعنوان المستند أو رقمه..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Select value={catFilter} onValueChange={setCatFilter}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="كل التصنيفات" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل التصنيفات</SelectItem>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">عنوان المستند</TableHead>
                <TableHead className="text-right">التصنيف</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">المُؤرشِف</TableHead>
                <TableHead className="text-center">المرفق / حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length > 0 ? (
                filtered.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-mono text-xs">{doc.docNumber}</TableCell>
                    <TableCell>
                      <div className="font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-primary" /> {doc.title}</div>
                      {doc.notes && <p className="text-xs text-muted-foreground">{doc.notes}</p>}
                    </TableCell>
                    <TableCell>{CATEGORY_LABELS[doc.category] || doc.category}</TableCell>
                    <TableCell>{doc.date}</TableCell>
                    <TableCell>{doc.uploadedBy}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        {doc.fileDataUrl && (
                          <a href={doc.fileDataUrl} download={doc.fileName || `${doc.docNumber}.pdf`}>
                            <Button size="sm" variant="outline"><Download className="ml-1 h-4 w-4" /> تحميل</Button>
                          </a>
                        )}
                        {doc.externalUrl && (
                          <a href={doc.externalUrl} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline">فتح الرابط</Button>
                          </a>
                        )}
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteArchiveDoc(doc.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-28 text-muted-foreground">لا توجد مستندات مؤرشفة حالياً.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
