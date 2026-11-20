const cityInput= document.getElementById("cityInput");
const searchBtn= document.getElementById("searchBtn");
const cityName=document.getElementById("cityName");
const temperature=document.getElementById("temperature");
const weatherCondition=document.getElementById("weatherCondition");
const humidity=document.getElementById("humidity");
const windSpeed=document.getElementById("windSpeed");
const aqi=document.getElementById("aqi");
const aqiStatus=document.getElementById("aqiStatus");
const errorMessage=document.getElementById("errorMessage");

searchBtn.addEventListener("click",getWeather);
async function getWeather(){
    const city=cityInput.value.trim();
    if(city==="")
    {
        errorMessage.textContent="Please enter a city name.";
        return;
    }
    errorMessage.textContent="";
    try{
        const response=await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
        const data=await response.json();
        if(!response.ok)
        {
            throw new Error(data.error || "Unable to get weather information.");
        }
        cityName.textContent=`${data.city},${data.country}`;
        temperature.textContent=`${data.temperature} °C`;
        weatherCondition.textContent=data.condition;
        humidity.textContent=`${data.humidity}%`;
        windSpeed.textContent=`${data.windSpeed}km/h`;
        aqi.textContent=data.aqi;
        aqiStatus.textContent=data.aqiStatus;
    }
    catch(error)
    {
        errorMessage.textContent=error.message;
    }
}