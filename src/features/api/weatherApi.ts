import {createApi, fetchBaseQuery} from '@reduxjs/toolkit/query/react';
import {FORECAST_URL, SEARCH_URL} from '../../utils/constants.ts';
import type {WeatherInfo} from '../../utils/types';

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

// Open-Meteo has already converted these times to the city's wall clock.
function localTime(value: unknown) {
    return typeof value === 'string'
        ? /^\d{4}-\d{2}-\d{2}T((?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value)?.[1]
        : undefined;
}

function parseConditions(data: unknown) {
    if (!isObject(data) || !isObject(data.current) || !isObject(data.daily)) return;
    const {temperature_2m: temp, pressure_msl: pressure, wind_speed_10m: wind,
        relative_humidity_2m: humidity} = data.current;
    const time = localTime(data.current.time);
    const {sunset, daylight_duration: daylight} = data.daily;
    if (!isNumber(temp) || !isNumber(pressure) || !isNumber(wind) || !isNumber(humidity) ||
        !time || !Array.isArray(sunset)) return;

    // Polar night and midnight sun can both have a midnight placeholder.
    const seconds = Array.isArray(daylight) ? daylight[0] : undefined;
    const noSunset = seconds === 0 || seconds === 86400 || sunset[0] === null;
    const sunsetTime = noSunset ? null : localTime(sunset[0]);
    if (sunsetTime === undefined) return;
    return {temp, pressure, wind, humidity, time, sunset: sunsetTime};
}

function failure(error: 'INVALID_DATA' | 'NOT_FOUND') {
    return {error: {status: 'CUSTOM_ERROR' as const, error}};
}

export const weatherApi = createApi({
    reducerPath: 'weatherApi',
    baseQuery: fetchBaseQuery({timeout: 12000}),
    refetchOnFocus: true,
    refetchOnReconnect: true,
    keepUnusedDataFor: 300,
    endpoints: builder => ({
        getWeatherByCity: builder.query<WeatherInfo, string>({
            async queryFn(city, _api, _options, request) {
                const name = city.trim();
                if (name.length < 2) return failure('NOT_FOUND');
                const locations = await request({
                    url: SEARCH_URL,
                    params: {name, count: 1, language: 'en', format: 'json'},
                });
                if (locations.error) return {error: locations.error};
                if (!isObject(locations.data)) return failure('INVALID_DATA');
                const {results} = locations.data;
                // The search API omits results entirely when there are no matches.
                if (results === undefined || (Array.isArray(results) && !results.length)) {
                    return failure('NOT_FOUND');
                }
                if (!Array.isArray(results) || !isObject(results[0])) return failure('INVALID_DATA');
                const {latitude, longitude, name: cityName, country} = results[0];
                if (typeof cityName !== 'string' || !cityName.trim() ||
                    !isNumber(latitude) || !isNumber(longitude)) {
                    return failure('INVALID_DATA');
                }

                const forecast = await request({
                    url: FORECAST_URL,
                    params: {
                        latitude, longitude,
                        current: 'temperature_2m,pressure_msl,wind_speed_10m,relative_humidity_2m',
                        daily: 'sunset,daylight_duration',
                        timezone: 'auto',
                        forecast_days: 1,
                    },
                });
                if (forecast.error) return {error: forecast.error};
                const conditions = parseConditions(forecast.data);
                if (!conditions) return failure('INVALID_DATA');
                return {data: {
                    city: cityName,
                    country: typeof country === 'string' ? country : '',
                    ...conditions,
                }};
            },
        }),
    }),
});

export const {useGetWeatherByCityQuery} = weatherApi;
