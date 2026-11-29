
'use client';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { Footer } from '@/components/footer';
import { FirebaseClientProvider } from '@/firebase';
import { ThemeProvider } from '@/components/theme-provider';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <title>منظومة جمعية آل بوعوجة</title>
        <meta name="description" content="نظام إدارة جمعية آل بوعوجة" />
        <link rel="icon" type="image/jpeg" href="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg" />
        <link rel="shortcut icon" type="image/jpeg" href="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg" />
        <link rel="apple-touch-icon" href="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="جمعية آل بوعوجة" />
        <meta property="og:title" content="منظومة جمعية آل بوعوجة" />
        <meta property="og:description" content="نظام إدارة جمعية آل بوعوجة" />
        <meta property="og:image" content="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg" />
        <meta property="og:image:alt" content="شعار وغلاف قبيلة بوعوجه" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="منظومة جمعية آل بوعوجة" />
        <meta name="twitter:description" content="نظام إدارة جمعية آل بوعوجة" />
        <meta name="twitter:image" content="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <FirebaseClientProvider>
            <div className="min-h-screen">{children}</div>
            <Toaster />
            <Footer />
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
