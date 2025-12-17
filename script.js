let currentWeatherData = null;
let forecastData = null;
let currentCity = "Budapest";
let temperatureChart = null;

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const suggestionBtns = document.querySelectorAll('.suggestion-btn');
const currentCityElement = document.getElementById('currentCity');
const currentTempElement = document.getElementById('currentTemp');
const currentWeatherDescElement = document.getElementById('currentWeatherDesc');
const currentWeatherIconElement = document.getElementById('currentWeatherIcon');
const minTempElement = document.getElementById('minTemp');
const maxTempElement = document.getElementById('maxTemp');
const humidityElement = document.getElementById('humidity');
const windSpeedElement = document.getElementById('windSpeed');
const sunriseElement = document.getElementById('sunrise');
const sunsetElement = document.getElementById('sunset');
const forecastContainer = document.getElementById('forecastContainer');
const navBtns = document.querySelectorAll('.nav-btn');
const contentSections = document.querySelectorAll('.content-section');

const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('hu-HU', options);
}

function formatTime(timeString) {
    const time = new Date(timeString);
    return time.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
}

function getWeatherIcon(weatherCode, isDay = true) {
    const icons = {
        0: isDay ? 'fas fa-sun' : 'fas fa-moon',
        1: isDay ? 'fas fa-sun' : 'fas fa-moon',
        2: 'fas fa-cloud-sun',
        3: 'fas fa-cloud',
        45: 'fas fa-smog',
        48: 'fas fa-smog',
        51: 'fas fa-cloud-rain',
        53: 'fas fa-cloud-rain',
        55: 'fas fa-cloud-rain',
        56: 'fas fa-cloud-rain',
        57: 'fas fa-cloud-rain',
        61: 'fas fa-cloud-rain',
        63: 'fas fa-cloud-rain',
        65: 'fas fa-cloud-showers-heavy',
        66: 'fas fa-cloud-rain',
        67: 'fas fa-cloud-rain',
        71: 'fas fa-snowflake',
        73: 'fas fa-snowflake',
        75: 'fas fa-snowflake',
        77: 'fas fa-snowflake',
        80: 'fas fa-cloud-showers-heavy',
        81: 'fas fa-cloud-showers-heavy',
        82: 'fas fa-cloud-showers-heavy',
        85: 'fas fa-snowflake',
        86: 'fas fa-snowflake',
        95: 'fas fa-bolt',
        96: 'fas fa-bolt',
        99: 'fas fa-bolt'
    };
    
    return icons[weatherCode] || 'fas fa-question';
}

function getWeatherDescription(weatherCode) {
    const descriptions = {
        0: 'Tiszta ég',
        1: 'Főként derült',
        2: 'Részben felhős',
        3: 'Felhős',
        45: 'Köd',
        48: 'Derült köd',
        51: 'Gyenge szitálás',
        53: 'Mérsékelt szitálás',
        55: 'Erős szitálás',
        56: 'Gyenge fagyos szitálás',
        57: 'Erős fagyos szitálás',
        61: 'Gyenge eső',
        63: 'Mérsékelt eső',
        65: 'Erős eső',
        66: 'Gyenge fagyos eső',
        67: 'Erős fagyos eső',
        71: 'Gyenge havazás',
        73: 'Mérsékelt havazás',
        75: 'Erős havazás',
        77: 'Hószemek',
        80: 'Gyenge zápor',
        81: 'Mérsékelt zápor',
        82: 'Erős zápor',
        85: 'Gyenge hózivatar',
        86: 'Erős hózivatar',
        95: 'Zivatar',
        96: 'Gyenge jégesővel kísért zivatar',
        99: 'Erős jégesővel kísért zivatar'
    };
    
    return descriptions[weatherCode] || 'Ismeretlen időjárás';
}

function getWeatherClass(weatherCode) {
    if (weatherCode === 0 || weatherCode === 1) return 'weather-sunny';
    if (weatherCode === 2 || weatherCode === 3 || weatherCode === 45 || weatherCode === 48) return 'weather-cloudy';
    if (weatherCode >= 51 && weatherCode <= 67 || weatherCode >= 80 && weatherCode <= 82) return 'weather-rainy';
    if (weatherCode >= 71 && weatherCode <= 77 || weatherCode >= 85 && weatherCode <= 86) return 'weather-snowy';
    if (weatherCode >= 95 && weatherCode <= 99) return 'weather-rainy';
    return 'weather-clear';
}

function switchContent(sectionId) {
    contentSections.forEach(section => {
        section.classList.remove('active');
    });
    
    const activeSection = document.getElementById(sectionId);
    if (activeSection) {
        activeSection.classList.add('active');
    }
    
    if (sectionId === 'chartSection' && forecastData) {
        updateTemperatureChart();
    }
}

async function getCoordinates(cityName) {
    try {
        const response = await fetch(`${GEOCODING_API}?name=${encodeURIComponent(cityName)}&count=1&language=hu&format=json`);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            return {
                latitude: data.results[0].latitude,
                longitude: data.results[0].longitude,
                name: data.results[0].name
            };
        } else {
            throw new Error('Város nem található');
        }
    } catch (error) {
        console.error('Hiba a koordináták lekérésekor:', error);
        throw error;
    }
}

async function getWeatherData(latitude, longitude) {
    try {
        const response = await fetch(
            `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=8`
        );
        const data = await response.json();
        
        if (!data.current || !data.daily) {
            throw new Error('Nem sikerült lekérni az időjárási adatokat');
        }
        
        return data;
    } catch (error) {
        console.error('Hiba az időjárási adatok lekérésekor:', error);
        throw error;
    }
}

