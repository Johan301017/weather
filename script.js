const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const statusEl = document.getElementById("status");
const card = document.getElementById("weather-card");
const cityNameEl = document.getElementById("city-name");
const descriptionEl = document.getElementById("weather-description");
const temperatureEl = document.getElementById("temperature");
const feelsLikeEl = document.getElementById("feels-like");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const lastUpdatedEl = document.getElementById("last-updated");
const animationContainer = document.getElementById("animation-container");
const errorTemplate = document.getElementById("template-error");

const WEATHER_CODE_MAP = [
  {
    codes: [0],
    label: "Cielo despejado",
    animation: "sunny",
  },
  {
    codes: [1, 2, 3],
    label: "Parcialmente nublado",
    animation: "cloudy",
  },
  {
    codes: [45, 48],
    label: "Niebla / Neblina",
    animation: "foggy",
  },
  {
    codes: [51, 53, 55, 56, 57, 61, 63, 65, 80, 81, 82],
    label: "Lluvia",
    animation: "rainy",
  },
  {
    codes: [66, 67, 71, 73, 75, 77, 85, 86],
    label: "Nieve",
    animation: "snowy",
  },
  {
    codes: [95, 96, 99],
    label: "Tormentas eléctricas",
    animation: "stormy",
  },
];

const WEATHER_DEFAULT = {
  label: "Condiciones variables",
  animation: "cloudy",
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const rawQuery = input.value.trim();

  if (!rawQuery) {
    showError("Por favor ingresa el nombre de una ciudad.");
    return;
  }

  setLoading(true);
  clearStatus();

  try {
    const location = await fetchLocation(rawQuery);
    if (!location) {
      showError("No encontramos esa ciudad. Intenta con otro nombre o país.");
      return;
    }

    const weather = await fetchWeather(location);
    renderWeather(location, weather);
  } catch (error) {
    console.error(error);
    showError("Hubo un problema consultando el clima. Inténtalo de nuevo.");
  } finally {
    setLoading(false);
  }
});

function showError(message) {
  const fragment = errorTemplate.content.cloneNode(true);
  fragment.querySelector(".error").textContent = message;
  statusEl.replaceChildren(fragment);
}

function showStatus(message) {
  statusEl.textContent = message;
}

function clearStatus() {
  statusEl.textContent = "";
}

function setLoading(isLoading) {
  if (isLoading) {
    form.querySelector("button").setAttribute("disabled", "true");
    showStatus("Consultando datos del clima…");
  } else {
    form.querySelector("button").removeAttribute("disabled");
    clearStatus();
  }
}

async function fetchLocation(query) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "es");
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error geocoding: ${response.status}`);
  }

  const data = await response.json();
  if (!data?.results?.length) {
    return null;
  }

  const [first] = data.results;
  return {
    name: first.name,
    country: first.country,
    admin1: first.admin1,
    latitude: first.latitude,
    longitude: first.longitude,
    timezone: first.timezone,
  };
}

async function fetchWeather(location) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", location.latitude);
  url.searchParams.set("longitude", location.longitude);
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code"
  );
  url.searchParams.set("timezone", location.timezone ?? "auto");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Error weather: ${response.status}`);
  }
  const data = await response.json();
  return data.current;
}

function renderWeather(location, current) {
  card.classList.remove("hidden");

  const locationLabel = [location.name, location.admin1, location.country]
    .filter(Boolean)
    .join(", ");
  cityNameEl.textContent = locationLabel;

  const { label, animation } = mapWeatherCode(current.weather_code);
  descriptionEl.textContent = label;

  temperatureEl.textContent = formatTemperature(current.temperature_2m);
  feelsLikeEl.textContent = formatTemperature(current.apparent_temperature);
  humidityEl.textContent = `${Math.round(current.relative_humidity_2m)}% `;
  windEl.textContent = `${Math.round(current.wind_speed_10m)} km/h `;

  const now = new Date(current.time);
  lastUpdatedEl.textContent = `Actualizado ${formatRelativeTime(now)}`;

  renderAnimation(animation);
}

function mapWeatherCode(code) {
  const found = WEATHER_CODE_MAP.find((entry) => entry.codes.includes(code));
  return found ?? WEATHER_DEFAULT;
}

function formatTemperature(value) {
  return `${Math.round(value)}°C `;
}

function formatRelativeTime(date) {
  const formatter = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  const now = new Date();
  const diffMinutes = Math.round((date.getTime() - now.getTime()) / 60000);

  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  return formatter.format(diffHours, "hour");
}

function renderAnimation(type) {
  animationContainer.replaceChildren(buildAnimation(type));
}

function buildAnimation(type) {
  switch (type) {
    case "sunny":
      return createSunny();
    case "cloudy":
      return createCloudy();
    case "rainy":
      return createRainy();
    case "snowy":
      return createSnowy();
    case "stormy":
      return createStormy();
    case "foggy":
      return createFoggy();
    default:
      return createCloudy();
  }
}

function createElement(tag, classNames = []) {
  const el = document.createElement(tag);
  classNames.forEach((cls) => el.classList.add(cls));
  return el;
}

function createSunny() {
  return createElement("div", ["sunny"]);
}

function createCloudy() {
  const container = createElement("div", ["cloudy"]);
  container.append(createElement("div", ["cloud"]), createElement("div", ["cloud"]), createElement("div", ["cloud"]));
  return container;
}

function createRainy() {
  const container = createElement("div", ["rainy"]);
  container.append(createElement("div", ["cloud"]));
  container.append(createElement("span", ["raindrop"]), createElement("span", ["raindrop"]), createElement("span", ["raindrop"]));
  return container;
}

function createSnowy() {
  const container = createElement("div", ["snowy"]);
  container.append(createElement("div", ["cloud"]));
  container.append(
    createElement("span", ["snowflake"]),
    createElement("span", ["snowflake"]),
    createElement("span", ["snowflake"])
  );
  return container;
}

function createStormy() {
  const container = createElement("div", ["stormy"]);
  container.append(createElement("div", ["cloud"]));
  container.append(createElement("span", ["bolt"]));
  return container;
}

function createFoggy() {
  const container = createElement("div", ["foggy"]);
  container.append(createElement("div", ["cloud"]));
  container.append(
    createElement("div", ["fog-layer"]),
    createElement("div", ["fog-layer"]),
    createElement("div", ["fog-layer"])
  );
  return container;
}


