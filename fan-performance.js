// Fan speed and brake horsepower for CF and FL evaporators.
//
//   Total static pressure = internal air pressure drop + external static pressure (ESP)
//
// The internal air pressure drop comes from the catalogue's "Internal Air Pressure Drop" table (dry coil, by tube diameter,
// rows deep, fins per inch and face velocity), increased 25% for a medium frosted coil or 10% for a wet coil.
// Fan RPM and bhp come from the model's fan performance table, interpolated on airflow (CFM) and total static pressure.
// Table bhp is for the whole unit (all fans); RPM is per fan.
(function () {
    const dataFor = productLine => productLine === "FL" ? window.selectSgsFlFanData : window.selectSgsCfFanData;

    function interpolate(points, x) {
        // points: [[x, y], ...] sorted by x. Returns null outside the range.
        if (!points.length || x < points[0][0] - 1e-9 || x > points[points.length - 1][0] + 1e-9) return null;
        for (let index = 1; index < points.length; index++) {
            const [x0, y0] = points[index - 1];
            const [x1, y1] = points[index];
            if (x <= x1 + 1e-9) return x1 === x0 ? y0 : y0 + (y1 - y0) * (x - x0) / (x1 - x0);
        }
        return points[points.length - 1][1];
    }

    function internalPressureDrop(data, unit) {
        const tubeKey = unit.tube === "E" ? "1" : "3/4";
        const byVelocity = data.internalPressureDrop?.[tubeKey]?.[String(unit.rowsDeep)]?.[String(unit.finsPerInch)];
        if (!byVelocity) return null;
        const points = Object.entries(byVelocity).map(([velocity, drop]) => [Number(velocity), drop]).sort((a, b) => a[0] - b[0]);
        const velocity = unit.faceVelocityFpm;
        // The table spans 450-800 FPM; extend the nearest segment slightly rather than failing just outside it.
        let dry = interpolate(points, velocity);
        if (dry === null) {
            const [a, b] = velocity < points[0][0] ? [points[0], points[1]] : [points[points.length - 2], points[points.length - 1]];
            dry = Math.max(0, a[1] + (b[1] - a[1]) * (velocity - a[0]) / (b[0] - a[0]));
        }
        const factor = unit.coilRatingCondition === "WET" ? data.wetCoilFactor : data.frostedCoilFactor;
        return { dry, factor, drop: dry * factor };
    }

    function fanLookup(data, model, cfm, tsp) {
        const rows = data.fanTables?.[model];
        if (!rows) return null;
        const columns = data.totalStaticPressures;
        // For each airflow row, the RPM and bhp at this total static pressure (only inside the printed columns).
        const atPressure = rows.map(row => {
            const points = columns.map((pressure, index) => row.cells[index] ? [pressure, row.cells[index][0], row.cells[index][1]] : null).filter(Boolean);
            // Below the lowest printed pressure column the first column is used (slightly conservative).
            const pressure = points.length && tsp < points[0][0] ? points[0][0] : tsp;
            const rpm = interpolate(points.map(p => [p[0], p[1]]), pressure);
            const bhp = interpolate(points.map(p => [p[0], p[2]]), pressure);
            return rpm === null ? null : { cfm: row.cfm, rpm, bhp };
        }).filter(Boolean);
        if (!atPressure.length) return { status: "pressure" };
        const rpm = interpolate(atPressure.map(r => [r.cfm, r.rpm]), cfm);
        const bhp = interpolate(atPressure.map(r => [r.cfm, r.bhp]), cfm);
        if (rpm === null) return { status: "airflow" };
        return { status: "ok", rpm, bhp };
    }

    function calculate(unit, esp) {
        const data = dataFor(unit.productLine);
        if (!data || !Number.isFinite(esp) || !Number.isFinite(unit.airFlowCfm) || !Number.isFinite(unit.faceVelocityFpm)) return null;
        const fanModel = `${unit.fans}${unit.fanSize}-${String(unit.faceArea).padStart(2, "0")}`;
        const internal = internalPressureDrop(data, unit);
        if (!internal) return { status: "no-internal-data" };
        const tsp = internal.drop + esp;
        const result = {
            internalDrop: internal.drop,
            internalDry: internal.dry,
            internalFactor: internal.factor,
            esp,
            tsp,
            fanModel,
            motorHpTotal: Number.isFinite(unit.fans * unit.fanHp) ? unit.fans * unit.fanHp : null
        };
        const fan = fanLookup(data, fanModel, unit.airFlowCfm, tsp);
        if (!fan) return { ...result, status: "no-fan-data" };
        if (fan.status !== "ok") return { ...result, status: fan.status === "pressure" ? "pressure-out-of-range" : "airflow-out-of-range" };
        const bhpTotal = fan.bhp;
        return {
            ...result,
            status: "ok",
            rpm: fan.rpm,
            bhpTotal,
            bhpPerFan: bhpTotal / unit.fans,
            belowTableMinimum: tsp < data.totalStaticPressures[0],
            overMotor: result.motorHpTotal !== null && bhpTotal > result.motorHpTotal + 1e-9
        };
    }

    window.selectSgsFanPerformance = { calculate };
})();
