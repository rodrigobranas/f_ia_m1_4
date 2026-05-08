import { z } from 'zod';

export const citySearchQuerySchema = z.object({
  q: z
    .string({ required_error: 'q é obrigatório' })
    .min(1, 'q é obrigatório')
    .max(64, 'q deve ter no máximo 64 caracteres'),
  limit: z.coerce
    .number()
    .int('limit deve ser inteiro')
    .min(1, 'limit deve ser ≥ 1')
    .max(10, 'limit deve ser ≤ 10')
    .optional()
    .default(5),
});

export const weatherQuerySchema = z.object({
  lat: z.coerce
    .number({ required_error: 'lat é obrigatório', invalid_type_error: 'lat deve ser numérico' })
    .min(-90, 'lat deve ser ≥ -90')
    .max(90, 'lat deve ser ≤ 90'),
  lon: z.coerce
    .number({ required_error: 'lon é obrigatório', invalid_type_error: 'lon deve ser numérico' })
    .min(-180, 'lon deve ser ≥ -180')
    .max(180, 'lon deve ser ≤ 180'),
  city: z.string().max(120, 'city deve ter no máximo 120 caracteres').optional(),
});

export type CitySearchQuery = z.infer<typeof citySearchQuerySchema>;
export type WeatherQuery = z.infer<typeof weatherQuerySchema>;

export const MIN_QUERY_LENGTH = 2;
