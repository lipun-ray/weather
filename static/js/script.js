const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");

const cityname = document.getElementById("cityName");
const temprature = document.getElementById("temperature");
const weathercondition = document.getElementById("weatherCondition");
const weathericon = document.getElementById("weatherIcon");

const feelsLike = document.getElementById("feelsLike");
const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const pressure = document.getElementById("pressure");

const errormessage = document.getElementById("errorMessage");
const forecastContainer = document.getElementById("forecastContainer");
const deleteMessage = document.getElementById("deleteMessage");


// WEATHER SEARCH

if (searchBtn) {

    searchBtn.addEventListener("click", async function () {

        const city = cityInput.value.trim();

        errormessage.textContent = "";

        if (city === "") {
            errormessage.textContent = "Please enter a city name";
            return;
        }

        try {
            const response = await fetch(
                `/api/weather?city=${encodeURIComponent(city)}`
            );

            const data = await response.json();

            if (!response.ok) {
                errormessage.textContent = data.error;
                return;
            }

            displayWeather(data);
          await getForecast(data.name);


        } catch (error) {
            errormessage.textContent = "Unable to connect to weather service";
            console.log(error);
        }
    });
}


// FIVE-DAY FORECAST

async function getForecast(city) {

    if (!forecastContainer) return;

    try {
        const response = await fetch(
            `/api/forecast?city=${encodeURIComponent(city)}`
        );

        const data = await response.json();

        if (!response.ok) {
            errormessage.textContent = data.error;
            return;
        }

        const dailyForecasts = {};

        data.list.forEach(item => {

            const date = item.dt_txt.split(" ")[0];

            if (!dailyForecasts[date]) {
                dailyForecasts[date] = item;
            }

            const currentHour = Number(
                item.dt_txt.split(" ")[1].split(":")[0]
            );

            const selectedHour = Number(
                dailyForecasts[date].dt_txt.split(" ")[1].split(":")[0]
            );

            if (
                Math.abs(currentHour - 12) <
                Math.abs(selectedHour - 12)
            ) {
                dailyForecasts[date] = item;
            }
        });

        forecastContainer.innerHTML = "";

        Object.values(dailyForecasts).slice(0, 5).forEach(item => {

            const date = new Date(item.dt_txt.replace(" ", "T"));

            const day = date.toLocaleDateString("en-US", {
                weekday: "short"
            });

            const icon = item.weather[0].icon;
            const description = item.weather[0].description;
            const temp = Math.round(item.main.temp);
            const maxTemp = Math.round(item.main.temp_max);
            const minTemp = Math.round(item.main.temp_min);
            const rainChance = Math.round(item.pop * 100);

            const forecastCard = document.createElement("div");

            forecastCard.classList.add("forecast-card");

            forecastCard.innerHTML = `
                <h3>${day}</h3>

                <img
                    src="https://openweathermap.org/img/wn/${icon}@2x.png"
                    alt="${description}"
                >

                <h2>${temp} °C</h2>

                <p>${description}</p>

                <p>High: ${maxTemp} °C</p>

                <p>Low: ${minTemp} °C</p>

                <p>Rain: ${rainChance}%</p>
            `;

            forecastContainer.appendChild(forecastCard);
        });

    } catch (error) {
        if (errormessage) {
            errormessage.textContent = "Unable to load forecast";
        }

        console.log(error);
    }
}

// SEARCH HISTORY

const historyContainer = document.getElementById("historyContainer");
const emptyMessage = document.getElementById("emptyMessage");

if (historyContainer) {

    async function loadHistory() {

        try {
            const response = await fetch("/api/history");
            const data = await response.json();

            if (!response.ok) {
                throw new Error("Unable to fetch history");
            }

            historyContainer.innerHTML = "";

            if (data.length === 0) {
                emptyMessage.style.display = "block";
                return;
            }

            emptyMessage.style.display = "none";

            data.forEach(item => {

                const historyCard = document.createElement("div");

                historyCard.classList.add("history-card");

                historyCard.innerHTML = `
                    <h3>${item[1]}</h3>
                    <p>${new Date(item[2]).toLocaleString()}</p>
                `;

                historyContainer.appendChild(historyCard);
            });

        } catch (error) {
            console.log("Unable to load search history:", error);
        }
    }

    loadHistory();
}

// SAVE CITY


