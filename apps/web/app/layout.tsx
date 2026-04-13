import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Zona Sur Tech Ops',
  description: 'Lead operations dashboard for Zona Sur Tech',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(15,118,110,0.15),_transparent_35%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)]">
          {children}
        </div>
      </body>
    </html>
  );
}

