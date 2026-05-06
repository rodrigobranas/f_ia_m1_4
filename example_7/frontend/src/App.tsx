import { useState } from 'react'
import { WeatherApiError, fetchWeatherReport } from './features/weather/api'
import type { WeatherReport } from './features/weather/types'
import { SearchPanel, WeatherDashboard, WeatherShell } from './features/weather/weather-ui'

const DEFAULT_CITY = 'Sao Paulo'

type RequestState = 'idle' | 'loading' | 'success' | 'error'

function App() {
  const [city, setCity] = useState(DEFAULT_CITY)
  const [requestState, setRequestState] = useState<RequestState>('idle')
  const [weatherReport, setWeatherReport] = useState<WeatherReport | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSearch = async () => {
    const normalizedCity = city.trim()

    if (normalizedCity.length < 2) {
      setRequestState('error')
      setErrorMessage('Informe uma cidade com pelo menos 2 caracteres.')
      return
    }

    setRequestState('loading')
    setErrorMessage(null)

    try {
      const report = await fetchWeatherReport(normalizedCity)
      setWeatherReport(report)
      setRequestState('success')
    } catch (error) {
      setRequestState('error')
      setErrorMessage(
        error instanceof WeatherApiError
          ? error.message
          : 'Nao foi possivel conectar ao backend local.',
      )
    }
  }

  return (
    <WeatherShell>
      <SearchPanel
        city={city}
        isLoading={requestState === 'loading'}
        errorMessage={errorMessage}
        onCityChange={setCity}
        onSubmit={handleSearch}
      />
      <WeatherDashboard report={weatherReport} isLoading={requestState === 'loading'} />
    </WeatherShell>
  )
}

export default App
