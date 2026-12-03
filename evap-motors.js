// Fan motor lookup for the evaporator lines (PC, PF, PH, BTR and DT). The data comes from evap-motor-data.js.
(function () {
    const voltages = ["115/1/60", "208/1/60", "208/3/60", "230/1/60", "230/3/60", "380/3/60", "460/3/60", "575/3/60"];

    // Motor for a voltage and HP: { amps, description, wiring, rpm }. When one HP comes in several speeds, the speed closest
    // to the requested rpm is used. Returns undefined when the old motor table has no such motor.
    function find(line, voltage, hp, rpm) {
        const entries = window.selectSgsEvapMotorData?.[line];
        if (!entries) return undefined;
        let best;
        for (const [key, [amps, description, wiring]] of Object.entries(entries)) {
            const [entryVoltage, entryHp, entryRpm] = key.split("|");
            if (entryVoltage !== voltage || Math.abs(Number(entryHp) - Number(hp)) > 0.005) continue;
            const distance = Number.isFinite(Number(rpm)) ? Math.abs(Number(entryRpm) - Number(rpm)) : 0;
            if (!best || distance < best.distance) best = { distance, amps, description, wiring, rpm: Number(entryRpm) };
        }
        return best && { amps: best.amps, description: best.description, wiring: best.wiring, rpm: best.rpm };
    }

    // Voltages for which the selected unit's motor exists, in the order they are listed in the motor table.
    function availableVoltages(line, hp, rpm) {
        return voltages.filter(voltage => find(line, voltage, hp, rpm));
    }

    window.selectSgsEvapMotors = { voltages, find, availableVoltages };
})();
