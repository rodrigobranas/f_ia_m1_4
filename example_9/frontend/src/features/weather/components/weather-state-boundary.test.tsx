import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { WeatherStateBoundary } from './weather-state-boundary';

describe('WeatherStateBoundary', () => {
  it('renders empty state when no selection', () => {
    render(
      <WeatherStateBoundary
        status="idle"
        error={null}
        hasSelection={false}
        onRetry={() => undefined}
      >
        <p>child</p>
      </WeatherStateBoundary>,
    );
    expect(screen.getByText(/comece buscando uma cidade/i)).toBeInTheDocument();
  });

  it('renders loading state with status role', () => {
    render(
      <WeatherStateBoundary
        status="loading"
        error={null}
        hasSelection
        onRetry={() => undefined}
      >
        <p>child</p>
      </WeatherStateBoundary>,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/carregando clima/i)).toBeInTheDocument();
  });

  it('renders error state with retry button', () => {
    const onRetry = vi.fn();
    render(
      <WeatherStateBoundary
        status="error"
        error="Provedor indisponível"
        hasSelection
        onRetry={onRetry}
      >
        <p>child</p>
      </WeatherStateBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Provedor indisponível')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders children on success', () => {
    render(
      <WeatherStateBoundary
        status="success"
        error={null}
        hasSelection
        onRetry={() => undefined}
      >
        <p>conteudo</p>
      </WeatherStateBoundary>,
    );
    expect(screen.getByText('conteudo')).toBeInTheDocument();
  });
});
