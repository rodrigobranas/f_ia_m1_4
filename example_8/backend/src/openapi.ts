export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Weather Panel API',
    version: '1.0.0',
  },
  paths: {
    '/health': {
      get: {
        summary: 'Checks API health',
        responses: {
          '200': {
            description: 'API is healthy',
          },
        },
      },
    },
    '/weather/current': {
      get: {
        summary: 'Gets current weather by city',
        parameters: [
          {
            name: 'city',
            in: 'query',
            required: true,
            schema: {
              type: 'string',
              minLength: 2,
            },
          },
        ],
        responses: {
          '200': {
            description: 'Current weather for the resolved location',
          },
          '400': {
            description: 'Invalid city query',
          },
          '404': {
            description: 'City not found',
          },
          '502': {
            description: 'Weather provider error',
          },
        },
      },
    },
  },
};
