import { Sun, Cloud, CloudRain, Zap, CloudDrizzle, CloudSnow } from "lucide-react"

interface WeatherIconProps {
  code: number
  size?: "sm" | "md" | "lg"
  className?: string
}

export function WeatherIcon({ code, size = "md", className = "" }: WeatherIconProps) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  }

  const iconSize = sizeClasses[size]

  // Clear sky
  if (code === 0 || code === 1) {
    return <Sun className={`${iconSize} text-yellow-500 ${className}`} />
  }

  // Partly cloudy / Overcast
  if (code === 2 || code === 3) {
    return <Cloud className={`${iconSize} text-gray-500 ${className}`} />
  }

  // Fog
  if (code >= 45 && code <= 48) {
    return <Cloud className={`${iconSize} text-gray-400 ${className}`} />
  }

  // Drizzle
  if (code >= 51 && code <= 57) {
    return <CloudDrizzle className={`${iconSize} text-blue-400 ${className}`} />
  }

  // Rain
  if (code >= 61 && code <= 67) {
    return <CloudRain className={`${iconSize} text-blue-500 ${className}`} />
  }

  // Snow
  if (code >= 71 && code <= 77) {
    return <CloudSnow className={`${iconSize} text-blue-300 ${className}`} />
  }

  // Rain showers
  if (code >= 80 && code <= 82) {
    return <CloudRain className={`${iconSize} text-blue-600 ${className}`} />
  }

  // Thunderstorm
  if (code >= 95 && code <= 99) {
    return <Zap className={`${iconSize} text-purple-500 ${className}`} />
  }

  // Default
  return <Sun className={`${iconSize} text-yellow-500 ${className}`} />
}
