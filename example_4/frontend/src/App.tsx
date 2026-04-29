import { useEffect, useState, useCallback } from 'react'
import { 
  Search, 
  Wind, 
  Droplets, 
  Sun, 
  CloudRain, 
  Thermometer, 
  MapPin,
  Cloud,
  CloudLightning,
  CloudSnow,
  CloudDrizzle,
  Snowflake,
  AlertCircle,
  Loader2
} from 'lucide-react'

// Tipos
interface City {
  name: string
  country?: string
  region?: string
  latitude: number
  longitude: number
}

interface CurrentWeather {
  temperature: number
  weatherCode: number
  weatherCondition: string
  isDay: boolean
  windSpeed: number
  uvIndex: number
  feelsLike: number
  humidity: number
  precipitationProbability: number
}

interface DailyForecast {
  date: string
  minTemp: number
  maxTemp: number
  weatherCode: number
  weatherCondition: string
}

interface WeatherData {
  city: City
  current: CurrentWeather
  daily: DailyForecast[]
}

type ApiStatus = 'checking' | 'online' | 'offline'
type SearchStatus = 'idle' | 'loading' | 'error' | 'success'

// Mapeamento de códigos de tempo para cores de gradiente
const weatherGradients: Record<number, string> = {
  // Céu limpo - azul para laranja/dourado
  0: 'from-blue-400 via-blue-300 to-orange-200',
  1: 'from-blue-400 via-blue-300 to-orange-200',
  // Parcialmente nublado
  2: 'from-blue-400 via-gray-300 to-gray-200',
  // Nublado
  3: 'from-gray-400 via-gray-500 to-gray-600',
  // Nevoeiro
  45: 'from-gray-400 via-gray-300 to-slate-300',
  48: 'from-gray-400 via-gray-300 to-slate-300',
  // Chuva leve
  51: 'from-blue-500 via-blue-600 to-gray-400',
  53: 'from-blue-600 via-blue-700 to-gray-500',
  55: 'from-blue-700 via-blue-800 to-gray-600',
  // Chuva
  61: 'from-blue-600 via-blue-700 to-gray-500',
  63: 'from-blue-700 via-blue-800 to-gray-600',
  65: 'from-blue-800 via-blue-900 to-gray-700',
  // Chuva gelada
  66: 'from-blue-400 via-cyan-500 to-gray-400',
  67: 'from-blue-500 via-cyan-600 to-gray-500',
  // Neve
  71: 'from-blue-100 via-white to-blue-50',
  73: 'from-blue-200 via-white to-blue-100',
  75: 'from-blue-300 via-white to-blue-200',
  77: 'from-blue-200 via-white to-blue-100',
  // Chuva intermitente
  80: 'from-blue-500 via-blue-600 to-gray-400',
  81: 'from-blue-600 via-blue-700 to-gray-500',
  82: 'from-blue-700 via-blue-800 to-gray-600',
  // Chuva de neve
  85: 'from-blue-300 via-cyan-400 to-white',
  86: 'from-blue-400 via-cyan-500 to-white',
  // Trovoada
  95: 'from-indigo-600 via-purple-700 to-gray-800',
  96: 'from-indigo-700 via-purple-800 to-gray-900',
  99: 'from-indigo-800 via-purple-900 to-gray-950',
}

function getWeatherGradient(code: number, isDay: boolean): string {
  if (!isDay) {
    return 'from-indigo-900 via-purple-900 to-slate-900'
  }
  return weatherGradients[code] || 'from-blue-400 via-blue-500 to-blue-600'
}

// Componente de ícone de tempo
function WeatherIcon({ code, className = 'w-6 h-6' }: { code: number; className?: string }) {
  const iconProps = { className, strokeWidth: 1.5 }
  
  // Céu limpo
  if (code === 0 || code === 1) {
    return <Sun {...iconProps} />
  }
  // Parcialmente nublado
  if (code === 2) {
    return <Cloud {...iconProps} />
  }
  // Nublado
  if (code === 3) {
    return <Cloud {...iconProps} />
  }
  // Nevoeiro
  if (code === 45 || code === 48) {
    return <Cloud {...iconProps} />
  }
  // Chuvisco
  if (code >= 51 && code <= 57) {
    return <CloudDrizzle {...iconProps} />
  }
  // Chuva
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return <CloudRain {...iconProps} />
  }
  // Neve
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return <Snowflake {...iconProps} />
  }
  // Trovoada
  if (code >= 95) {
    return <CloudLightning {...iconProps} />
  }
  
  return <Sun {...iconProps} />
}

