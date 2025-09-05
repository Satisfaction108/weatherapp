import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: "WeatherScope - Your Futuristic Weather Companion",
  description:
    "A modern weather app with dynamic backgrounds, intelligent alerts, and interactive world weather map. Get real-time weather data with beautiful visualizations.",
  generator: "WeatherScope App",
  keywords: ["weather", "forecast", "weather app", "real-time weather", "weather alerts", "world weather map"],
  authors: [{ name: "WeatherScope Team" }],
  creator: "WeatherScope",
  publisher: "WeatherScope",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://weatherscope-app.vercel.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "WeatherScope - Your Futuristic Weather Companion",
    description:
      "A modern weather app with dynamic backgrounds, intelligent alerts, and interactive world weather map.",
    url: "https://weatherscope-app.vercel.app",
    siteName: "WeatherScope",
    images: [
      {
        url: "/icon-512.jpg",
        width: 512,
        height: 512,
        alt: "WeatherScope App Icon",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "WeatherScope - Your Futuristic Weather Companion",
    description:
      "A modern weather app with dynamic backgrounds, intelligent alerts, and interactive world weather map.",
    images: ["/icon-512.jpg"],
    creator: "@weatherscope",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.jpg", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.jpg", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.jpg", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.json",
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-192.jpg" type="image/png" sizes="192x192" />
        <link rel="icon" href="/icon-512.jpg" type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.jpg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#3b82f6" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="WeatherScope" />
      </head>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={<div>Loading...</div>}>{children}</Suspense>
        <Analytics />
      </body>
    </html>
  )
}
