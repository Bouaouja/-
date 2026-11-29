
'use client';
import { useState, useEffect } from 'react';
import { useFirebase } from '@/firebase';
import type { Member } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Search, AlertTriangle, UserSquare2, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAssociation } from '@/lib/association-store';
import { clientSideMemberSearch } from '@/lib/utils';

export default function SearchSection() {
  const { members, getMemberStatus } = useFirebase();
  const { openMemberProfile, openMemberStatement } = useAssociation();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  // بحث لحظي في جانب العميل للاستجابة السريعة
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSuggestions([]);
      return;
    }
    const memberNames = members.map(m => m.name);
    const results = clientSideMemberSearch(searchTerm, memberNames);
    setSuggestions(results);
  }, [searchTerm, members]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setSearchTerm(term);
    setSelectedMember(null);
  };
  
  const handleSuggestionClick = (name: string) => {
    setSearchTerm(name);
    setSuggestions([]);
    const member = members.find(m => m.name === name);
    if (member) {
      setSelectedMember(member);
    }
  };
  
  const status = selectedMember ? getMemberStatus(selectedMember.amount, selectedMember.year, undefined, selectedMember.paymentDate, selectedMember.isCanceled) : null;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex items-center gap-4">
        <Search className="h-6 w-6 md:h-8 md:w-8 text-primary" />
        <h1 className="text-2xl md:text-3xl font-bold">استعلام إداري ذكي</h1>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Input
              type="text"
              placeholder="اكتب حرفاً للبحث عن عضو..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="p-6 text-base"
            />
             <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <Search className="h-5 w-5 text-muted-foreground" />
            </div>
            {suggestions.length > 0 && (
              <div className="absolute z-10 mt-1 w-full rounded-lg border bg-card shadow-lg max-h-60 overflow-y-auto">
                {suggestions.map((name, index) => (
                  <div
                    key={index}
                    className="cursor-pointer p-3 text-right hover:bg-accent"
                    onClick={() => handleSuggestionClick(name)}
                  >
                    {name}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedMember && status && (
            <div className={`mt-6 rounded-lg border-r-4 p-5 ${status.isCanceled ? 'border-destructive bg-destructive/5' : status.color === 'text-secondary' ? 'border-secondary bg-secondary/5' : 'border-yellow-500 bg-yellow-500/5'}`}>
              <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                <div className="space-y-2 flex-1">
                  <h3 className="text-xl md:text-2xl font-bold">{selectedMember.name}</h3>
                  <p className="mt-2">الحالة الحالية: <b className={`${status.color} font-semibold`}>{status.text}</b></p>
                  <p>إجمالي المبلغ المدفوع: {selectedMember.amount} د.ل</p>
                  <p>الهاتف: {selectedMember.phone}</p>
                  <p>تاريخ آخر دفعة: {selectedMember.paymentDate ? new Date(selectedMember.paymentDate).toLocaleDateString('ar-EG') : 'غير مسجل'}</p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={() => openMemberProfile(selectedMember.id)}>
                      <UserSquare2 className="ml-1.5 h-4 w-4" /> الملف الشخصي
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openMemberStatement(selectedMember.id)}>
                      <ReceiptText className="ml-1.5 h-4 w-4" /> كشف حساب العضو
                    </Button>
                  </div>
                </div>
                {status.isCanceled && (
                  <div className="bg-destructive/10 text-destructive p-4 rounded-lg flex items-start gap-3 border border-destructive/20 max-w-sm">
                    <AlertTriangle className="h-6 w-6 shrink-0" />
                    <div>
                      <p className="font-bold text-sm">تنبيه الميثاق:</p>
                      <p className="text-xs leading-relaxed mt-1">
                        تم إلغاء اشتراك هذا العضو يدوياً من قِبل إدارة الجمعية.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
