
const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const searchButton = document.getElementById('search-btn');
const locationButton = document.getElementById('location-btn');
const statusMessage = document.getElementById('status-message');
const weatherContent = document.getElementById('weather-content');

const celsiusButton = document.getElementById('celsius-btn');
const fahrenheitButton = document.getElementById('fahrenheit-btn');

let currentWeatherData = null;
let temperatureUnit = 'C';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const weatherConditions = {
  0: { description: 'Clear sky', icon: '☀️', night: '🌙' },
  1: { description: 'Mainly clear', icon: '🌤️', night: '🌙' },
  2: { description: 'Partly cloudy', icon: '⛅', night: '☁️' },
  3: { description: 'Overcast', icon: '☁️', night: '☁️' },
  45: { description: 'Foggy', icon: '🌫️', night: '🌫️' },
  48: { description: 'Depositing rime fog', icon: '🌫️', night: '🌫️' },
  51: { description: 'Light drizzle', icon: '🌦️', night: '🌧️' },
  53: { description: 'Moderate drizzle', icon: '🌦️', night: '🌧️' },
  55: { description: 'Dense drizzle', icon: '🌧️', night: '🌧️' },
  56: { description: 'Light freezing drizzle', icon: '🌧️', night: '🌧️' },
  57: { description: 'Dense freezing drizzle', icon: '🌧️', night: '🌧️' },
  61: { description: 'Slight rain', icon: '🌦️', night: '🌧️' },
  63: { description: 'Moderate rain', icon: '🌧️', night: '🌧️' },
  65: { description: 'Heavy rain', icon: '🌧️', night: '🌧️' },
  66: { description: 'Light freezing rain', icon: '🌧️', night: '🌧️' },
  67: { description: 'Heavy freezing rain', icon: '🌧️', night: '🌧️' },
  71: { description: 'Slight snowfall', icon: '🌨️', night: '🌨️' },
  73: { description: 'Moderate snowfall', icon: '🌨️', night: '🌨️' },
  75: { description: 'Heavy snowfall', icon: '❄️', night: '❄️' },
  77: { description: 'Snow grains', icon: '❄️', night: '❄️' },
  80: { description: 'Slight rain showers', icon: '🌦️', night: '🌧️' },
  81: { description: 'Moderate rain showers', icon: '🌧️', night: '🌧️' },
  82: { description: 'Violent rain showers', icon: '⛈️', night: '⛈️' },
  85: { description: 'Slight snow showers', icon: '🌨️', night: '🌨️' },
  86: { description: 'Heavy snow showers', icon: '❄️', night: '❄️' },
  95: { description: 'Thunderstorm', icon: '⛈️', night: '⛈️' },
  96: { description: 'Thunderstorm with hail', icon: '⛈️', night: '⛈️' },
  99: { description: 'Thunderstorm with heavy hail', icon: '⛈️', night: '⛈️' }
};

// Display loading and error messages.
function setStatus(message, type = 'normal') {
  statusMessage.textContent = message;
  statusMessage.className = 'status-message';

  if (type === 'error') {
    statusMessage.classList.add('error');
  }
}

// Convert Celsius to Fahrenheit when needed.
function convertTemperature(value) {
  if (temperatureUnit === 'F') {
    return (value * 9 / 5) + 32;
  }

  return value;
}

// Format temperature with its selected unit.
function formatTemperature(value) {
  return `${Math.round(convertTemperature(value))}°${temperatureUnit}`;
}

// Get a weather condition from its WMO code.
function getWeatherCondition(code, isDay = true) {
  const condition = weatherConditions[code] || {
    description: 'Unknown conditions',
    icon: '🌤️',
    night: '🌙'
  };

  return {
    description: condition.description,
    icon: isDay ? condition.icon : condition.night
  };
}

// Search for a city and obtain its coordinates.
async function searchCity(cityName) {
  const url = new URL(GEOCODING_URL);

  url.search = new URLSearchParams({
    name: cityName,
    count: 5,
    language: 'en',
    format: 'json'
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Unable to search for this city. Please try again.');
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error('City not found. Check the spelling and try again.');
  }

  // Use the first matching result.
  return data.results[0];
}

// Request weather data using latitude and longitude.
async function fetchWeather(latitude, longitude) {
  const url = new URL(WEATHER_URL);

  url.search = new URLSearchParams({
    latitude,
    longitude,
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'wind_speed_10m'
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min'
    ].join(','),
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    timezone: 'auto',
    forecast_days: 5
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Unable to retrieve weather information.');
  }

  const data = await response.json();

  if (!data.current || !data.daily) {
    throw new Error('Weather data is incomplete. Please try again.');
  }

  return data;
}

// Format a date for the forecast.
function formatDay(dateString, index) {
  if (index === 0) {
    return 'Today';
  }

  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString('en-US', {
    weekday: 'short'
  });
}

// Display current weather and forecast.
function displayWeather(data, locationName) {
  currentWeatherData = {
    data,
    locationName
  };

  const current = data.current;
  const condition = getWeatherCondition(
    current.weather_code,
    current.is_day === 1
  );

  document.getElementById('location-name').textContent = locationName;

  document.getElementById('current-date').textContent =
    new Date(current.time).toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });

  document.getElementById('temperature').textContent =
    Math.round(convertTemperature(current.temperature_2m));

  document.getElementById('temperature-unit').textContent =
    `°${temperatureUnit}`;

  document.getElementById('weather-description').textContent =
    condition.description;

  document.getElementById('weather-icon').textContent =
    condition.icon;

  document.getElementById('feels-like').textContent =
    formatTemperature(current.apparent_temperature);

  document.getElementById('feels-detail').textContent =
    formatTemperature(current.apparent_temperature);

  document.getElementById('humidity').textContent =
    `${current.relative_humidity_2m}%`;

  document.getElementById('wind-speed').textContent =
    `${Math.round(current.wind_speed_10m)} km/h`;

  document.getElementById('precipitation').textContent =
    `${current.precipitation} mm`;

  displayForecast(data.daily);

  weatherContent.hidden = false;
  setStatus(`Weather updated for ${locationName}.`);
}

