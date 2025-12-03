// Elementos del DOM
const searchBtn = document.getElementById('searchBtn');
const locBtn = document.getElementById('locBtn');
const cityInput = document.getElementById('cityInput');
const msg = document.getElementById('msg');

const weatherCard = document.getElementById('weatherCard');
const locationName = document.getElementById('locationName');
const localTime = document.getElementById('localTime');
const tempValue = document.getElementById('tempValue');
const weatherIcon = document.getElementById('weatherIcon');
const condition = document.getElementById('condition');
const wind = document.getElementById('wind');
const windDir = document.getElementById('windDir');
const humidity = document.getElementById('humidity');
const coords = document.getElementById('coords');

const forecastSection = document.getElementById('forecastSection');
const dailyForecasts = document.getElementById('dailyForecasts');

let isLoading = false;

// --- FUNCIONES AUXILIARES ---

function setControlsDisabled(disabled) {
    searchBtn.disabled = disabled;
    locBtn.disabled = disabled;
    cityInput.disabled = disabled;
    isLoading = disabled;
    
    document.body.classList.toggle('loading', disabled);
}

function showMsg(text, type = 'info') {
    msg.textContent = text;
    msg.className = 'msg';
    
    if (type === 'error') {
        msg.classList.add('error');
    } else if (type === 'success') {
        msg.classList.add('success');
    }
}

function getWindDirectionText(deg) {
    const directions = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
    const index = Math.round(deg / 45) % 8;
    return `${directions[index]} (${Math.round(deg)}°)`;
}

function formatLocalTime(isoTime, timezone) {
    const date = new Date(isoTime);
    const options = {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone,
        hour12: false
    };
    return date.toLocaleTimeString('es-ES', options);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { 
        day: 'numeric', 
        month: 'short' 
    };
    return date.toLocaleDateString('es-ES', options);
}

// --- MAPPING DE CÓDIGOS METEOROLÓGICOS ---

function getWeatherText(code) {
    const weatherMap = {
        0: 'Despejado',
        1: 'Principalmente despejado',
        2: 'Parcialmente nublado',
        3: 'Nublado',
        45: 'Niebla',
        48: 'Niebla escarchada',
        51: 'Llovizna ligera',
        53: 'Llovizna moderada',
        55: 'Llovizna intensa',
        56: 'Llovizna helada ligera',
        57: 'Llovizna helada intensa',
        61: 'Lluvia ligera',
        63: 'Lluvia moderada',
        65: 'Lluvia intensa',
        66: 'Lluvia helada ligera',
        67: 'Lluvia helada intensa',
        71: 'Nieve ligera',
        73: 'Nieve moderada',
        75: 'Nieve intensa',
        77: 'Granizo',
        80: 'Chubascos ligeros',
        81: 'Chubascos moderados',
        82: 'Chubascos violentos',
        85: 'Nevadas ligeras',
        86: 'Nevadas intensas',
        95: 'Tormenta eléctrica',
        96: 'Tormenta con granizo ligero',
        99: 'Tormenta con granizo intenso'
    };
    return weatherMap[code] || 'Condición desconocida';
}

function getWeatherEmoji(code) {
    const emojiMap = {
        0: '☀️',
        1: '🌤️',
        2: '⛅',
        3: '☁️',
        45: '🌫️',
        48: '🌫️',
        51: '🌦️',
        53: '🌦️',
        55: '🌧️',
        56: '🌧️❄️',
        57: '🌧️❄️',
        61: '🌦️',
        63: '🌧️',
        65: '🌧️',
        66: '🌧️❄️',
        67: '🌧️❄️',
        71: '🌨️',
        73: '🌨️',
        75: '🌨️',
        77: '🌨️',
        80: '⛈️',
        81: '⛈️',
        82: '⛈️',
        85: '🌨️',
        86: '🌨️',
        95: '🌩️',
        96: '🌩️🧊',
        99: '🌩️🧊'
    };
    return emojiMap[code] || '🌥️';
}

// --- EVENT LISTENERS ---

searchBtn.addEventListener('click', handleSearch);
locBtn.addEventListener('click', handleLocation);

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

// Auto-focus al cargar
window.addEventListener('load', () => {
    cityInput.focus();
    showMsg('Escribe una ciudad o usa tu ubicación para comenzar', 'info');
});

function handleSearch() {
    const q = cityInput.value.trim();
    if (!q) {
        showMsg('Escribe una ciudad para buscar.', 'error');
        cityInput.focus();
        return;
    }
    lookupCity(q);
}

function handleLocation() {
    if (!navigator.geolocation) {
        showMsg('Tu navegador no soporta geolocalización.', 'error');
        return;
    }
    
    if (isLoading) return;
    
    showMsg('Obteniendo tu ubicación...', 'info');
    setControlsDisabled(true);
    
    navigator.geolocation.getCurrentPosition(
        pos => {
            fetchWeather(
                pos.coords.latitude, 
                pos.coords.longitude, 
                'Tu ubicación actual'
            );
        },
        err => {
            let errorMsg = 'Error al obtener ubicación: ';
            switch (err.code) {
                case err.PERMISSION_DENIED:
                    errorMsg += 'Permiso denegado. Por favor, permite el acceso a la ubicación.';
                    break;
                case err.POSITION_UNAVAILABLE:
                    errorMsg += 'Ubicación no disponible.';
                    break;
                case err.TIMEOUT:
                    errorMsg += 'Tiempo de espera agotado.';
                    break;
                default:
                    errorMsg += err.message;
            }
            showMsg(errorMsg, 'error');
            setControlsDisabled(false);
        },
        {
            timeout: 10000,
            enableHighAccuracy: true
        }
    );
}

