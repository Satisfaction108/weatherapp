"use client"

import { Cloud, Sun } from "lucide-react"

interface WeatherLogoProps {
  size?: "sm" | "md" | "lg"
  showText?: boolean
}

export default function WeatherLogo({ size = "md", showText = true }: WeatherLogoProps) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  }

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-3xl",
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        {/* Background gradient circle */}
        <div
          className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 flex items-center justify-center shadow-lg`}
        >
          {/* Weather icons overlay */}
          <div className="relative">
            <Sun className="h-3 w-3 text-yellow-300 absolute -top-0.5 -right-0.5" />
            <Cloud className="h-4 w-4 text-white" />
          </div>
        </div>

        {/* Subtle glow effect */}
        <div className={`${sizeClasses[size]} rounded-full bg-blue-500/20 absolute inset-0 blur-sm -z-10`}></div>
      </div>

      {showText && (
        <span
          className={`font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent ${textSizes[size]}`}
        >
          WeatherScope
        </span>
      )}
    </div>
  )
}
