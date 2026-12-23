import {useState} from 'react';
import {useAppDispatch, useAppSelector} from '../app/hooks.ts';
import {useGetWeatherByCityQuery} from '../features/api/weatherApi.ts';
import {setCity} from '../features/city/citySlice.ts';
import {REFRESH_INTERVAL} from '../utils/constants.ts';
import Form from './Form.tsx';
import Info from './Info.tsx';
import Weather from './Weather.tsx';

export default function Data() {
    const [input, setInput] = useState('');
    const [invalid, setInvalid] = useState(false);
    const dispatch = useAppDispatch();
    const city = useAppSelector(state => state.city);
    const {currentData, error, isFetching, refetch} = useGetWeatherByCityQuery(city, {
        skip: !city,
        pollingInterval: REFRESH_INTERVAL,
        skipPollingIfUnfocused: true,
    });

    function search(value: string) {
        const name = value.trim().replace(/\s+/g, ' ');
        setInput(name);
        setInvalid(name.length < 2);
        if (name.length < 2) return;
        if (city === name.toLowerCase() && error && !isFetching) {
            void refetch();
        } else {
            dispatch(setCity(name));
        }
    }

    return <>
        <Info data={currentData}/>
        <section className="details" aria-label="Weather search">
            <Form value={input} invalid={invalid} onSearch={search} onChange={value => {
                setInput(value);
                setInvalid(false);
            }}/>
            <div aria-live="polite" className="results">
                {!city ? (
                    <div className="examples">
                        <h2>Try a city</h2>
                        {['Tel Aviv', 'Tokyo', 'New York'].map(name =>
                            <button key={name} type="button" onClick={() => search(name)}>
                                {name}<span aria-hidden="true">↗</span>
                            </button>)}
                    </div>
                ) : (
                    <Weather data={currentData} loading={isFetching} error={error}
                        onRetry={() => void refetch()}/>
                )}
            </div>
            <footer>
                Weather by <a href="https://open-meteo.com/">Open-Meteo</a>
                <span aria-hidden="true"> · </span>
                Places by <a href="https://www.geonames.org/">GeoNames</a>
            </footer>
        </section>
    </>;
}