function displayCurrentWeather(data, cityName) {
    const current = data.current;
    const daily = data.daily;
    
    currentCityElement.textContent = cityName;
    currentCity = cityName;
    
    const currentTemp = Math.round(current.temperature_2m);
    currentTempElement.textContent = `${currentTemp}°C`;
    
    const weatherCode = current.weather_code;
    currentWeatherDescElement.textContent = getWeatherDescription(weatherCode);
    currentWeatherIconElement.innerHTML = `<i class="${getWeatherIcon(weatherCode, true)}"></i>`;
    
    const minTemp = Math.round(daily.temperature_2m_min[0]);
    const maxTemp = Math.round(daily.temperature_2m_max[0]);
    minTempElement.textContent = `${minTemp}°C`;
    maxTempElement.textContent = `${maxTemp}°C`;
    
    const humidity = current.relative_humidity_2m;
    humidityElement.textContent = `${humidity}%`;
    
    const windSpeed = Math.round(current.wind_speed_10m * 3.6);
    windSpeedElement.textContent = `${windSpeed} km/h`;
    
    sunriseElement.textContent = formatTime(daily.sunrise[0]);
    sunsetElement.textContent = formatTime(daily.sunset[0]);
    
    updateBackground(weatherCode);
    
    currentWeatherData = data;
}

function displayForecast(data) {
    const daily = data.daily;
    forecastData = daily;
    
    forecastContainer.innerHTML = '';
    
    for (let i = 1; i <= 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = date.toLocaleDateString('hu-HU', { weekday: 'short' });
        const dayDate = date.toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' });
        const weatherCode = daily.weather_code[i];
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);
        
        const forecastDayElement = document.createElement('div');
        forecastDayElement.className = 'forecast-day';
        forecastDayElement.innerHTML = `
            <div class="day-name">${dayName}</div>
            <div class="day-date">${dayDate}</div>
            <div class="forecast-icon">
                <i class="${getWeatherIcon(weatherCode, true)}"></i>
            </div>
            <div class="forecast-temp">
                <span class="temp-max">${maxTemp}°</span>
                <span class="temp-min">${minTemp}°</span>
            </div>
        `;
        
        forecastContainer.appendChild(forecastDayElement);
    }
}

function updateBackground(weatherCode) {
    document.body.classList.remove('weather-sunny', 'weather-cloudy', 'weather-rainy', 'weather-snowy', 'weather-clear');
    document.body.classList.add(getWeatherClass(weatherCode));
}

function updateTemperatureChart() {
    if (!forecastData) return;
    
    const ctx = document.getElementById('temperatureChart').getContext('2d');
    
    if (temperatureChart) {
        temperatureChart.destroy();
    }
    
    const labels = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(forecastData.time[i+1]);
        labels.push(date.toLocaleDateString('hu-HU', { weekday: 'short' }));
    }
    
    const maxTemps = forecastData.temperature_2m_max.slice(1, 8).map(temp => Math.round(temp));
    const minTemps = forecastData.temperature_2m_min.slice(1, 8).map(temp => Math.round(temp));
    
    temperatureChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Maximum hőmérséklet',
                    data: maxTemps,
                    borderColor: 'rgba(243, 156, 18, 1)',
                    backgroundColor: 'rgba(243, 156, 18, 0.1)',
                    tension: 0.3,
                    fill: false
                },
                {
                    label: 'Minimum hőmérséklet',
                    data: minTemps,
                    borderColor: 'rgba(52, 152, 219, 1)',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    tension: 0.3,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff',
                        font: {
                            size: 14
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#ffffff'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                y: {
                    ticks: {
                        color: '#ffffff',
                        callback: function(value) {
                            return value + '°C';
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

async function loadWeatherData(cityName) {
    try {
        const coordinates = await getCoordinates(cityName);
        
        const weatherData = await getWeatherData(coordinates.latitude, coordinates.longitude);
        
        displayCurrentWeather(weatherData, coordinates.name);
        displayForecast(weatherData);
        
        if (document.getElementById('chartSection').classList.contains('active')) {
            updateTemperatureChart();
        }
        
        showNotification(`Időjárás betöltve: ${coordinates.name}`, 'success');
    } catch (error) {
        console.error('Hiba az adatok betöltésekor:', error);
        showNotification(`Hiba: ${error.message}`, 'error');
        
        currentCityElement.textContent = 'Hiba';
        currentTempElement.textContent = 'N/A';
        currentWeatherDescElement.textContent = 'Adatok betöltése sikertelen';
        currentWeatherIconElement.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
        
        minTempElement.textContent = 'N/A °C';
        maxTempElement.textContent = 'N/A °C';
        humidityElement.textContent = 'N/A %';
        windSpeedElement.textContent = 'N/A km/h';
        sunriseElement.textContent = 'N/A';
        sunsetElement.textContent = 'N/A';
    }
}

function showNotification(message, type = 'info') {
    console.log(`${type.toUpperCase()}: ${message}`);
}

searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        loadWeatherData(city);
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            loadWeatherData(city);
        }
    }
});

suggestionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const city = btn.getAttribute('data-city');
        cityInput.value = city;
        loadWeatherData(city);
    });
});

navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        navBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const sectionId = btn.getAttribute('data-section');
        switchContent(sectionId);
    });
});

document.addEventListener('DOMContentLoaded', () => {
    loadWeatherData(currentCity);
    
    Chart.defaults.color = '#ffffff';
    Chart.defaults.font.family = "'Poppins', 'Roboto', sans-serif";
});
