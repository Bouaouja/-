
'use client';
import { useState, useEffect } from 'react';
import { Bell, AlertCircle, Clock, UserX } from 'lucide-react';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function NotificationBell() {
  const { logs = [], warnings = [] } = useFirebase();
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastSeen, setLastSeen] = useState<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem('last_seen_log_time');
    if (saved) setLastSeen(parseInt(saved));
  }, []);

  useEffect(() => {
    let count = 0;
    if (logs && Array.isArray(logs)) {
      count += logs.filter(log => {
        const logTime = log.createdAt?.seconds ? log.createdAt.seconds * 1000 : new Date().getTime();
        return logTime > lastSeen;
      }).length;
    }
    if (warnings && Array.isArray(warnings)) {
      count += warnings.length;
    }
    setUnreadCount(count);
  }, [logs, warnings, lastSeen]);

  const handleOpen = () => {
    const now = Date.now();
    setLastSeen(now);
    setUnreadCount(0);
    localStorage.setItem('last_seen_log_time', now.toString());
  };

  return (
    <Popover onOpenChange={(open) => open && handleOpen()}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative rounded-full h-10 w-10 shadow-md bg-background border-primary/20">
          <Bell className="h-5 w-5 text-primary" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white border-2 border-background animate-pulse">
              {unreadCount > 9 ? '+9' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="start" sideOffset={10}>
        <Tabs defaultValue="logs" className="w-full">
          <div className="p-4 border-b bg-muted/30 flex items-center justify-between">
            <h3 className="font-bold text-lg text-right">مركز التنبيهات</h3>
            <TabsList className="grid grid-cols-2 h-8 w-40">
              <TabsTrigger value="logs" className="text-xs">العمليات</TabsTrigger>
              <TabsTrigger value="warnings" className="text-xs flex items-center gap-1">
                التحذيرات
                {warnings && warnings.length > 0 && (
                  <span className="bg-destructive text-white rounded-full px-1.5 py-0.5 text-[8px]">
                    {warnings.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="logs" className="m-0">
            <ScrollArea className="h-[400px]">
              {logs && logs.length > 0 ? (
                <div className="flex flex-col">
                  {logs.slice(0, 15).map((log) => (
                    <div key={log.id} className="p-4 border-b hover:bg-muted/50 transition-colors text-right">
                      <div className="flex justify-between items-start gap-2">
                         <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1 rounded">{log.time}</span>
                         <p className="text-sm font-bold text-primary">{log.type}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">الموظف: {log.userName}</p>
                      {log.amount && (
                        <div className="mt-2 text-xs font-semibold bg-emerald-500/10 text-emerald-600 inline-block px-2 py-0.5 rounded">
                           القيمة: {log.amount}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>لا توجد عمليات مسجلة</p>
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="warnings" className="m-0">
            <ScrollArea className="h-[400px]">
              {warnings && warnings.length > 0 ? (
                <div className="flex flex-col">
                  {warnings.map((w) => (
                    <div key={w.memberId} className="p-4 border-b hover:bg-destructive/5 transition-colors text-right">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <p className="text-sm font-bold text-destructive">تحذير انقطاع سداد</p>
                      </div>
                      <p className="text-sm font-semibold">العضو: {w.name}</p>
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1 justify-end">
                        <span>منذ {w.monthsSince} أشهر</span>
                        <Clock className="h-3 w-3" />
                      </p>
                      <p className="text-[10px] text-red-600 mt-2 font-bold bg-red-50 p-1 rounded border border-red-100">
                        {w.monthsSince >= 6 
                          ? "تم تجاوز مهلة الـ 6 أشهر بدون سداد — يرجى المراجعة أو الإلغاء يدوياً" 
                          : "تبقى القليل على انتهاء مهلة الـ 6 أشهر"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <UserX className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>لا توجد تحذيرات حالياً</p>
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
        <div className="p-2 border-t text-center bg-muted/10">
            <p className="text-[10px] text-muted-foreground">يتم تحديث التنبيهات تلقائياً بناءً على ميثاق الجمعية</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
