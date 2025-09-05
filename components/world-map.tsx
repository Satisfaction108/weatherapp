"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { X, Sun, Cloud, CloudRain, Snowflake, Zap, Loader2 } from "lucide-react"

interface WorldMapProps {
  onClose: () => void
}

interface MapWeatherPoint {
  lat: number
  lon: number
  temperature: number
  weathercode: number
  city: string
  country: string
}

export default function WorldMap({ onClose }: WorldMapProps) {
  const [weatherPoints, setWeatherPoints] = useState<MapWeatherPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPoint, setSelectedPoint] = useState<MapWeatherPoint | null>(null)
  const [mapOffset, setMapOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const mapRef = useRef<HTMLDivElement>(null)

  // Major world cities for weather display
  const worldCities = [
    { name: "New York", country: "USA", lat: 40.7128, lon: -74.006 },
    { name: "London", country: "UK", lat: 51.5074, lon: -0.1278 },
    { name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503 },
    { name: "Sydney", country: "Australia", lat: -33.8688, lon: 151.2093 },
    { name: "Paris", country: "France", lat: 48.8566, lon: 2.3522 },
    { name: "Moscow", country: "Russia", lat: 55.7558, lon: 37.6176 },
    { name: "Beijing", country: "China", lat: 39.9042, lon: 116.4074 },
    { name: "Mumbai", country: "India", lat: 19.076, lon: 72.8777 },
    { name: "São Paulo", country: "Brazil", lat: -23.5505, lon: -46.6333 },
    { name: "Cairo", country: "Egypt", lat: 30.0444, lon: 31.2357 },
    { name: "Lagos", country: "Nigeria", lat: 6.5244, lon: 3.3792 },
    { name: "Mexico City", country: "Mexico", lat: 19.4326, lon: -99.1332 },
    { name: "Buenos Aires", country: "Argentina", lat: -34.6118, lon: -58.396 },
    { name: "Bangkok", country: "Thailand", lat: 13.7563, lon: 100.5018 },
    { name: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708 },
    { name: "Los Angeles", country: "USA", lat: 34.0522, lon: -118.2437 },
    { name: "Berlin", country: "Germany", lat: 52.52, lon: 13.405 },
    { name: "Rome", country: "Italy", lat: 41.9028, lon: 12.4964 },
    { name: "Madrid", country: "Spain", lat: 40.4168, lon: -3.7038 },
    { name: "Toronto", country: "Canada", lat: 43.6532, lon: -79.3832 },
  ]

  useEffect(() => {
    fetchWorldWeatherData()
  }, [])

  const fetchWorldWeatherData = async () => {
    setLoading(true)
    const weatherData: MapWeatherPoint[] = []

    try {
      for (let i = 0; i < worldCities.length; i += 3) {
        const batch = worldCities.slice(i, i + 3)
        const promises = batch.map(async (city) => {
          try {
            const response = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weathercode&timezone=auto`,
            )
            const data = await response.json()
            return {
              lat: city.lat,
              lon: city.lon,
              temperature: Math.round(data.current.temperature_2m),
              weathercode: data.current.weathercode,
              city: city.name,
              country: city.country,
            }
          } catch (error) {
            console.error(`Failed to fetch weather for ${city.name}:`, error)
            return null
          }
        })

        const batchResults = await Promise.all(promises)
        weatherData.push(...(batchResults.filter(Boolean) as MapWeatherPoint[]))

        if (i + 3 < worldCities.length) {
          await new Promise((resolve) => setTimeout(resolve, 50))
        }
      }

      setWeatherPoints(weatherData)
    } catch (error) {
      console.error("Failed to fetch world weather data:", error)
    } finally {
      setLoading(false)
    }
  }

  const getWeatherIcon = (code: number, size = "h-4 w-4") => {
    if (code === 0 || code === 1) return <Sun className={`${size} text-yellow-500`} />
    if (code === 2 || code === 3) return <Cloud className={`${size} text-gray-500`} />
    if (code >= 45 && code <= 48) return <Cloud className={`${size} text-gray-400`} />
    if (code >= 51 && code <= 67) return <CloudRain className={`${size} text-blue-500`} />
    if (code >= 71 && code <= 77) return <Snowflake className={`${size} text-blue-300`} />
    if (code >= 80 && code <= 82) return <CloudRain className={`${size} text-blue-600`} />
    if (code >= 95 && code <= 99) return <Zap className={`${size} text-purple-500`} />
    return <Sun className={`${size} text-yellow-500`} />
  }

  const getTemperatureColor = (temp: number): string => {
    if (temp >= 35) return "text-red-500"
    if (temp >= 25) return "text-orange-500"
    if (temp >= 15) return "text-yellow-500"
    if (temp >= 5) return "text-green-500"
    if (temp >= -5) return "text-blue-500"
    return "text-purple-500"
  }

  // Convert lat/lon to map coordinates (simplified projection)
  const latLonToXY = (lat: number, lon: number, mapWidth: number, mapHeight: number) => {
    const x = ((lon + 180) / 360) * mapWidth + mapOffset.x
    const y = ((90 - lat) / 180) * mapHeight + mapOffset.y
    return { x, y }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - mapOffset.x, y: e.clientY - mapOffset.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return

    const newX = e.clientX - dragStart.x
    const newY = e.clientY - dragStart.y

    // Limit dragging bounds
    const maxOffset = 200
    setMapOffset({
      x: Math.max(-maxOffset, Math.min(maxOffset, newX)),
      y: Math.max(-maxOffset, Math.min(maxOffset, newY)),
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="glass-strong w-full max-w-6xl h-[80vh] flex flex-col animate-in zoom-in duration-500">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border/50">
          <div>
            <h2 className="text-2xl font-bold text-primary">World Weather Map</h2>
            <p className="text-sm text-muted-foreground">Real-time weather data from major cities worldwide</p>
          </div>
          <Button onClick={onClose} variant="ghost" size="sm" className="hover:scale-110 transition-transform">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative overflow-hidden">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                <p className="text-muted-foreground">Loading global weather data...</p>
              </div>
            </div>
          ) : (
            <div
              ref={mapRef}
              className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                backgroundImage: `
                  radial-gradient(circle at 20% 50%, oklch(0.15 0.05 240) 0%, transparent 50%),
                  radial-gradient(circle at 80% 20%, oklch(0.15 0.05 260) 0%, transparent 50%),
                  radial-gradient(circle at 40% 80%, oklch(0.15 0.05 220) 0%, transparent 50%),
                  linear-gradient(135deg, oklch(0.08 0.01 240) 0%, oklch(0.12 0.02 250) 100%)
                `,
              }}
            >
              <svg
                className="absolute inset-0 w-full h-full opacity-30"
                style={{ transform: `translate(${mapOffset.x}px, ${mapOffset.y}px)` }}
              >
                {/* Continent outlines */}
                <defs>
                  <pattern id="worldPattern" patternUnits="userSpaceOnUse" width="40" height="40">
                    <circle cx="20" cy="20" r="1" fill="currentColor" opacity="0.3" />
                  </pattern>
                </defs>

                {/* Simplified continent shapes */}
                <g fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4">
                  {/* North America */}
                  <path d="M100 150 Q150 120 200 140 L220 180 Q200 220 150 200 L120 180 Z" />
                  {/* South America */}
                  <path d="M180 250 Q200 240 210 280 L200 350 Q180 360 170 340 L160 280 Z" />
                  {/* Europe */}
                  <path d="M350 140 Q380 130 400 150 L390 180 Q370 170 350 160 Z" />
                  {/* Africa */}
                  <path d="M360 200 Q380 190 390 230 L385 320 Q370 330 360 310 L355 230 Z" />
                  {/* Asia */}
                  <path d="M420 120 Q500 110 580 140 L570 200 Q520 190 450 180 L430 150 Z" />
                  {/* Australia */}
                  <path d="M520 320 Q560 310 580 330 L570 350 Q540 340 520 335 Z" />
                </g>

                {/* Enhanced grid lines */}
                {Array.from({ length: 9 }, (_, i) => (
                  <line
                    key={`lat-${i}`}
                    x1="0"
                    y1={`${(i + 1) * 10}%`}
                    x2="100%"
                    y2={`${(i + 1) * 10}%`}
                    stroke="currentColor"
                    strokeWidth="0.5"
                    opacity="0.6"
                  />
                ))}
                {Array.from({ length: 17 }, (_, i) => (
                  <line
                    key={`lon-${i}`}
                    x1={`${(i + 1) * 5.55}%`}
                    y1="0"
                    x2={`${(i + 1) * 5.55}%`}
                    y2="100%"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    opacity="0.6"
                  />
                ))}

                {/* Background pattern */}
                <rect width="100%" height="100%" fill="url(#worldPattern)" opacity="0.1" />
              </svg>

              {/* Weather Points */}
              {weatherPoints.map((point, index) => {
                const mapRect = mapRef.current?.getBoundingClientRect()
                if (!mapRect) return null

                const { x, y } = latLonToXY(point.lat, point.lon, mapRect.width, mapRect.height)

                return (
                  <div
                    key={`${point.city}-${index}`}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                    style={{ left: x, top: y }}
                    onClick={() => setSelectedPoint(selectedPoint?.city === point.city ? null : point)}
                  >
                    <div className="relative">
                      <div
                        className="w-10 h-10 rounded-full glass-strong flex items-center justify-center hover:scale-125 transition-all duration-200 animate-in zoom-in border-2 border-white/20"
                        style={{
                          animationDelay: `${index * 50}ms`,
                          background: `radial-gradient(circle, ${getTemperatureColor(point.temperature).replace("text-", "oklch(0.7 0.15 ")}20 / 0.3) 0%, transparent 70%)`,
                        }}
                      >
                        {getWeatherIcon(point.weathercode)}
                      </div>

                      {/* Enhanced Temperature Badge */}
                      <div
                        className={`absolute -top-1 -right-1 text-xs font-bold px-2 py-1 rounded-full glass-strong ${getTemperatureColor(point.temperature)} border border-white/30`}
                      >
                        {point.temperature}°
                      </div>

                      {/* Enhanced Pulse Animation */}
                      <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping"></div>
                      <div className="absolute inset-0 rounded-full bg-primary/10 animate-ping"></div>
                    </div>

                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                      <div className="glass-strong px-3 py-2 rounded-lg text-sm whitespace-nowrap">
                        <div className="font-semibold">
                          {point.city}, {point.country}
                        </div>
                        <div className={`${getTemperatureColor(point.temperature)}`}>{point.temperature}°C</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Selected Point Details */}
        {selectedPoint && (
          <div className="p-6 border-t border-border/50 animate-in slide-in-from-bottom duration-300">
            <Card className="glass p-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {getWeatherIcon(selectedPoint.weathercode, "h-8 w-8")}
                  <div>
                    <h3 className="font-semibold text-lg">
                      {selectedPoint.city}, {selectedPoint.country}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedPoint.lat.toFixed(2)}°, {selectedPoint.lon.toFixed(2)}°
                    </p>
                  </div>
                </div>
                <div className="ml-auto text-right">
                  <div className={`text-3xl font-bold ${getTemperatureColor(selectedPoint.temperature)}`}>
                    {selectedPoint.temperature}°C
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Instructions */}
        <div className="px-6 pb-4">
          <p className="text-xs text-muted-foreground text-center">
            Click and drag to pan the map • Click on weather points to view details
          </p>
        </div>
      </Card>
    </div>
  )
}
