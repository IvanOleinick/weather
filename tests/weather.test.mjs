import assert from 'node:assert/strict'
import { test } from 'node:test'
import { configureStore } from '@reduxjs/toolkit'
import { weatherApi } from '../src/features/api/weatherApi.ts'

const location = {
    results: [{
        name: 'Tel Aviv', country: 'Israel', country_code: 'IL',
        latitude: 32.08, longitude: 34.78, timezone: 'Asia/Jerusalem',
    }],
}
const forecast = {
    timezone: 'Asia/Jerusalem',
    current: {
        time: '2025-07-21T08:15', temperature_2m: 26.4,
        pressure_msl: 1010, wind_speed_10m: 8.6, relative_humidity_2m: 73,
    },
    daily: { time: ['2025-07-21'], sunset: ['2025-07-21T19:46'], daylight_duration: [50400] },
}

function setup(t, ...replies) {
    const store = configureStore({
        reducer: { [weatherApi.reducerPath]: weatherApi.reducer },
        middleware: defaults => defaults().concat(weatherApi.middleware),
    })
    t.after(() => store.dispatch(weatherApi.util.resetApiState()))

    const requests = []
    t.mock.method(globalThis, 'fetch', async request => {
        requests.push(new URL(request.url))
        const reply = replies.shift()
        if (reply instanceof Error) throw reply
        return reply instanceof Response ? reply : Response.json(reply)
    })

    async function search(city = 'tel aviv') {
        const subscription = store.dispatch(weatherApi.endpoints.getWeatherByCity.initiate(city))
        try {
            return await subscription
        } finally {
            subscription.unsubscribe()
        }
    }
    return { requests, search }
}

test('the full city name stays in one query parameter', async t => {
    const { requests, search } = setup(t, { results: [] })
    const name = 'são tomé & príncipe #1'
    await search(name)
    assert.equal(requests[0].searchParams.get('name'), name)
    assert.equal(requests[0].hash, '')
})

test('forecast uses the matched coordinates and keeps city-local clock times', async t => {
    const { requests, search } = setup(t, location, forecast)
    const { data } = await search()
    const params = requests[1].searchParams
    assert.equal(params.get('latitude'), '32.08')
    assert.equal(params.get('longitude'), '34.78')
    assert.equal(params.get('timezone'), 'auto')
    assert.ok(params.get('daily').split(',').includes('sunset'))
    assert.deepEqual(data, {
        city: 'Tel Aviv', country: 'Israel', temp: 26.4, pressure: 1010,
        wind: 8.6, humidity: 73, time: '08:15', sunset: '19:46',
    })
})

test('a missing sunset does not hide the current conditions', async t => {
    const { search } = setup(t, location, {
        ...forecast, daily: { ...forecast.daily, sunset: [null] },
    })
    const { data } = await search()
    assert.equal(data.sunset, null)
    assert.equal(data.temp, 26.4)
})

test('polar night does not display the midnight placeholder as a sunset', async t => {
    const { search } = setup(t, location, {
        ...forecast, daily: { ...forecast.daily, sunset: ['2025-07-21T00:00'], daylight_duration: [0] },
    })
    assert.equal((await search()).data.sunset, null)
})

test('returning to a cached city reuses both requests after unsubscribe', async t => {
    const { requests, search } = setup(t, location, forecast)
    const first = await search()
    assert.ok(first.isSuccess)
    const second = await search()
    assert.equal(second.requestId, first.requestId)
    assert.deepEqual(second.data, first.data)
    assert.equal(requests.length, 2)
})

test('an unmatched city stops before requesting a forecast', async t => {
    const { requests, search } = setup(t, { generationtime_ms: 0.2 })
    const { error } = await search('unknown city')
    assert.equal(error.status, 'CUSTOM_ERROR')
    assert.equal(error.error, 'NOT_FOUND')
    assert.equal(requests.length, 1)
})

test('a malformed forecast is reported as invalid data', async t => {
    const { search } = setup(t, location, {
        ...forecast, current: { ...forecast.current, temperature_2m: null },
    })
    const { error } = await search()
    assert.equal(error.status, 'CUSTOM_ERROR')
    assert.equal(error.error, 'INVALID_DATA')
})

test('a forecast rate limit preserves the HTTP status', async t => {
    const { search } = setup(t, location, Response.json({ error: true }, { status: 429 }))
    assert.equal((await search()).error.status, 429)
})

test('a network failure stays distinct from an unmatched city', async t => {
    const { search } = setup(t, new TypeError('offline'))
    assert.equal((await search()).error.status, 'FETCH_ERROR')
})

test('blank input never sends a request', async t => {
    const { requests, search } = setup(t)
    await search('   ')
    assert.equal(requests.length, 0)
})

test('zero temperatures and zero wind are valid readings', async t => {
    const { search } = setup(t, location, {
        ...forecast, current: { ...forecast.current, temperature_2m: 0, wind_speed_10m: 0 },
    })
    const { data } = await search()
    assert.equal(data.temp, 0)
    assert.equal(data.wind, 0)
})

test('malformed coordinates stop the forecast request', async t => {
    const { requests, search } = setup(t, { results: [{ name: 'London', latitude: null, longitude: 0 }] })
    assert.equal((await search()).error.error, 'INVALID_DATA')
    assert.equal(requests.length, 1)
})
