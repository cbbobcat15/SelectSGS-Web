// Evaporation rate for evaporative condensers, from an air-side energy and moisture balance.
//
// The heat rejected (MBH) is carried off by the airflow. Entering air is defined by the design wet bulb and an assumed dry bulb;
// leaving air is taken as saturated, at the temperature whose enthalpy equals the entering enthalpy plus the heat rejected per
// pound of dry air. Water evaporated = dry air mass flow x (leaving humidity ratio - entering humidity ratio).
// Fan and pump heat are not included, and sea-level pressure is assumed.
(function () {
    "use strict";
    // Entering dry bulb is not an input, so it is the wet bulb plus this fixed spread until it becomes one.
    const assumedDryBulbSpreadF = 15;
    const atmosphericPressurePsia = 14.696;
    const poundsPerGallon = 8.34;

    // Saturation pressure of water (psia), ASHRAE Fundamentals (Hyland and Wexler), 32 F to 392 F.
    function saturationPressure(temperatureF) {
        const rankine = temperatureF + 459.67;
        return Math.exp(-1.0440397e4 / rankine - 1.129465e1 - 2.7022355e-2 * rankine + 1.289036e-5 * rankine ** 2 -
            2.4780681e-9 * rankine ** 3 + 6.5459673 * Math.log(rankine));
    }
    function saturatedHumidityRatio(temperatureF) {
        const pressure = saturationPressure(temperatureF);
        return 0.62198 * pressure / (atmosphericPressurePsia - pressure);
    }
    function enthalpy(temperatureF, humidityRatio) {
        return 0.24 * temperatureF + humidityRatio * (1061 + 0.444 * temperatureF);
    }
    function specificVolume(temperatureF, humidityRatio) {
        return 0.370486 * (temperatureF + 459.67) * (1 + 1.607858 * humidityRatio) / atmosphericPressurePsia;
    }

    // Gallons of water evaporated per hour (null when an input is missing or the leaving air is outside the table range).
    function calculateEvaporationRate({ wetBulbF, heatRejectionMbh, airflowCfm }) {
        if (![wetBulbF, heatRejectionMbh, airflowCfm].every(Number.isFinite) || heatRejectionMbh <= 0 || airflowCfm <= 0 ||
            wetBulbF < 32 || wetBulbF > 100) return null;
        const dryBulbF = wetBulbF + assumedDryBulbSpreadF;
        const saturatedAtWetBulb = saturatedHumidityRatio(wetBulbF);
        const enteringHumidity = ((1093 - 0.556 * wetBulbF) * saturatedAtWetBulb - 0.24 * (dryBulbF - wetBulbF)) /
            (1093 + 0.444 * dryBulbF - wetBulbF);
        const dryAirPoundsPerHour = airflowCfm * 60 / specificVolume(dryBulbF, enteringHumidity);
        const leavingEnthalpy = enthalpy(dryBulbF, enteringHumidity) + heatRejectionMbh * 1000 / dryAirPoundsPerHour;

        let low = wetBulbF;
        let high = 150;
        if (enthalpy(high, saturatedHumidityRatio(high)) < leavingEnthalpy) return null;
        for (let step = 0; step < 60; step++) {
            const middle = (low + high) / 2;
            if (enthalpy(middle, saturatedHumidityRatio(middle)) < leavingEnthalpy) low = middle;
            else high = middle;
        }
        const leavingTemperatureF = (low + high) / 2;
        const poundsPerHour = dryAirPoundsPerHour * (saturatedHumidityRatio(leavingTemperatureF) - enteringHumidity);
        if (!(poundsPerHour > 0)) return null;
        const gallonsPerHour = poundsPerHour / poundsPerGallon;
        return { gallonsPerHour, gallonsPerMinute: gallonsPerHour / 60, leavingTemperatureF, assumedDryBulbF: dryBulbF };
    }

    window.selectSgsEvaporationRate = { calculate: calculateEvaporationRate, assumedDryBulbSpreadF };
})();
