"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  MapPin,
  Loader2,
  AlertCircle,
  Search,
  X,
  Eye,
  Gauge,
  Wind,
  Droplets,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  Zap,
  AlertTriangle,
  Shield,
  ShieldAlert,
  Globe,
} from "lucide-react"
import WorldMap from "@/components/world-map"
import WeatherLogo from "@/components/weather-logo"

interface LocationData {
  latitude: number
  longitude: number
  city?: string
  country?: string
}

interface WeatherData {
  current: {
    temperature: number
    apparent_temperature: number
    weathercode: number
    windspeed: number
    wind_direction: number
    humidity: number
    pressure: number
    visibility: number
    uv_index: number
    cloud_cover: number
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    weathercode: number[]
  }
  daily: {
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    weathercode: number[]
    time: string[]
    sunrise: string[]
    sunset: string[]
    uv_index_max: number[]
  }
}

interface SearchResult {
  id: number
  name: string
  latitude: number
  longitude: number
  country: string
  admin1?: string
  population?: number
}

interface WeatherAlert {
  level: "low" | "moderate" | "high" | "extreme"
  type: string
  message: string
  icon: React.ReactNode
  color: string
  bgColor: string
}

export default function WeatherApp() {
  const [location, setLocation] = useState<LocationData | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [locationPermission, setLocationPermission] = useState<"prompt" | "granted" | "denied">("prompt")

  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [isManualLocation, setIsManualLocation] = useState(false)

  const [showWorldMap, setShowWorldMap] = useState(false)

  const getCurrentLocation = async () => {
    setLoading(true)
    setError(null)

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser")
      setLoading(false)
      return
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes
        })
      })

      const { latitude, longitude } = position.coords
      setLocation({ latitude, longitude })
      setLocationPermission("granted")
      setIsManualLocation(false)

      await getCityName(latitude, longitude)
      await fetchWeatherData(latitude, longitude)
    } catch (err) {
      console.error("Location error:", err)
      setLocationPermission("denied")
      if (err instanceof GeolocationPositionError) {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError("Location access denied. Please enable location services.")
            break
          case err.POSITION_UNAVAILABLE:
            setError("Location information unavailable.")
            break
          case err.TIMEOUT:
            setError("Location request timed out.")
            break
          default:
            setError("An unknown error occurred while retrieving location.")
        }
      } else {
        setError("Failed to get location")
      }
    } finally {
      setLoading(false)
    }
  }

  const getCityName = async (lat: number, lon: number) => {
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&count=1`,
      )
      const data = await response.json()

      if (data.results && data.results.length > 0) {
        const result = data.results[0]
        setLocation((prev) =>
          prev
            ? {
                ...prev,
                city: result.name || result.admin1,
                country: result.country,
              }
            : null,
        )
      }
    } catch (err) {
      console.error("Failed to get city name:", err)
    }
  }

  const fetchWeatherData = async (lat: number, lon: number) => {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weathercode,windspeed_10m,wind_direction_10m,surface_pressure,visibility,uv_index,cloud_cover&hourly=temperature_2m,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7&forecast_hours=24`,
      )

      if (!response.ok) {
        throw new Error("Failed to fetch weather data")
      }

      const data = await response.json()
      setWeather({
        current: {
          temperature: Math.round(data.current.temperature_2m),
          apparent_temperature: Math.round(data.current.apparent_temperature),
          weathercode: data.current.weathercode,
          windspeed: Math.round(data.current.windspeed_10m),
          wind_direction: Math.round(data.current.wind_direction_10m),
          humidity: Math.round(data.current.relative_humidity_2m),
          pressure: Math.round(data.current.surface_pressure),
          visibility: Math.round(data.current.visibility / 1000), // Convert to km
          uv_index: Math.round(data.current.uv_index * 10) / 10,
          cloud_cover: Math.round(data.current.cloud_cover),
        },
        hourly: {
          time: data.hourly.time.slice(0, 24),
          temperature_2m: data.hourly.temperature_2m.slice(0, 24).map((temp: number) => Math.round(temp)),
          weathercode: data.hourly.weathercode.slice(0, 24),
        },
        daily: {
          temperature_2m_max: data.daily.temperature_2m_max.map((temp: number) => Math.round(temp)),
          temperature_2m_min: data.daily.temperature_2m_min.map((temp: number) => Math.round(temp)),
          weathercode: data.daily.weathercode,
          time: data.daily.time,
          sunrise: data.daily.sunrise,
          sunset: data.daily.sunset,
          uv_index_max: data.daily.uv_index_max.map((uv: number) => Math.round(uv * 10) / 10),
        },
      })
    } catch (err) {
      console.error("Weather fetch error:", err)
      setError("Failed to fetch weather data")
    }
  }

  const getWeatherDescription = (code: number): string => {
    const weatherCodes: { [key: number]: string } = {
      0: "Clear sky",
      1: "Mainly clear",
      2: "Partly cloudy",
      3: "Overcast",
      45: "Fog",
      48: "Depositing rime fog",
      51: "Light drizzle",
      53: "Moderate drizzle",
      55: "Dense drizzle",
      61: "Slight rain",
      63: "Moderate rain",
      65: "Heavy rain",
      71: "Slight snow",
      73: "Moderate snow",
      75: "Heavy snow",
      80: "Slight rain showers",
      81: "Moderate rain showers",
      82: "Violent rain showers",
      95: "Thunderstorm",
      96: "Thunderstorm with hail",
      99: "Thunderstorm with heavy hail",
    }
    return weatherCodes[code] || "Unknown"
  }

  const searchCities = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([])
      setShowSearchResults(false)
      return
    }

    setSearchLoading(true)
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`,
      )

      if (!response.ok) {
        throw new Error("Failed to search cities")
      }

      const data = await response.json()
      setSearchResults(data.results || [])
      setShowSearchResults(true)
    } catch (err) {
      console.error("City search error:", err)
      setSearchResults([])
    } finally {
      setSearchLoading(false)
    }
  }

  const selectCity = async (city: SearchResult) => {
    setLocation({
      latitude: city.latitude,
      longitude: city.longitude,
      city: city.name,
      country: city.country,
    })
    setIsManualLocation(true)
    setSearchQuery(`${city.name}, ${city.country}`)
    setShowSearchResults(false)
    setError(null)

    setLoading(true)
    await fetchWeatherData(city.latitude, city.longitude)
    setLoading(false)
  }

  const clearSearch = () => {
    setSearchQuery("")
    setSearchResults([])
    setShowSearchResults(false)
    if (!isManualLocation) {
      getCurrentLocation()
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery && !isManualLocation) {
        searchCities(searchQuery)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, isManualLocation])

  useEffect(() => {
    getCurrentLocation()
  }, [])

  const getWeatherIcon = (code: number) => {
    if (code === 0 || code === 1) return <Sun className="h-8 w-8 text-yellow-500" />
    if (code === 2 || code === 3) return <Cloud className="h-8 w-8 text-gray-500" />
    if (code >= 45 && code <= 48) return <Cloud className="h-8 w-8 text-gray-400" />
    if (code >= 51 && code <= 67) return <CloudRain className="h-8 w-8 text-blue-500" />
    if (code >= 71 && code <= 77) return <Snowflake className="h-8 w-8 text-blue-300" />
    if (code >= 80 && code <= 82) return <CloudRain className="h-8 w-8 text-blue-600" />
    if (code >= 95 && code <= 99) return <Zap className="h-8 w-8 text-purple-500" />
    return <Sun className="h-8 w-8 text-yellow-500" />
  }

  const getWindDirection = (degrees: number): string => {
    const directions = [
      "N",
      "NNE",
      "NE",
      "ENE",
      "E",
      "ESE",
      "SE",
      "SSE",
      "S",
      "SSW",
      "SW",
      "WSW",
      "W",
      "WNW",
      "NW",
      "NNW",
    ]
    return directions[Math.round(degrees / 22.5) % 16]
  }

  const getUVLevel = (uv: number): { level: string; color: string } => {
    if (uv <= 2) return { level: "Low", color: "text-green-500" }
    if (uv <= 5) return { level: "Moderate", color: "text-yellow-500" }
    if (uv <= 7) return { level: "High", color: "text-orange-500" }
    if (uv <= 10) return { level: "Very High", color: "text-red-500" }
    return { level: "Extreme", color: "text-purple-500" }
  }

  const getWeatherBackground = (weatherCode: number): string => {
    if (weatherCode === 0 || weatherCode === 1) return "weather-sunny"
    if (weatherCode === 2 || weatherCode === 3) return "weather-cloudy"
    if (weatherCode >= 45 && weatherCode <= 48) return "weather-foggy"
    if (weatherCode >= 51 && weatherCode <= 67) return "weather-rainy"
    if (weatherCode >= 71 && weatherCode <= 77) return "weather-snowy"
    if (weatherCode >= 80 && weatherCode <= 82) return "weather-rainy"
    if (weatherCode >= 95 && weatherCode <= 99) return "weather-stormy"
    return "weather-clear"
  }

  const backgroundClass = weather ? getWeatherBackground(weather.current.weathercode) : "weather-clear"

  const getWeatherAlerts = (weather: WeatherData): WeatherAlert[] => {
    const alerts: WeatherAlert[] = []

    if (weather.current.temperature >= 40) {
      alerts.push({
        level: "extreme",
        type: "Extreme Heat",
        message: "Dangerous heat conditions. Avoid outdoor activities and stay hydrated.",
        icon: <Sun className="h-5 w-5" />,
        color: "text-red-600",
        bgColor: "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800/30",
      })
    } else if (weather.current.temperature >= 35) {
      alerts.push({
        level: "high",
        type: "Heat Warning",
        message: "Very hot conditions. Limit outdoor exposure and drink plenty of water.",
        icon: <Sun className="h-5 w-5" />,
        color: "text-orange-600",
        bgColor: "bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800/30",
      })
    }

    if (weather.current.temperature <= -20) {
      alerts.push({
        level: "extreme",
        type: "Extreme Cold",
        message: "Dangerous cold conditions. Frostbite risk within minutes of exposure.",
        icon: <Snowflake className="h-5 w-5" />,
        color: "text-blue-600",
        bgColor: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30",
      })
    } else if (weather.current.temperature <= -10) {
      alerts.push({
        level: "high",
        type: "Cold Warning",
        message: "Very cold conditions. Dress warmly and limit outdoor exposure.",
        icon: <Snowflake className="h-5 w-5" />,
        color: "text-blue-600",
        bgColor: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30",
      })
    }

    if (weather.current.windspeed >= 75) {
      alerts.push({
        level: "extreme",
        type: "Hurricane Force Winds",
        message: "Extremely dangerous winds. Stay indoors and away from windows.",
        icon: <Wind className="h-5 w-5" />,
        color: "text-purple-600",
        bgColor: "bg-purple-50 border-purple-200 dark:bg-purple-950/20 dark:border-purple-800/30",
      })
    } else if (weather.current.windspeed >= 50) {
      alerts.push({
        level: "high",
        type: "High Wind Warning",
        message: "Dangerous winds. Secure loose objects and avoid driving high-profile vehicles.",
        icon: <Wind className="h-5 w-5" />,
        color: "text-purple-600",
        bgColor: "bg-purple-50 border-purple-200 dark:bg-purple-950/20 dark:border-purple-800/30",
      })
    } else if (weather.current.windspeed >= 30) {
      alerts.push({
        level: "moderate",
        type: "Wind Advisory",
        message: "Strong winds expected. Use caution when driving and secure outdoor items.",
        icon: <Wind className="h-5 w-5" />,
        color: "text-yellow-600",
        bgColor: "bg-yellow-50 border-yellow-200 dark:bg-yellow-950/20 dark:border-yellow-800/30",
      })
    }

    if (weather.current.weathercode >= 95 && weather.current.weathercode <= 99) {
      alerts.push({
        level: "extreme",
        type: "Severe Thunderstorm",
        message: "Dangerous thunderstorm with possible hail. Seek shelter immediately.",
        icon: <Zap className="h-5 w-5" />,
        color: "text-red-600",
        bgColor: "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800/30",
      })
    }

    if (weather.current.weathercode === 65 || weather.current.weathercode === 82) {
      alerts.push({
        level: "high",
        type: "Heavy Rain Warning",
        message: "Heavy rainfall may cause flooding. Avoid low-lying areas and driving through water.",
        icon: <CloudRain className="h-5 w-5" />,
        color: "text-blue-600",
        bgColor: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30",
      })
    }

    if (weather.current.weathercode === 75) {
      alerts.push({
        level: "high",
        type: "Heavy Snow Warning",
        message: "Heavy snowfall expected. Travel may be dangerous or impossible.",
        icon: <Snowflake className="h-5 w-5" />,
        color: "text-blue-600",
        bgColor: "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30",
      })
    }

    if (weather.current.uv_index >= 8) {
      alerts.push({
        level: "high",
        type: "UV Warning",
        message: "Very high UV levels. Use sunscreen and limit sun exposure between 10am-4pm.",
        icon: <Sun className="h-5 w-5" />,
        color: "text-orange-600",
        bgColor: "bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800/30",
      })
    }

    if (weather.current.visibility <= 1) {
      alerts.push({
        level: "high",
        type: "Dense Fog Warning",
        message: "Very low visibility. Drive slowly with headlights and hazard lights on.",
        icon: <Cloud className="h-5 w-5" />,
        color: "text-gray-600",
        bgColor: "bg-gray-50 border-gray-200 dark:bg-gray-950/20 dark:border-gray-800/30",
      })
    }

    return alerts
  }

  const getAlertIcon = (level: string) => {
    switch (level) {
      case "extreme":
        return <ShieldAlert className="h-5 w-5 text-red-600" />
      case "high":
        return <AlertTriangle className="h-5 w-5 text-orange-600" />
      case "moderate":
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
      default:
        return <Shield className="h-5 w-5 text-blue-600" />
    }
  }

  return (
    <div className={`min-h-screen p-4 md:p-8 transition-all duration-1000 ${backgroundClass}`}>
      <div className="weather-particles">
        {weather && weather.current.weathercode >= 61 && weather.current.weathercode <= 67 && (
          <div className="rain-particles">
            {Array.from({ length: 100 }).map((_, i) => (
              <div
                key={i}
                className="rain-drop"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`,
                  animationDuration: `${0.3 + Math.random() * 0.4}s`,
                  height: `${15 + Math.random() * 10}px`,
                }}
              />
            ))}
          </div>
        )}

        {weather && weather.current.weathercode >= 71 && weather.current.weathercode <= 77 && (
          <div className="snow-particles">
            {Array.from({ length: 60 }).map((_, i) => (
              <div
                key={i}
                className="snow-flake"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 3}s`,
                  animationDuration: `${3 + Math.random() * 4}s`,
                  width: `${4 + Math.random() * 4}px`,
                  height: `${4 + Math.random() * 4}px`,
                }}
              />
            ))}
          </div>
        )}

        {weather && weather.current.weathercode >= 95 && weather.current.weathercode <= 99 && (
          <div className="lightning-particles">
            <div className="lightning-flash" />
          </div>
        )}

        {weather && (weather.current.weathercode === 0 || weather.current.weathercode === 1) && (
          <div className="sun-rays">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="sun-ray"
                style={{
                  transform: `rotate(${i * 45}deg)`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto space-y-8 relative z-10">
        <div className="text-center space-y-4 animate-in fade-in duration-1000">
          <div className="flex justify-center mb-4">
            <WeatherLogo size="lg" />
          </div>
          <p className="text-muted-foreground text-lg">Your futuristic weather companion</p>

          <div className="flex justify-center">
            <Button
              onClick={() => setShowWorldMap(true)}
              variant="outline"
              className="glass-strong bg-transparent hover:scale-105 transition-transform duration-200 border-2 border-black/20 dark:border-white/20"
            >
              <Globe className="h-4 w-4 mr-2" />
              World Weather Map
            </Button>
          </div>
        </div>

        {weather && getWeatherAlerts(weather).length > 0 && (
          <div className="space-y-3 animate-in slide-in-from-top duration-700">
            {getWeatherAlerts(weather).map((alert, index) => (
              <Card
                key={`${alert.type}-${index}`}
                className={`${alert.bgColor} border-2 p-4 animate-in slide-in-from-left duration-500`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-3">
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {getAlertIcon(alert.level)}
                    <div className={alert.color}>{alert.icon}</div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`font-semibold ${alert.color}`}>{alert.type}</h4>
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium uppercase tracking-wide ${
                          alert.level === "extreme"
                            ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                            : alert.level === "high"
                              ? "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300"
                              : alert.level === "moderate"
                                ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                        }`}
                      >
                        {alert.level}
                      </span>
                    </div>
                    <p
                      className={`text-sm ${alert.color.replace("600", "700")} dark:${alert.color.replace("600", "300")}`}
                    >
                      {alert.message}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Card className="glass p-6 animate-in slide-in-from-top duration-700">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Search className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Search Location</h3>
            </div>

            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type="text"
                    placeholder="Search for a city..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      if (isManualLocation && e.target.value === "") {
                        setIsManualLocation(false)
                      }
                    }}
                    className="glass-strong bg-transparent pr-10 transition-all duration-300 focus:scale-[1.02]"
                  />
                  {searchLoading && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                  {searchQuery && !searchLoading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearSearch}
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:scale-110 transition-transform"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>

                <Button
                  onClick={getCurrentLocation}
                  disabled={loading}
                  variant="outline"
                  className="glass-strong bg-transparent hover:scale-105 transition-transform duration-200"
                >
                  <MapPin className="h-4 w-4" />
                </Button>
              </div>

              {showSearchResults && searchResults.length > 0 && (
                <Card className="absolute top-full left-0 right-0 mt-2 z-50 glass-strong max-h-60 overflow-y-auto animate-in slide-in-from-top duration-300">
                  <div className="p-2">
                    {searchResults.map((city, index) => (
                      <Button
                        key={city.id}
                        variant="ghost"
                        onClick={() => selectCity(city)}
                        className="w-full justify-start text-left p-3 h-auto hover:scale-[1.02] transition-all duration-200"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div>
                          <div className="font-medium">{city.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {city.admin1 && `${city.admin1}, `}
                            {city.country}
                            {city.population && ` • ${city.population.toLocaleString()} people`}
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </Card>
              )}

              {showSearchResults && searchResults.length === 0 && !searchLoading && searchQuery.length >= 2 && (
                <Card className="absolute top-full left-0 right-0 mt-2 z-50 glass-strong animate-in slide-in-from-top duration-300">
                  <div className="p-4 text-center text-muted-foreground">No cities found for "{searchQuery}"</div>
                </Card>
              )}
            </div>
          </div>
        </Card>

        <Card className="glass p-6 animate-in slide-in-from-left duration-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary animate-pulse" />
              <div>
                <h3 className="font-semibold">{isManualLocation ? "Selected Location" : "Current Location"}</h3>
                {location ? (
                  <p className="text-sm text-muted-foreground">
                    {location.city
                      ? `${location.city}, ${location.country}`
                      : `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {locationPermission === "denied" ? "Location access denied" : "Getting location..."}
                  </p>
                )}
              </div>
            </div>

            <Button
              onClick={getCurrentLocation}
              disabled={loading}
              variant="outline"
              className="glass-strong bg-transparent hover:scale-105 transition-transform duration-200"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {loading ? "Getting Location..." : "Use GPS Location"}
            </Button>
          </div>
        </Card>

        {error && (
          <Card className="glass border-destructive/50 bg-destructive/10 p-4 animate-in slide-in-from-right duration-500">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive animate-pulse" />
              <p className="text-destructive font-medium">{error}</p>
            </div>
          </Card>
        )}

        {weather && (
          <Card className="glass-strong p-8 animate-in zoom-in duration-800">
            <div className="text-center space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-4">
                  <div className="animate-bounce">{getWeatherIcon(weather.current.weathercode)}</div>
                  <div className="text-6xl md:text-8xl font-bold text-primary animate-in slide-in-from-bottom duration-1000">
                    {weather.current.temperature}°C
                  </div>
                </div>
                <p className="text-xl text-muted-foreground animate-in fade-in duration-1000 delay-300">
                  {getWeatherDescription(weather.current.weathercode)}
                </p>
                <p className="text-sm text-muted-foreground animate-in fade-in duration-1000 delay-500">
                  Feels like {weather.current.apparent_temperature}°C
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Wind className="h-6 w-6 mx-auto mb-2 text-accent" />
                  <p className="text-lg font-semibold text-accent">{weather.current.windspeed}</p>
                  <p className="text-xs text-muted-foreground">
                    km/h {getWindDirection(weather.current.wind_direction)}
                  </p>
                </div>
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Droplets className="h-6 w-6 mx-auto mb-2 text-accent" />
                  <p className="text-lg font-semibold text-accent">{weather.current.humidity}%</p>
                  <p className="text-xs text-muted-foreground">Humidity</p>
                </div>
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Gauge className="h-6 w-6 mx-auto mb-2 text-accent" />
                  <p className="text-lg font-semibold text-accent">{weather.current.pressure}</p>
                  <p className="text-xs text-muted-foreground">hPa</p>
                </div>
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Eye className="h-6 w-6 mx-auto mb-2 text-yellow-500" />
                  <p className="text-lg font-semibold text-primary">{weather.current.visibility}</p>
                  <p className="text-xs text-muted-foreground">km</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Sun className="h-6 w-6 mx-auto mb-2 text-yellow-500" />
                  <p className="text-lg font-semibold text-primary">{weather.current.uv_index}</p>
                  <p className={`text-xs font-medium ${getUVLevel(weather.current.uv_index).color}`}>
                    {getUVLevel(weather.current.uv_index).level}
                  </p>
                </div>
                <div className="text-center p-4 rounded-lg glass hover:scale-105 transition-transform duration-200">
                  <Cloud className="h-6 w-6 mx-auto mb-2 text-gray-500" />
                  <p className="text-lg font-semibold text-primary">{weather.current.cloud_cover}%</p>
                  <p className="text-xs text-muted-foreground">Cloud Cover</p>
                </div>
              </div>
            </div>
          </Card>
        )}

        {weather && (
          <Card className="glass p-6 animate-in slide-in-from-bottom duration-800">
            <h3 className="text-xl font-semibold mb-4">24-Hour Forecast</h3>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {weather.hourly.time.map((time, index) => (
                <div
                  key={time}
                  className="flex-shrink-0 text-center p-3 rounded-lg glass hover:scale-105 transition-transform duration-200 min-w-[80px]"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    {new Date(time).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <div className="flex justify-center mb-2">{getWeatherIcon(weather.hourly.weathercode[index])}</div>
                  <p className="font-semibold text-primary">{weather.hourly.temperature_2m[index]}°</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {weather && (
          <Card className="glass p-6 animate-in slide-in-from-bottom duration-1000">
            <h3 className="text-xl font-semibold mb-4">7-Day Forecast</h3>
            <div className="space-y-3">
              {weather.daily.time.slice(0, 7).map((date, index) => (
                <div
                  key={date}
                  className="flex items-center justify-between p-4 rounded-lg glass hover:scale-[1.02] transition-all duration-200"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-16 text-left">
                      <p className="font-medium">
                        {index === 0 ? "Today" : new Date(date).toLocaleDateString("en", { weekday: "short" })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(date).toLocaleDateString("en", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {getWeatherIcon(weather.daily.weathercode[index])}
                      <div className="min-w-[120px]">
                        <p className="text-sm font-medium">{getWeatherDescription(weather.daily.weathercode[index])}</p>
                        <p className="text-xs text-muted-foreground">UV: {weather.daily.uv_index_max[index]}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-primary">{weather.daily.temperature_2m_max[index]}°</p>
                      <p className="text-sm text-muted-foreground">{weather.daily.temperature_2m_min[index]}°</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {loading && !weather && (
          <Card className="glass p-12 animate-in zoom-in duration-500">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <p className="text-muted-foreground animate-pulse">Loading weather data...</p>
            </div>
          </Card>
        )}
      </div>

      {showWorldMap && <WorldMap onClose={() => setShowWorldMap(false)} />}
    </div>
  )
}
