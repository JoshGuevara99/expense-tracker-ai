import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import Navigation from '@/components/Navigation';

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'SpendWise – Expense Tracker',
  description: 'Track your personal expenses with ease',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} font-sans antialiased bg-slate-50`}>
        <Navigation />
        {/* Main content offset for sidebar on desktop */}
        <main className="md:ml-60 min-h-screen pb-20 md:pb-0">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-8">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
