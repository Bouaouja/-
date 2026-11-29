
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, Code, Info } from 'lucide-react';

export default function HelpSection() {
  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <BookOpen className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold">تعليمات وإرشادات النظام</h1>
      </div>

      <div className="grid gap-6">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Info className="h-5 w-5 text-primary" />
              مقدمة حول إدارة النظام
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm md:text-base leading-relaxed text-muted-foreground">
              تتضمن هذه الصفحة التعليمات التقنية الخاصة بكيفية التعامل مع هيكلية البيانات والعمليات البرمجية داخل المنظومة. يرجى اتباع هذه الإرشادات لضمان استقرار النظام وجودة التحديثات.
            </p>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Code className="h-5 w-5 text-muted-foreground" />
              ملاحظات إضافية
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-muted/50 rounded-lg text-sm space-y-3">
              <p className="font-bold text-primary">نسعد بخدمتكم والرد على جميع استفساراتكم في أقرب وقت.</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>يجب التأكد دائماً من أن المسارات (Paths) كاملة ومطلقة.</li>
                <li>يمنع استخدام Diffs أو أجزاء من الكود؛ يجب إرسال الملف كاملًا.</li>
                <li>يتم التعامل مع كافة التغييرات برمجياً لضمان سلامة المنظومة.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
