// Moisture removal for evaporators, from the SGS Moisture Removal Calculator.
//
// Entering air: the room dry bulb at a fixed relative humidity. Leaving air: saturated at the temperature the coil capacity
// cools the airflow to (leaving F = entering F - BTUH / (1.07 x CFM)). Water removed = air mass x humidity ratio drop,
// with the calculator's fixed air density of 0.094 lb/ft3 (the -30 F density, to estimate removal on the high end).
(function () {
    "use strict";

    // Relative humidity used for every selection until it becomes an input.
    const enteringRelativeHumidityPercent = 75;
    // Saturation pressure of water (psia) at each whole degree F from -80 F to 200 F (Psychrometric Data sheet).
    const firstTemperatureF = -80;
    const saturationPressurePsia = [0.000116, 0.000125, 0.000135, 0.000145, 0.000157, 0.000169, 0.000182, 0.000196, 0.000211, 0.000227, 0.000244, 0.000263, 0.000283, 0.000304, 0.000326, 0.00035, 0.000376, 0.000404, 0.000433, 0.000464, 0.000498, 0.000533, 0.000571, 0.000612, 0.000655, 0.000701, 0.000749, 0.000801, 0.000857, 0.000916, 0.000978, 0.001045, 0.001115, 0.001191, 0.00127, 0.001355, 0.001445, 0.00154, 0.001641, 0.001749, 0.001862, 0.001983, 0.002111, 0.002246, 0.002389, 0.002541, 0.002701, 0.002871, 0.003051, 0.003241, 0.003442, 0.003654, 0.003878, 0.004115, 0.004365, 0.004629, 0.004908, 0.005202, 0.005512, 0.005839, 0.006184, 0.006548, 0.006932, 0.007335, 0.007761, 0.008209, 0.008681, 0.009177, 0.0097, 0.010249, 0.010827, 0.011435, 0.012075, 0.012747, 0.013453, 0.014194, 0.014974, 0.015792, 0.016651, 0.017553, 0.018499, 0.019492, 0.020533, 0.021625, 0.02277, 0.023971, 0.025229, 0.026547, 0.027929, 0.029375, 0.03089, 0.032476, 0.034136, 0.035874, 0.037692, 0.039593, 0.041582, 0.043662, 0.045837, 0.048109, 0.050485, 0.052967, 0.05556, 0.058268, 0.061096, 0.064048, 0.06713, 0.070347, 0.073704, 0.077206, 0.080858, 0.084668, 0.08865, 0.09229, 0.09607, 0.09998, 0.10403, 0.10823, 0.11258, 0.11708, 0.12173, 0.12656, 0.13155, 0.13671, 0.14205, 0.14757, 0.15328, 0.15919, 0.1653, 0.17161, 0.17813, 0.18487, 0.19184, 0.19903, 0.20646, 0.21414, 0.22206, 0.23024, 0.23868, 0.2474, 0.25639, 0.26567, 0.27524, 0.28511, 0.29529, 0.30579, 0.31662, 0.32777, 0.33927, 0.35113, 0.36334, 0.37592, 0.38889, 0.40224, 0.41599, 0.43015, 0.44473, 0.45973, 0.47518, 0.49108, 0.50744, 0.52427, 0.54159, 0.5594, 0.57772, 0.59656, 0.61593, 0.63585, 0.65632, 0.67736, 0.69899, 0.72122, 0.74405, 0.76751, 0.79161, 0.81636, 0.84178, 0.86788, 0.89468, 0.9222, 0.95044, 0.97943, 1.00917, 1.0397, 1.07102, 1.10315, 1.13611, 1.16992, 1.20459, 1.24014, 1.2766, 1.31397, 1.35228, 1.39155, 1.43179, 1.47304, 1.5153, 1.5586, 1.60296, 1.64839, 1.69493, 1.74259, 1.7914, 1.84137, 1.89254, 1.94492, 1.99853, 2.05341, 2.10957, 2.16704, 2.22584, 2.286, 2.34754, 2.4105, 2.47489, 2.54074, 2.60809, 2.67694, 2.74735, 2.81932, 2.89289, 2.9681, 3.04496, 3.1235, 3.20377, 3.28578, 3.36957, 3.45516, 3.5426, 3.6319, 3.72311, 3.81626, 3.91137, 4.00849, 4.10764, 4.20885, 4.31218, 4.41764, 4.52527, 4.63511, 4.7472, 4.8616, 4.9783, 5.0973, 5.2187, 5.3426, 5.4689, 5.5978, 5.7292, 5.8632, 5.9998, 6.139, 6.281, 6.4258, 6.5733, 6.7237, 6.8769, 7.0331, 7.1922, 7.3544, 7.5196, 7.6879, 7.8593, 8.0339, 8.2118, 8.393, 8.5775, 8.7653, 8.9566, 9.1514, 9.3497, 9.5515, 9.757, 9.9662, 10.1791, 10.3958, 10.6163, 10.8407, 11.069, 11.3013, 11.5376];
    const atmosphericPressurePsia = 14.696;
    const airDensityLbPerCuFt = 0.094;

    function saturationPressure(temperatureF) {
        const lastIndex = saturationPressurePsia.length - 1;
        const position = Math.min(Math.max(temperatureF - firstTemperatureF, 0), lastIndex);
        const index = Math.min(Math.floor(position), lastIndex - 1);
        // Straight-line interpolation between the table's whole-degree values.
        return saturationPressurePsia[index] + (position - index) * (saturationPressurePsia[index + 1] - saturationPressurePsia[index]);
    }

    function humidityRatio(vaporPressurePsia) {
        return 0.621945 * (vaporPressurePsia / (atmosphericPressurePsia - vaporPressurePsia));
    }

    // Pounds of water removed per hour (0 when the leaving air is not drier than the entering air).
    function calculateMoistureRemoval({ dryBulbF, airflowCfm, capacityBtuh, relativeHumidityPercent = enteringRelativeHumidityPercent }) {
        if (![dryBulbF, airflowCfm, capacityBtuh].every(Number.isFinite) || airflowCfm <= 0 || capacityBtuh <= 0) return null;
        const entering = humidityRatio(saturationPressure(dryBulbF) * relativeHumidityPercent / 100);
        const leavingTemperatureF = dryBulbF - capacityBtuh / (1.07 * airflowCfm);
        const leaving = humidityRatio(saturationPressure(leavingTemperatureF));
        const removed = airDensityLbPerCuFt * airflowCfm * (leaving - entering) * 60;
        return { poundsPerHour: removed < 0 ? -removed : 0, leavingTemperatureF, relativeHumidityPercent };
    }

    window.selectSgsMoistureRemoval = { calculate: calculateMoistureRemoval, relativeHumidityPercent: enteringRelativeHumidityPercent };
})();
