
'use client';
import { useFirebase } from '@/firebase';

export function Footer() {
  const { setShowLoginPortal, user } = useFirebase();

  return (
    <footer className="fixed bottom-0 left-0 z-50 w-full border-t bg-background/95 py-3 text-center text-sm text-muted-foreground backdrop-blur-sm print:hidden">
      تطوير وبرمجة بواسطة{" "}
      <button 
        onClick={() => {
          if (!user) {
            setShowLoginPortal(true);
          }
        }} 
        className={`font-bold transition-colors ${!user ? 'hover:text-primary cursor-pointer' : 'cursor-default'}`}
        type="button"
      >
        عبدالمالك عطية
      </button>{" "}
      | جميع حقوق النشر محفوظة لعام 2025-2026 ©
    </footer>
  );
}
