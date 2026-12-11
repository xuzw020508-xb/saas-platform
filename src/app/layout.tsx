import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Northstar — SaaS workspace", description: "A focused workspace to run your business." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}