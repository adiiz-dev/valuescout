import type { Metadata } from "next"
import "./globals.css"
import "./kite.css"
export const metadata: Metadata = {
  title: "ValueScout | Indian stock screener",
  description: "Research NSE-listed companies through peer valuations, financial strength, price trends and risk scenarios.",
  icons: {icon: "/favicon.svg"},
}
export default function RootLayout({children}:{children: React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>
}
