/* eslint-disable @next/next/no-page-custom-font */
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Common/Navbar";
import Footer from "../components/Common/Footer";
import ChromeVisibility from "../components/Common/ChromeVisibility";
import { HeroUIProvider } from "@heroui/react";
import { AlertContainer } from "@/components/CustomAlert";
import ModernToaster from "@/components/LiveTest/ModernToaster";
import Script from "next/script";
import { AuthProvider } from "@/context/AuthContext";
import { ReactQueryProvider } from "@/lib/ReactQueryProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Facultypedia - Educational Platform",
  description:
    "Join largest community of educators - FacultyPedia",
  icons: {
    icon: [{ url: "/logo/favicon.ico?v=2", type: "image/x-icon" }],
    shortcut: "/logo/favicon.ico?v=2",
    apple: "/logo/newlogo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen dark:bg-gray-950 dark:text-gray-100`}
        suppressHydrationWarning={true}
      >
        <HeroUIProvider>
          <ReactQueryProvider>
            <AuthProvider>
              <ChromeVisibility>
                <Navbar />
              </ChromeVisibility>
              <main className="grow">{children}</main>
              <ChromeVisibility>
                <Footer />
              </ChromeVisibility>
              <AlertContainer />
              <ModernToaster />
            </AuthProvider>
          </ReactQueryProvider>
          <Script
            src="https://checkout.razorpay.com/v1/checkout.js"
            strategy="beforeInteractive"
          />
        </HeroUIProvider>
      </body>
    </html>
  );
}
