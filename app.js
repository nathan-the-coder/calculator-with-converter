/**
 * UI State Logic (Tabs & Converters)
 */
function switchTab(tabId) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
        }
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabId).classList.add('active');
}

const converterConfig = {
    temp: {
        label1: "Celsius (°C)",
        label2: "Fahrenheit (°F)",
        placeholder1: "0",
        placeholder2: "32",
        convert1to2: (v) => (v * 9/5 + 32).toFixed(2),
        convert2to1: (v) => ((v - 32) * 5/9).toFixed(2)
    },
    length: {
        label1: "Meters (m)",
        label2: "Feet (ft)",
        placeholder1: "1",
        placeholder2: "3.28",
        convert1to2: (v) => (v * 3.28084).toFixed(2),
        convert2to1: (v) => (v / 3.28084).toFixed(2)
    },
    weight: {
        label1: "Kilograms (kg)",
        label2: "Pounds (lbs)",
        placeholder1: "1",
        placeholder2: "2.20",
        convert1to2: (v) => (v * 2.20462).toFixed(2),
        convert2to1: (v) => (v / 2.20462).toFixed(2)
    },
    volume: {
        label1: "Liters (L)",
        label2: "Gallons (gal)",
        placeholder1: "1",
        placeholder2: "0.26",
        convert1to2: (v) => (v * 0.264172).toFixed(2),
        convert2to1: (v) => (v / 0.264172).toFixed(2)
    }
};

function switchConverterType() {
    const type = document.getElementById('conv-type').value;
    const config = converterConfig[type];

    document.getElementById('label-unit1').innerText = config.label1;
    document.getElementById('label-unit2').innerText = config.label2;

    const unit1 = document.getElementById('unit1');
    const unit2 = document.getElementById('unit2');

    unit1.placeholder = config.placeholder1;
    unit2.placeholder = config.placeholder2;
    unit1.value = '';
    unit2.value = '';
}

function handleConversion(source) {
    const type = document.getElementById('conv-type').value;
    const config = converterConfig[type];
    const unit1 = document.getElementById('unit1');
    const unit2 = document.getElementById('unit2');

    if (source === 1) {
        const val = parseFloat(unit1.value);
        unit2.value = !isNaN(val) ? config.convert1to2(val) : '';
    } else {
        const val = parseFloat(unit2.value);
        unit1.value = !isNaN(val) ? config.convert2to1(val) : '';
    }
}

/**
 * Calculator Logic
 */
let currentInput = '0';
let previousInput = '';
let operator = null;
let shouldResetDisplay = false;

const calcDisplay = document.getElementById('calc-display');

function updateDisplay() {
    if (calcDisplay) calcDisplay.innerText = currentInput;
}

function appendNum(num) {
    if (currentInput === '0' || shouldResetDisplay) {
        currentInput = num;
        shouldResetDisplay = false;
    } else {
        currentInput += num;
    }
    updateDisplay();
}

function appendOp(op) {
    if (operator !== null) {
        calculate();
    }
    previousInput = currentInput;
    operator = op;
    shouldResetDisplay = true;
}

function clearCalc() {
    currentInput = '0';
    previousInput = '';
    operator = null;
    shouldResetDisplay = false;
    updateDisplay();
}

function deleteLast() {
    if (currentInput.length > 1) {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
    updateDisplay();
}

function calculate() {
    if (operator === null || shouldResetDisplay) return;

    let result;
    const prev = parseFloat(previousInput);
    const curr = parseFloat(currentInput);

    switch (operator) {
        case '+': result = prev + curr; break;
        case '-': result = prev - curr; break;
        case '*': result = prev * curr; break;
        case '/':
            if (curr === 0) {
                alert("Cannot divide by zero");
                clearCalc();
                return;
            }
            result = prev / curr;
            break;
        default: return;
    }

    currentInput = result.toString();
    operator = null;
    shouldResetDisplay = true;
    updateDisplay();
}

/**
 * Weather Integration (using Open-Meteo for free access)
 */
async function getWeather(lat, lon, cityName = "Current Location") {
    const weatherInfo = document.getElementById('weather-info');
    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        const data = await response.json();
        const current = data.current_weather;

        weatherInfo.innerHTML = `
            <div class="weather-location"><strong>${cityName}</strong></div>
            <div class="weather-main">${current.temperature}°C</div>
            <div class="weather-desc">Wind Speed: ${current.windspeed} km/h</div>
            <div class="weather-time">Last updated: ${new Date(current.time).toLocaleTimeString()}</div>
        `;
    } catch (error) {
        weatherInfo.innerHTML = `<div class="error">Failed to load weather data.</div>`;
    }
}

async function getWeatherByCity() {
    const city = document.getElementById('city-input').value;
    if (!city) return;

    try {
        // Use geocoding to get lat/lon for city
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=en&format=json`);
        const geoData = await geoResponse.json();

        if (geoData.results && geoData.results.length > 0) {
            const { latitude, longitude, name, country } = geoData.results[0];
            getWeather(latitude, longitude, `${name}, ${country}`);
            map.setView([latitude, longitude], 13);
            L.marker([latitude, longitude]).addTo(map)
                .bindPopup(`Weather in ${name}`)
                .openPopup();
        } else {
            alert("City not found");
        }
    } catch (error) {
        console.error("Geocoding error:", error);
    }
}

/**
 * Map Integration (Leaflet.js & OpenStreetMap)
 */
let map;
function initMap() {
    // Default to a central location (e.g., London)
    const defaultLat = 51.505;
    const defaultLon = -0.09;

    const mapElement = document.getElementById('map');
    if (!mapElement) return;

    map = L.map('map').setView([defaultLat, defaultLon], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Try to get user location
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            map.setView([latitude, longitude], 13);
            L.marker([latitude, longitude]).addTo(map)
                .bindPopup('You are here!')
                .openPopup();
            getWeather(latitude, longitude);
        }, (error) => {
            console.warn("Geolocation failed, using default location.");
            getWeather(defaultLat, defaultLon, "London");
        });
    } else {
        getWeather(defaultLat, defaultLon, "London");
    }
}

// Initialize components on load
window.onload = () => {
    initMap();
    updateDisplay();
    switchConverterType(); // Initialize converter labels
};
