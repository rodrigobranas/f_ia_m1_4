import { WeatherError, WeatherResponse } from "../types";

const API_BASE_URL = "http://localhost:3000";

const buildError = (status: number): WeatherError => {
  if (status === 400) return { code: "invalid", message: "Informe uma cidade válida." };
  if (status === 404) return { code: "not_found", message: "Cidade não encontrada." };
  if (status === 502)
    return { code: "provider", message: "Serviço de clima indisponível no momento." };
  return { code: "unknown", message: "Não foi possível carregar o clima." };
};

const fetchWeather = async (params: URLSearchParams): Promise<WeatherResponse> => {
  const url = new URL("/weather", API_BASE_URL);
  params.forEach((value, key) => url.searchParams.set(key, value));

  let response: Response;
  try {
    response = await fetch(url.toString());
  } catch {
    const err: WeatherError = {
      code: "network",
      message: "Falha de conexão com o servidor.",
    };
    throw err;
  }

  if (!response.ok) {
    throw buildError(response.status);
  }

  return (await response.json()) as WeatherResponse;
};

export const fetchWeatherByCity = (city: string): Promise<WeatherResponse> =>
  fetchWeather(new URLSearchParams({ city }));

export const fetchWeatherByCoordinates = (
  latitude: number,
  longitude: number
): Promise<WeatherResponse> =>
  fetchWeather(
    new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
    })
  );
