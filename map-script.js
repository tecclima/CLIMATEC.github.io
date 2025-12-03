// Mapa del Clima Mundial con Iconos Visuales
class WeatherMap {
    constructor() {
        this.map = null;
        this.markers = [];
        this.currentPopup = null;
        this.init();
    }

    init() {
        this.initializeMap();
        this.setupEventListeners();
        this.loadMajorCities();
    }

    initializeMap() {
        // Inicializar el mapa centrado en el mundo
        this.map = L.map('worldMap').setView([20, 0], 2);

        // Capa base del mapa
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(this.map);

        // Evento para hacer clic en el mapa
        this.map.on('click', (e) => {
            this.getWeatherAtCoordinates(e.latlng.lat, e.latlng.lng);
        });
    }

    setupEventListeners() {
        // Navegación por pestañas
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Búsqueda en el mapa
        document.getElementById('mapSearchBtn').addEventListener('click', () => {
            this.searchOnMap();
        });

        document.getElementById('mapSearchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchOnMap();
            }
        });

        // Geolocalización en el mapa
        document.getElementById('mapLocBtn').addEventListener('click', () => {
            this.useCurrentLocation();
        });
    }

    switchTab(tabName) {
        // Actualizar botones activos
        document.querySelectorAll('.tab-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Mostrar contenido activo
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Redimensionar mapa cuando se muestra
        if (tabName === 'map') {
            setTimeout(() => {
                this.map.invalidateSize();
            }, 100);
        }
    }

    async searchOnMap() {
        const query = document.getElementById('mapSearchInput').value.trim();
        if (!query) return;

        try {
            const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=es`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.results && data.results.length > 0) {
                const place = data.results[0];
                this.map.setView([place.latitude, place.longitude], 8);
                this.getWeatherAtCoordinates(place.latitude, place.longitude, place.name);
            } else {
                this.showMapMessage('Ciudad no encontrada', 'error');
            }
        } catch (error) {
            console.error('Error en búsqueda:', error);
            this.showMapMessage('Error al buscar ciudad', 'error');
        }
    }

    useCurrentLocation() {
        if (!navigator.geolocation) {
            this.showMapMessage('Tu navegador no soporta geolocalización', 'error');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                this.map.setView([lat, lng], 10);
                this.getWeatherAtCoordinates(lat, lng, 'Tu ubicación actual');
            },
            (err) => {
                this.showMapMessage('Error al obtener ubicación: ' + err.message, 'error');
            }
        );
    }

    async getWeatherAtCoordinates(lat, lng, locationName = 'Esta ubicación') {
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh&timezone=auto`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.current_weather) {
                this.displayMapWeather(data.current_weather, locationName, lat, lng);
                this.addWeatherMarker(lat, lng, data.current_weather, locationName);
            }
        } catch (error) {
            console.error('Error obteniendo clima:', error);
            this.showMapMessage('Error al obtener datos del clima', 'error');
        }
    }

    displayMapWeather(weather, locationName, lat, lng) {
        const display = document.getElementById('mapWeatherDisplay');
        const temp = Math.round(weather.temperature);
        const weatherText = getWeatherText(weather.weathercode);
        const emoji = getWeatherEmoji(weather.weathercode);

        display.innerHTML = `
            <div class="map-weather-card">
                <div class="map-weather-header">
                    <h4>${locationName}</h4>
                    <div class="map-weather-temp">${temp}°C</div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                    <span style="font-size: 24px;">${emoji}</span>
                    <span>${weatherText}</span>
                </div>
                <div class="map-weather-details">
                    <div>💨 Viento: ${weather.windspeed} km/h</div>
                    <div>🧭 Dirección: ${getWindDirectionText(weather.winddirection)}</div>
                    <div>📌 Coordenadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}</div>
                </div>
            </div>
        `;
    }

    getTemperatureClass(temp) {
        if (temp >= 30) return 'hot';
        if (temp >= 20) return 'warm';
        if (temp >= 10) return 'mild';
        if (temp >= 0) return 'cool';
        if (temp >= -10) return 'cold';
        return 'freezing';
    }

    getWeatherIcon(weatherCode, temperature) {
        // Si hace mucho frío, mostrar termómetro
        if (temperature < 5) {
            return { type: 'thermometer', emoji: '🌡️' };
        }
        
        // Para otros casos, usar el código del clima
        if (weatherCode === 0) return { type: 'sun', emoji: '☀️' };
        if (weatherCode >= 1 && weatherCode <= 3) return { type: 'cloud-sun', emoji: '⛅' };
        if (weatherCode >= 45 && weatherCode <= 48) return { type: 'fog', emoji: '🌫️' };
        if (weatherCode >= 51 && weatherCode <= 67) return { type: 'rain', emoji: '🌧️' };
        if (weatherCode >= 71 && weatherCode <= 77) return { type: 'snow', emoji: '❄️' };
        if (weatherCode >= 80 && weatherCode <= 82) return { type: 'storm', emoji: '⛈️' };
        if (weatherCode >= 85 && weatherCode <= 86) return { type: 'snow', emoji: '❄️' };
        if (weatherCode >= 95 && weatherCode <= 99) return { type: 'storm', emoji: '⛈️' };
        
        return { type: 'cloud', emoji: '☁️' };
    }

    addWeatherMarker(lat, lng, weather, locationName) {
        // Remover marcador anterior si existe
        if (this.currentPopup) {
            this.map.removeLayer(this.currentPopup);
        }

        const temp = Math.round(weather.temperature);
        const tempClass = this.getTemperatureClass(temp);
        const weatherIcon = this.getWeatherIcon(weather.weathercode, temp);

        // Crear elemento HTML personalizado para el marcador
        const iconHtml = `
            <div class="weather-icon-marker ${tempClass} ${weatherIcon.type}">
                ${weatherIcon.emoji}
                <div class="marker-temp">${temp}°</div>
            </div>
        `;

        // Crear icono personalizado de Leaflet
        const customIcon = L.divIcon({
            html: iconHtml,
            className: 'weather-marker-icon',
            iconSize: [50, 50],
            iconAnchor: [25, 25],
            popupAnchor: [0, -25]
        });

        const marker = L.marker([lat, lng], { icon: customIcon })
            .addTo(this.map)
            .bindPopup(`
                <div style="text-align: center; padding: 10px; min-width: 150px;">
                    <div style="font-size: 24px; margin-bottom: 5px;">${weatherIcon.emoji}</div>
                    <div style="font-weight: bold; font-size: 18px; color: #333;">${temp}°C</div>
                    <div style="font-weight: 600; color: #333;">${locationName}</div>
                    <div style="font-size: 12px; color: #666; margin-top: 5px;">${getWeatherText(weather.weathercode)}</div>
                    <div style="font-size: 11px; color: #888; margin-top: 3px;">💨 ${weather.windspeed} km/h</div>
                </div>
            `);

        this.currentPopup = marker;
        
        // Abrir popup automáticamente
        marker.openPopup();
    }

    async loadMajorCities() {
        const cities = [
            { name: "Ciudad de México", lat: 19.4326, lng: -99.1332 },
            { name: "Madrid", lat: 40.4168, lng: -3.7038 },
            { name: "Nueva York", lat: 40.7128, lng: -74.0060 },
            { name: "Tokio", lat: 35.6762, lng: 139.6503 },
            { name: "Sídney", lat: -33.8688, lng: 151.2093 },
            { name: "Londres", lat: 51.5074, lng: -0.1278 },
            { name: "Moscú", lat: 55.7558, lng: 37.6173 },
            { name: "Reykjavik", lat: 64.1265, lng: -21.8174 }
        ];

        const container = document.getElementById('citiesContainer');
        container.innerHTML = '<div class="loading">Cargando ciudades...</div>';

        for (const city of cities) {
            try {
                const weather = await this.getCityWeather(city.lat, city.lng);
                if (weather) {
                    // Añadir marcador en el mapa
                    this.addWeatherMarker(city.lat, city.lng, weather, city.name);
                    
                    // Añadir a la lista lateral (solo si no existe)
                    if (!document.querySelector(`[data-city="${city.name}"]`)) {
                        this.createCityItem(city, weather, container);
                    }
                }
            } catch (error) {
                console.error(`Error cargando ${city.name}:`, error);
            }
        }

        // Remover mensaje de carga
        const loadingMsg = container.querySelector('.loading');
        if (loadingMsg) {
            loadingMsg.remove();
        }
    }

    async getCityWeather(lat, lng) {
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&temperature_unit=celsius&windspeed_unit=kmh`;
            const response = await fetch(url);
            const data = await response.json();
            return data.current_weather;
        } catch (error) {
            console.error('Error obteniendo clima para ciudad:', error);
            return null;
        }
    }

    createCityItem(city, weather, container) {
        const temp = Math.round(weather.temperature);
        const emoji = getWeatherEmoji(weather.weathercode);

        const item = document.createElement('div');
        item.className = 'city-map-item';
        item.setAttribute('data-city', city.name);
        item.innerHTML = `
            <div class="city-map-header">
                <span class="city-map-name">${city.name}</span>
                <span class="city-map-temp">${temp}°C</span>
            </div>
            <div class="city-map-weather">
                <span>${emoji} ${getWeatherText(weather.weathercode)}</span>
                <span>💨 ${weather.windspeed} km/h</span>
            </div>
        `;

        item.addEventListener('click', () => {
            this.map.setView([city.lat, city.lng], 8);
            this.getWeatherAtCoordinates(city.lat, city.lng, city.name);
        });

        container.appendChild(item);
    }

    showMapMessage(message, type = 'info') {
        const display = document.getElementById('mapWeatherDisplay');
        display.innerHTML = `<div class="loading ${type}">${message}</div>`;
    }
}

// Inicializar el mapa cuando se cargue la página
document.addEventListener('DOMContentLoaded', () => {
    new WeatherMap();
});

// Funciones auxiliares para el clima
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
        61: 'Lluvia ligera',
        63: 'Lluvia moderada',
        65: 'Lluvia intensa',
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
        96: 'Tormenta con granizo',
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
        61: '🌦️',
        63: '🌧️',
        65: '🌧️',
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

function getWindDirectionText(deg) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
}