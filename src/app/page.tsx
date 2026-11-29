
'use client';
import { useFirebase } from '@/firebase';
import PortalScreen from '@/components/portal-screen';
import DashboardLayout from '@/components/dashboard-layout';
import { Loader2, AlertTriangle, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { user, loading, maintenanceMode, activeUser, showLoginPortal } = useFirebase();
  const { theme, setTheme } = useTheme();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
          <p className="text-muted-foreground">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  // Common maintenance screen component
  const MaintenanceScreen = ({ message }: { message: string }) => (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4 text-center relative">
      <div className="absolute top-4 right-4">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-full h-12 w-12"
        >
          {theme === 'dark' ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
        </Button>
      </div>
      <div className="rounded-full bg-yellow-100 p-6 mb-6">
        <AlertTriangle className="h-16 w-16 text-yellow-600" />
      </div>
      <h1 className="text-3xl md:text-5xl font-bold text-primary mb-4">نعتذر منكم</h1>
      <p className="text-xl md:text-2xl text-muted-foreground font-semibold">{message}</p>
      <button onClick={() => window.location.reload()} className="mt-8 text-sm text-primary underline opacity-70">تحديث الصفحة</button>
    </div>
  );

  // If maintenance is on AND the user is not an admin AND NOT trying to login, show maintenance screen
  if (maintenanceMode && activeUser?.role !== 'admin' && !showLoginPortal && !user) {
    return <MaintenanceScreen message="عذراً نقوم ببعض الاصلاحات" />;
  }

  // If maintenance is on and a normal staff is logged in, block them
  if (maintenanceMode && user && activeUser?.role !== 'admin') {
     return <MaintenanceScreen message="النظام قيد الصيانة.. جاري العمل على تحديثات ضرورية" />;
  }

  return user ? <DashboardLayout /> : <PortalScreen />;
}