// --- GEOCODING ---

async function lookupCity(name) {
    if (isLoading) return;
    
    showMsg(`Buscando "${name}"...`, 'info');
    setControlsDisabled(true);
    
    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=es&format=json`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Error en la búsqueda');
        }
        
        const data = await response.json();
        
        if (!data.results || data.results.length === 0) {
            showMsg(`No se encontró la ciudad "${name}". Intenta con otro nombre.`, 'error');
            setControlsDisabled(false);
            cityInput.focus();
            return;
        }
        
        const place = data.results[0];
        const locationLabel = `${place.name}${place.admin1 ? ', ' + place.admin1 : ''}${place.country ? ', ' + place.country : ''}`;
        
        fetchWeather(place.latitude, place.longitude, locationLabel);
        
    } catch (error) {
        console.error('Error en geocoding:', error);
        showMsg('Error al buscar la ciudad. Verifica tu conexión.', 'error');
        setControlsDisabled(false);
    }
}

// --- WEATHER DATA ---

async function fetchWeather(lat, lon, label) {
    showMsg('Obteniendo datos del clima...', 'info');
    
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,relative_humidity_2m_max`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Error en la API del clima');
        }
        
        const data = await response.json();
        
        if (!data.current_weather || !data.daily) {
            showMsg('Datos del clima no disponibles para esta ubicación.', 'error');
            setControlsDisabled(false);
            return;
        }
        
        updateCurrentWeather(data, label, lat, lon);
        renderDailyForecast(data.daily);
        
        showMsg('Datos actualizados correctamente!', 'success');
        setControlsDisabled(false);
        
    } catch (error) {
        console.error('Error fetching weather:', error);
        showMsg('Error al obtener el clima. Verifica tu conexión.', 'error');
        setControlsDisabled(false);
    }
}

function updateCurrentWeather(data, label, lat, lon) {
    const current = data.current_weather;
    
    // Actualizar UI con datos actuales
    locationName.textContent = label;
    
    const timeFormatted = formatLocalTime(current.time, data.timezone);
    localTime.textContent = `Hora Local: ${timeFormatted} (${data.timezone_abbreviation})`;
    
    tempValue.textContent = `${Math.round(current.temperature)}°C`;
    condition.textContent = getWeatherText(current.weathercode);
    weatherIcon.textContent = getWeatherEmoji(current.weathercode);
    wind.textContent = `${current.windspeed} km/h`;
    windDir.textContent = getWindDirectionText(current.winddirection);
    
    // Humedad (usamos el máximo del día actual como aproximación)
    const todayHumidity = data.daily.relative_humidity_2m_max[0];
    humidity.textContent = todayHumidity ? `${todayHumidity}%` : '--%';
    
    coords.textContent = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    
    // Mostrar tarjetas
    weatherCard.classList.remove('hidden');
    forecastSection.classList.remove('hidden');
}

function renderDailyForecast(dailyData) {
    dailyForecasts.innerHTML = '';
    
    const daysOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    
    for (let i = 0; i < dailyData.time.length; i++) {
        const dateStr = dailyData.time[i];
        const dayDate = new Date(dateStr);
        const today = new Date();
        
        // Determinar nombre del día
        let dayName;
        if (i === 0) {
            dayName = 'Hoy';
        } else if (i === 1) {
            dayName = 'Mañana';
        } else {
            dayName = daysOfWeek[dayDate.getDay()];
        }
        
        // Obtener datos
        const maxTemp = Math.round(dailyData.temperature_2m_max[i]);
        const minTemp = Math.round(dailyData.temperature_2m_min[i]);
        const wCode = dailyData.weathercode[i];
        const rain = dailyData.precipitation_sum[i];
        const wind = Math.round(dailyData.windspeed_10m_max[i]);
        const humidity = dailyData.relative_humidity_2m_max[i];
        
        // Crear elemento
        const item = document.createElement('div');
        item.classList.add('forecast-item');
        
        item.innerHTML = `
            <div class="day-info">
                <span class="day-name">${dayName}</span>
                <span class="day-date">${formatDate(dateStr)}</span>
                <span class="day-icon-rain">
                    ${getWeatherEmoji(wCode)}
                    ${rain > 0.1 ? `<small>${rain.toFixed(1)} mm</small>` : '<small>Sin lluvia</small>'}
                </span>
            </div>
            
            <div class="temp-range">
                <span>${maxTemp}°</span> 
                <span style="color: var(--muted); margin: 0 4px;">/</span>
                <span>${minTemp}°</span>
            </div>
            
            <div class="wind-info">
                💨 ${wind} km/h<br>
                💧 ${humidity}%
            </div>
        `;
        
        dailyForecasts.appendChild(item);
    }
}