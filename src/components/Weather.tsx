import type {WeatherInfo} from '../utils/types';

function errorMessage(error: unknown) {
    if (error && typeof error === 'object' && 'status' in error) {
        switch (error.status) {
            case 'CUSTOM_ERROR':
                if ('error' in error && error.error === 'NOT_FOUND') {
                    return 'City not found. Check the spelling or add a country.';
                }
                return 'The weather service returned incomplete data.';
            case 'FETCH_ERROR':
                return 'Could not connect. Check your internet connection.';
            case 'TIMEOUT_ERROR':
                return 'The weather service took too long to respond.';
            case 429:
                return 'Too many requests. Please wait a minute before trying again.';
        }
    }
    return 'The weather service is temporarily unavailable.';
}

interface WeatherProps {
    data?: WeatherInfo;
    error: unknown;
    loading: boolean;
    onRetry: () => void;
}

export default function Weather({data, error, loading, onRetry}: WeatherProps) {
    return <>
        {loading && <p role="status">{data ? 'Updating conditions…' : 'Loading weather…'}</p>}
        {!!error && !loading && (
            <div className="notice">
                <p role="alert">{data && 'Showing the last available reading. '}{errorMessage(error)}</p>
                <button type="button" onClick={onRetry}>Try again</button>
            </div>
        )}
        {data && (
            <dl className="metrics">
                <div><dt>Humidity</dt><dd>{data.humidity}%</dd></div>
                <div><dt>Wind speed</dt><dd>{data.wind} km/h</dd></div>
                <div><dt>Pressure</dt><dd>{data.pressure} hPa</dd></div>
                <div><dt>Local sunset</dt><dd>{data.sunset ?? 'Unavailable'}</dd></div>
            </dl>
        )}
    </>;
}
