import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MetaCraft Studio — Section-Aware Meta Title & Description Engine',
  description:
    'Zero-egress local SEO metadata studio with live crawling, section-aware strategy editing, guardrail enforcement, and 9-column ExcelJS export.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f4f6fa] text-[#0e1422] antialiased">
        {children}
      </body>
    </html>
  );
}
