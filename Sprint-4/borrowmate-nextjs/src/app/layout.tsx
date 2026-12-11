import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BorrowMate",
    template: "%s · BorrowMate",
  },
  description: "Aplikasi web peminjaman barang antar mahasiswa.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="bg-mist">
      <body className="min-h-screen font-sans text-base text-pine antialiased">
        <a href="#main" className="skip-link">
          Lewati ke konten utama
        </a>
        <div className="bg-decor" aria-hidden="true">
          <i className="blob blob-1" />
          <i className="blob blob-2" />
          <i className="blob blob-3" />
        </div>
        {children}
      </body>
    </html>
  );
}
