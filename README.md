# City Weather

Search for a city to see temperature, humidity, wind speed, sea-level pressure and local sunset time. The page shows the time of the reading in the selected city, even when the browser is in another time zone.

![Desktop search results for Tel Aviv with the local sunset time](docs/images/tel-aviv.jpg)

[View the mobile layout for New York](docs/images/new-york-mobile.jpg)

## My contribution

I built this React and TypeScript project while learning Redux Toolkit and RTK Query. I moved the weather requests into RTK Query and set up automatic updates when the tab regains focus. With AI assistance, I switched to a keyless weather service, added a responsive layout, separated connection errors from empty search results, and added regression tests.

## Run locally

Use Node.js 22.20 and npm. From the project root, run these commands.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Select **Tel Aviv** or type a city and press **Enter**. Live weather requires an internet connection. No account, API key or environment file is needed.

## How a search works

1. The [search form](src/components/Form.tsx) submits a name. The [city slice](src/features/city/citySlice.ts) normalizes spacing and case so equivalent searches share a cache entry. Blank and single-character submissions stay on the page without a network request.
2. The [RTK Query endpoint](src/features/api/weatherApi.ts) looks up the first matching place and requests weather for its coordinates. The forecast includes local times through `timezone=auto`. A missing sunset or polar day or night displays as **Unavailable**.
3. The [search view](src/components/Data.tsx) uses the result for the active city. A slower response for an earlier search cannot overwrite the new city. If a background refresh fails, the [results panel](src/components/Weather.tsx) keeps the previous reading, shows a warning and offers a retry.

RTK Query retains an unused result for five minutes. The active city refreshes every 15 minutes while the tab is focused and when the browser regains focus or reconnects.

## Verify the app

```sh
npm test
npm run build
npm run lint
```

The [automated tests](tests/weather.test.mjs) use Node's test runner, the real Redux store middleware and simulated HTTP responses. They cover query encoding, cache reuse, local time, polar night, missing values, network errors and rate limits.

To check caching in a browser, open the Network panel and search for **Tokyo**, **New York**, then **Tokyo** again within five minutes. The second Tokyo search should reuse the cached result. Switch tabs and return to see a fresh lookup. To check error recovery, go offline, search for a new city and reconnect.

## Data and limits

The app uses the first match from [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api). For ambiguous names, include the country, for example `Paris, France`. The city name and coordinates go directly to the service. The app does not request your device location.

Weather data from [Open-Meteo](https://open-meteo.com/en/docs), location data from [GeoNames](https://www.geonames.org/). The interface formats local times and units for display. See [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and the [Open-Meteo free API terms](https://open-meteo.com/en/terms) for attribution, non-commercial use and rate limits.