// Componente de busca
function SearchBar({ 
  onSearch, 
  status 
}: { 
  onSearch: (city: string) => void
  status: SearchStatus 
}) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-white/60 group-focus-within:text-white/90 transition-colors" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar cidade..."
          className="w-full pl-12 pr-4 py-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/15 transition-all"
          disabled={status === 'loading'}
        />
        {status === 'loading' && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
            <Loader2 className="h-5 w-5 text-white/60 animate-spin" />
          </div>
        )}
      </div>
    </form>
  )
}

// Componente de card de tempo atual
function CurrentWeatherCard({ data, gradient }: { data: CurrentWeather; gradient: string }) {
  return (
    <div className="w-full max-w-md">
      <div className={`bg-gradient-to-br ${gradient} rounded-3xl p-8 text-white shadow-2xl`}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-6xl font-light">{Math.round(data.temperature)}°</p>
            <p className="text-xl font-medium mt-1">{data.weatherCondition}</p>
          </div>
          <WeatherIcon code={data.weatherCode} className="w-20 h-20 text-white/90" />
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3">
            <Wind className="w-5 h-5 text-white/80" />
            <div>
              <p className="text-xs text-white/60">Vento</p>
              <p className="text-sm font-medium">{data.windSpeed} km/h</p>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3">
            <Sun className="w-5 h-5 text-white/80" />
            <div>
              <p className="text-xs text-white/60">Índice UV</p>
              <p className="text-sm font-medium">{data.uvIndex}</p>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3">
            <Thermometer className="w-5 h-5 text-white/80" />
            <div>
              <p className="text-xs text-white/60">Sensação</p>
              <p className="text-sm font-medium">{Math.round(data.feelsLike)}°</p>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3">
            <Droplets className="w-5 h-5 text-white/80" />
            <div>
              <p className="text-xs text-white/60">Umidade</p>
              <p className="text-sm font-medium">{data.humidity}%</p>
            </div>
          </div>
        </div>
        
        {data.precipitationProbability > 0 && (
          <div className="mt-4 bg-white/10 backdrop-blur-sm rounded-xl p-3 flex items-center gap-3">
            <CloudRain className="w-5 h-5 text-white/80" />
            <div>
              <p className="text-xs text-white/60">Chance de chuva</p>
              <p className="text-sm font-medium">{data.precipitationProbability}%</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Componente de previsão de 7 dias
function DailyForecast({ 
  daily, 
  currentTemp 
}: { 
  daily: DailyForecast[]
  currentTemp: number 
}) {
  // Calcular range de temperaturas para o gráfico
  const allTemps = daily.flatMap(d => [d.minTemp, d.maxTemp])
  const minTemp = Math.min(...allTemps, currentTemp)
  const maxTemp = Math.max(...allTemps, currentTemp)
  const tempRange = maxTemp - minTemp || 1

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    if (date.toDateString() === today.toDateString()) {
      return 'Hoje'
    }
    if (date.toDateString() === tomorrow.toDateString()) {
      return 'Amanhã'
    }
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' })
  }

  return (
    <div className="w-full max-w-md bg-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/20">
      <h3 className="text-white/80 text-sm font-semibold uppercase tracking-wider mb-4">
        Previsão de 7 dias
      </h3>
      
      <div className="space-y-4">
        {daily.map((day, index) => {
          const leftPercent = ((day.minTemp - minTemp) / tempRange) * 100
          const widthPercent = ((day.maxTemp - day.minTemp) / tempRange) * 60
          
          return (
            <div key={day.date} className="flex items-center gap-3">
              <span className="text-white/80 text-sm w-14 flex-shrink-0">
                {formatDate(day.date)}
              </span>
              
              <div className="w-8 flex-shrink-0 flex justify-center">
                <WeatherIcon code={day.weatherCode} className="w-5 h-5 text-white/90" />
              </div>
              
              <span className="text-white/60 text-sm w-8 text-right">
                {Math.round(day.minTemp)}°
              </span>
              
              <div className="flex-1 h-6 relative">
                <div 
                  className="absolute h-2 rounded-full bg-gradient-to-r from-blue-400 via-green-400 to-orange-400 top-2"
                  style={{ 
                    left: `${20 + leftPercent * 0.6}%`, 
                    width: `${Math.max(widthPercent, 8)}%` 
                  }}
                />
              </div>
              
              <span className="text-white text-sm w-8 text-right">
                {Math.round(day.maxTemp)}°
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Componente de erro
function ErrorMessage({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="w-full max-w-md bg-red-500/20 backdrop-blur-xl rounded-2xl p-6 border border-red-400/30">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-6 h-6 text-red-300 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-white font-medium">{message}</p>
          <button 
            onClick={onRetry}
            className="mt-3 text-sm text-red-300 hover:text-white transition-colors underline"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    </div>
  )
}

// Componente de geolocalização
function GeolocationButton({ onLocate }: { onLocate: () => void }) {
  return (
    <button
      onClick={onLocate}
      className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-white/80 hover:text-white transition-all border border-white/20"
    >
      <MapPin className="w-4 h-4" />
      <span className="text-sm">Usar minha localização</span>
    </button>
  )
}

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [searchStatus, setSearchStatus] = useState<SearchStatus>('idle')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastQuery, setLastQuery] = useState<string>('')

  // Verificar status da API
  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        const response = await fetch('http://localhost:3000/health')
        if (response.ok) {
          setApiStatus('online')
        } else {
          setApiStatus('offline')
        }
      } catch {
        setApiStatus('offline')
      }
    }

    checkApiStatus()
    const interval = setInterval(checkApiStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  // Buscar clima por cidade
  const searchWeather = useCallback(async (city: string) => {
    setSearchStatus('loading')
    setError(null)
    setLastQuery(city)

    try {
      const response = await fetch(`http://localhost:3000/weather?city=${encodeURIComponent(city)}`)
      
      if (!response.ok) {
        const data = await response.json()
        if (response.status === 404) {
          throw new Error('Cidade não encontrada. Verifique o nome e tente novamente.')
        }
        if (response.status === 400) {
          throw new Error(data.error || 'Nome de cidade inválido.')
        }
        throw new Error('Erro ao buscar dados do clima. Tente novamente.')
      }

      const data: WeatherData = await response.json()
      setWeather(data)
      setSearchStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
      setSearchStatus('error')
      setWeather(null)
    }
  }, [])

  // Usar geolocalização
  const useGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocalização não suportada pelo navegador')
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords
        
        try {
          setSearchStatus('loading')
          setError(null)
          
          // Usar geocoding reverso da Open-Meteo para obter nome da cidade
          const geoUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=pt`
          const geoResponse = await fetch(geoUrl)
          const geoData = await geoResponse.json()
          
          const cityName = geoData.city || geoData.locality || geoData.principalSubdivision
          
          if (cityName) {
            await searchWeather(cityName)
          } else {
            throw new Error('Não foi possível identificar sua cidade')
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Erro ao obter localização')
          setSearchStatus('error')
        }
      },
      () => {
        setError('Permissão de localização negada ou não disponível')
      }
    )
  }, [searchWeather])

  // Determinar gradiente de fundo
  const getBackgroundGradient = () => {
    if (!weather) {
      return 'from-blue-500 via-blue-600 to-indigo-700'
    }
    return getWeatherGradient(weather.current.weatherCode, weather.current.isDay)
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br ${getBackgroundGradient()} transition-all duration-1000`}>
      <div className="container mx-auto px-4 py-8 min-h-screen flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold text-white">Clima</h1>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-full">
            <div className={`w-2 h-2 rounded-full ${
              apiStatus === 'online' ? 'bg-green-400' : 
              apiStatus === 'offline' ? 'bg-red-400' : 'bg-yellow-400'
            } animate-pulse`} />
            <span className="text-xs text-white/70">
              API {apiStatus === 'online' ? 'Online' : apiStatus === 'offline' ? 'Offline' : '...'}
            </span>
          </div>
        </header>

        {/* Conteúdo principal */}
        <main className="flex-1 flex flex-col items-center gap-6">
          {/* Barra de busca */}
          <SearchBar onSearch={searchWeather} status={searchStatus} />
          
          {/* Botão de geolocalização */}
          {!weather && searchStatus !== 'loading' && (
            <GeolocationButton onLocate={useGeolocation} />
          )}

          {/* Mensagem de erro */}
          {error && (
            <ErrorMessage 
              message={error} 
              onRetry={() => lastQuery && searchWeather(lastQuery)} 
            />
          )}

          {/* Dados do clima */}
          {weather && (
            <>
              {/* Info da cidade */}
              <div className="text-center text-white">
                <h2 className="text-3xl font-semibold">{weather.city.name}</h2>
                {weather.city.country && (
                  <p className="text-white/70 mt-1">
                    {weather.city.country}{weather.city.region ? `, ${weather.city.region}` : ''}
                  </p>
                )}
              </div>

              {/* Card do clima atual */}
              <CurrentWeatherCard 
                data={weather.current} 
                gradient={getWeatherGradient(weather.current.weatherCode, weather.current.isDay)}
              />

              {/* Previsão de 7 dias */}
              <DailyForecast 
                daily={weather.daily} 
                currentTemp={weather.current.temperature}
              />
            </>
          )}

          {/* Estado inicial */}
          {!weather && searchStatus === 'idle' && (
            <div className="text-center text-white/50 mt-12">
              <Cloud className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Digite uma cidade para ver o clima</p>
              <p className="text-sm mt-2">ou use sua localização atual</p>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="text-white/40 text-xs">
            Dados fornecidos por Open-Meteo
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
