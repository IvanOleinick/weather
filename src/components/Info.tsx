import type {WeatherInfo} from '../utils/types';

export default function Info({data}: {data?: WeatherInfo}) {
    return (
        <header className="landscape">
            <h1>
                <svg width="28" height="28" viewBox="0 0 24 24" stroke="currentColor"
                    strokeWidth="1.7" strokeLinecap="round" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="4.5"/>
                    <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>
                </svg>
                City weather
            </h1>
            <div aria-live="polite">
                {data ? <>
                    <p className="place">{[data.city, data.country].filter(Boolean).join(', ')}</p>
                    <p className="temperature">{data.temp}<span>°C</span></p>
                    <p>Conditions at {data.time} local time</p>
                </> : <p className="intro">Current conditions and local sunset times</p>}
            </div>
        </header>
    );
}