// Display the five-day forecast.
function displayForecast(daily) {
  const forecastContainer =
    document.getElementById('forecast-container');

  forecastContainer.innerHTML = '';

  daily.time.forEach((date, index) => {
    const condition = getWeatherCondition(
      daily.weather_code[index]
    );

    const forecastCard = document.createElement('article');
    forecastCard.className = 'forecast-card';

    const day = document.createElement('p');
    day.className = 'forecast-day';
    day.textContent = formatDay(date, index);

    const icon = document.createElement('span');
    icon.className = 'forecast-icon';
    icon.textContent = condition.icon;
    icon.setAttribute('aria-hidden', 'true');

    const description = document.createElement('p');
    description.className = 'forecast-description';
    description.textContent = condition.description;

    const temperatures = document.createElement('div');
    temperatures.className = 'forecast-temperatures';

    const high = document.createElement('span');
    high.textContent = formatTemperature(
      daily.temperature_2m_max[index]
    );

    const low = document.createElement('span');
    low.className = 'forecast-low';
    low.textContent = formatTemperature(
      daily.temperature_2m_min[index]
    );

    temperatures.append(high, low);
    forecastCard.append(day, icon, description, temperatures);
    forecastContainer.appendChild(forecastCard);
  });
}

// Search and display a city's weather.
async function loadCityWeather(cityName) {
  const trimmedCity = cityName.trim();

  if (!trimmedCity) {
    setStatus('Please enter a city name.', 'error');
    return;
  }

  setLoading(true);
  setStatus(`Searching weather for ${trimmedCity}...`);

  try {
    const location = await searchCity(trimmedCity);

    const weather = await fetchWeather(
      location.latitude,
      location.longitude
    );

    const locationParts = [
      location.name,
      location.admin1,
      location.country
    ].filter((part, index, array) =>
      part && array.indexOf(part) === index
    );

    const locationName = locationParts.join(', ');

    displayWeather(weather, locationName);
  } catch (error) {
    setStatus(error.message || 'Something went wrong.', 'error');
  } finally {
    setLoading(false);
  }
}

// Load weather using the user's coordinates.
async function loadLocationWeather(latitude, longitude) {
  setLoading(true);
  setStatus('Getting weather for your location...');

  try {
    const weather = await fetchWeather(latitude, longitude);

    displayWeather(weather, 'Your Current Location');
  } catch (error) {
    setStatus(error.message || 'Unable to get your local weather.', 'error');
  } finally {
    setLoading(false);
  }
}

// Control loading states.
function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  locationButton.disabled = isLoading;

  searchButton.textContent = isLoading ? 'Loading...' : 'Search';
}

// Search form event.
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadCityWeather(cityInput.value);
});

// Geolocation event.
locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('Geolocation is not supported by this browser.', 'error');
    return;
  }

  setStatus('Requesting your location...');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      loadLocationWeather(
        position.coords.latitude,
        position.coords.longitude
      );
    },
    (error) => {
      let message = 'Unable to access your location.';

      if (error.code === error.PERMISSION_DENIED) {
        message = 'Location permission was denied. You can search for a city instead.';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        message = 'Your location is currently unavailable.';
      } else if (error.code === error.TIMEOUT) {
        message = 'Location request timed out. Please try again.';
      }

      setStatus(message, 'error');
    },
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000
    }
  );
});

// Temperature unit buttons.
celsiusButton.addEventListener('click', () => {
  temperatureUnit = 'C';

  celsiusButton.classList.add('active');
  fahrenheitButton.classList.remove('active');

  if (currentWeatherData) {
    displayWeather(
      currentWeatherData.data,
      currentWeatherData.locationName
    );
  }
});

fahrenheitButton.addEventListener('click', () => {
  temperatureUnit = 'F';

  fahrenheitButton.classList.add('active');
  celsiusButton.classList.remove('active');

  if (currentWeatherData) {
    displayWeather(
      currentWeatherData.data,
      currentWeatherData.locationName
    );
  }
});

// Load an initial city when the application opens.
loadCityWeather('Kathmandu');