const saveCityBtn = document.getElementById("saveCityBtn");
const saveMessage = document.getElementById("saveMessage");

if (saveCityBtn) {

    saveCityBtn.addEventListener("click", async function () {

        const city = cityInput.value.trim();

        saveMessage.textContent = "";

        if (city === "") {
            saveMessage.textContent = "Please enter a city name";
            return;
        }

        try {
            const response = await fetch("/api/saved-cities", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    city_name: city
                })
            });

            const data = await response.json();

            if (!response.ok) {
                saveMessage.textContent = data.error;
                return;
            }

            saveMessage.textContent = data.message;

        } catch (error) {
            saveMessage.textContent = "Unable to save city";
            console.log(error);
        }
    });
}

// DISPLAY SAVED CITIES


const savedCitiesContainer = document.getElementById("savedCitiesContainer");

if (savedCitiesContainer) {

    async function loadSavedCities() {

        try {
            const response = await fetch("/api/saved-cities");

            const data = await response.json();

            if (!response.ok) {
                throw new Error("Unable to fetch saved cities");
            }

            savedCitiesContainer.innerHTML = "";

            if (data.length === 0) {
                emptyMessage.style.display = "block";
                return;
            }

            emptyMessage.style.display = "none";

            data.forEach(item => {

                const savedCityCard = document.createElement("div");

                savedCityCard.classList.add("saved-city-card");

                const cityName = document.createElement("h3");
                cityName.textContent = item[1];

                const savedDate = document.createElement("p");
                savedDate.textContent = new Date(item[2]).toLocaleString();

                const removebtn = document.createElement("button");

                removebtn.textContent = "Remove";
                removebtn.classList.add("remove-btn");

                // DELETE CITY
                removebtn.addEventListener("click", async function () {
                     deleteMessage.textContent = ""; 

                    const cityId = item[0];

                    try {
                        const deleteResponse = await fetch(`/api/saved-cities/${cityId}`, {
                            method: "DELETE"
                        });

                        const deleteData = await deleteResponse.json();

                        if (!deleteResponse.ok) {
                            throw new Error(deleteData.error);
                        }
                        deleteMessage.textContent = deleteData.message;

                        await loadSavedCities();

                    } catch (error) {
                        console.log("Unable to delete city:", error);
                        deleteMessage.textContent = "Unable to delete city";
                    }

                });

                savedCityCard.appendChild(cityName);
                savedCityCard.appendChild(savedDate);
                savedCityCard.appendChild(removebtn);

                savedCitiesContainer.appendChild(savedCityCard);

            });

        } catch (error) {
            console.log("Unable to load saved cities:", error);
        }
    }

    loadSavedCities();
}


// DISPLAY WEATHER
function displayWeather(data) {

    cityname.textContent = data.name;
    temprature.textContent = data.main.temp + " °C";
    weathercondition.textContent = data.weather[0].description;

    weathericon.src =
        `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;

    feelsLike.textContent = data.main.feels_like + " °C";
    humidity.textContent = data.main.humidity + "%";
    pressure.textContent = data.main.pressure + " hPa";
    windSpeed.textContent = data.wind.speed + " m/s";
}


// DEFAULT CITY WEATHER
async function fetchWeatherByDefaultCity() {

    try {
        const response = await fetch("/api/weather?city=Delhi");
        const data = await response.json();

        if (!response.ok) {
            console.log(data.error);
            return;
        }

        displayWeather(data);
        await getForecast(data.name);

    } catch (error) {
        console.log("Unable to fetch default weather:", error);
    }
}


// CURRENT LOCATION WEATHER
async function getWeatherByLocation() {

    if (!navigator.geolocation) {
        fetchWeatherByDefaultCity();
        return;
    }

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const response = await fetch(
                    `/api/weather?lat=${lat}&lon=${lon}`
                );

                const data = await response.json();

                if (!response.ok) {
                    console.log(data.error);
                    fetchWeatherByDefaultCity();
                    return;
                }

                displayWeather(data);

                await getForecast(data.name);

            } catch (error) {
                console.log("Unable to fetch weather:", error);
                fetchWeatherByDefaultCity();
            }
        },

        function (error) {
            console.log("Location access failed:", error.message);
            fetchWeatherByDefaultCity();
        }
    );
}


// AUTOMATICALLY LOAD WEATHER ON HOMEPAGE
if (searchBtn) {
    getWeatherByLocation();
}