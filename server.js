const express=require("express");
const app=express();
const PORT=process.env.PORT||3001;

app.use(express.static("public"));
async function fetchWithRetry(url,retries=3)
{
    for(let attempt=1;attempt<=retries;attempt++)
    {
        try{
            console.log(`API request attempt: ${attempt}`);
            const response=await fetch(url);
            if(response.ok){
                return response;
            }
            if(response.status<500 && response.status!==429){
                return response;
            }
            if(attempt===retries){
                return response;
            }
            console.log("Temporary API error Retrying...");
        }
        catch(error)
        {
            if(attempt===retries){
                throw error;
            }
            console.log("API connection failed. Retrying...",error.messsage);
        }
        const delay=1000*(2**(attempt-1));
        console.log(`waiting ${delay/1000} seconds before retry...`);
        await new Promise(resolve=>setTimeout(resolve,delay));
    }
}
app.get("/api/weather",async(req,res)=>{
    try{
        const city=req.query.city;
        if(!city || !city.trim())
        {
            return res.status(400).json({error:"Please provide a city name."});
        }
        const geoUrl=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
        const geoResponse=await fetchWithRetry(geoUrl);
        if(!geoResponse.ok)
        {
            throw new Error("Unable to connect to geocoding service.");
        }
        const geoData=await geoResponse.json();
        if(!geoData.results||geoData.results.length===0)
        {
            return res.status(404).json({error:"City not found. Please enter a valid city name."});
        }
        const location = geoData.results[0];
        const latitude=location.latitude;
        const longitude=location.longitude;
        const cityName=location.name;
        const countryName=location.country;

        const weatherUrl=`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
        const weatherResponse=await fetchWithRetry(weatherUrl);
        if(!weatherResponse.ok)
        {
            console.log("Weather API status : ", weatherResponse.status);
            console.log("Weather API status Text:", weatherResponse.statusText);
            const errorBody=await weatherResponse.text();
            console.log("Weather API error Response:", errorBody);
            throw new Error("Unable to connect to weather service.");
        }
        const weatherData=await weatherResponse.json();
        const current=weatherData.current;

        let aqiValue=null;
        let aqiStatus="Unavailable";
        try{
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi&timezone=auto`;
            const aqiResponse=await fetchWithRetry(aqiUrl);
            const aqiData=await aqiResponse.json();
            if(aqiResponse.ok && aqiData.current)
            {
                aqiValue=aqiData.current.us_aqi;
                if(aqiValue!==null && aqiValue!==undefined)
                {
                    if(aqiValue<=50){aqiStatus="Good";}
                    else if(aqiValue<=100){aqiStatus="Moderate";}
                    else if(aqiValue<=150){aqiStatus= "Unhealthy for Sensitive Groups";}
                    else if(aqiValue<=200){aqiStatus= "Unhealthy";}
                    else  if(aqiValue<=300){aqiStatus= "Very Unhealthy";}
                    else {aqiStatus= "Hazardous";}
                }
            }
        }
        catch(error)
        {
            console.error("AQI API Error:", error.messsage);
        }

        function getWeatherCondition(code)
        {
            if(code===0){return "Clear sky";}
            if([1,2,3].includes(code)){return "Partly Cloudy";}
            if([45,48].includes(code)){return "Foggy";}
            if([51,53,55,56,57].includes(code)){return "Drizzle";}
            if([61,63,65,66,67,80,81,82].includes(code)){return "Rainy";}
            if([71,73,75,77,85,86].includes(code)){return "Snowy";}
            if([95,96,99].includes(code)){return "Thunderstorm";}
            return "Unknown";
        }

        res.json({
            city:cityName,
            country:countryName,
            temperature:current.temperature_2m,
            condition:getWeatherCondition(current.weather_code),
            humidity:current.relative_humidity_2m,
            windSpeed:current.wind_speed_10m,
            aqi:aqiValue,
            aqiStatus:aqiStatus
        });
    }
    catch(error)
    {
        console.error("weather Api error:",error);
        res.status(500).json({error:"Unable to get weather information. Please try again later."});
    }
});

app.listen(PORT,()=>{
    console.log(`Server is running on port http://localhost:${PORT}`);
});