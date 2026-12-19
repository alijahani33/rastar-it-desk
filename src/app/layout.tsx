import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/app-provider";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "رَستار | سامانه مدیریت تیکت و پشتیبانی فناوری اطلاعات",
  description:
    "پلتفرم مدرن، راست‌چین و هوشمند مدیریت تیکت‌های واحد فناوری اطلاعات و ارتباطات با کانبان برد، پایش SLA، گزارش‌های دوره‌ای کارشناسان و دسته‌بندی هوشمند.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
