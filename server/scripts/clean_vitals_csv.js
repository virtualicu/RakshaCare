import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT_CSV = path.resolve(__dirname, '../data/human_vital_signs_dataset_2024.csv');
const OUTPUT_JSON = path.resolve(__dirname, '../data/vitals_sample.json');
const MAX_ROWS = 100;

const toFahrenheit = (celsius) => parseFloat(((celsius * 9) / 5 + 32).toFixed(1));
const roundTo = (val, decimals = 1) => parseFloat(Number(val).toFixed(decimals));

async function cleanVitalsCsv() {
    if (!fs.existsSync(INPUT_CSV)) {
        throw new Error(`CSV file not found at ${INPUT_CSV}`);
    }

    const stream = fs.createReadStream(INPUT_CSV, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    let headers = null;
    const cleanedRows = [];

    for await (const line of rl) {
        if (!line.trim()) continue;

        const cols = line.split(',').map((c) => c.trim());
        if (!headers) {
            headers = cols;
            continue;
        }

        const row = Object.fromEntries(headers.map((h, idx) => [h, cols[idx]]));

        const heartRate = Math.round(Number(row['Heart Rate']));
        const respiratoryRate = Math.round(Number(row['Respiratory Rate']));
        const tempC = Number(row['Body Temperature']);
        const spo2 = roundTo(row['Oxygen Saturation'], 1);
        const systolic = Math.round(Number(row['Systolic Blood Pressure']));
        const diastolic = Math.round(Number(row['Diastolic Blood Pressure']));
        const hrv = roundTo(row['Derived_HRV'], 4);
        const pulsePressure = Math.round(Number(row['Derived_Pulse_Pressure']));
        const map = roundTo(row['Derived_MAP'], 1);

        const numericValues = [heartRate, respiratoryRate, tempC, spo2, systolic, diastolic, hrv, pulsePressure, map];
        if (numericValues.some((n) => Number.isNaN(n))) {
            continue;
        }

        cleanedRows.push({
            heartRate,
            respiratoryRate,
            temperature: toFahrenheit(tempC),
            spo2,
            systolic,
            diastolic,
            hrv,
            pulsePressure,
            map,
        });

        if (cleanedRows.length >= MAX_ROWS) {
            break;
        }
    }

    rl.close();
    stream.destroy();

    fs.writeFileSync(OUTPUT_JSON, JSON.stringify(cleanedRows, null, 2), 'utf8');
    console.log(`Cleaned ${cleanedRows.length} vital rows into ${OUTPUT_JSON}`);
}

cleanVitalsCsv().catch((err) => {
    console.error('Failed to clean CSV:', err);
    process.exit(1);
});

