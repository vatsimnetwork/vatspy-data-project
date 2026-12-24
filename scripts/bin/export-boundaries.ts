import {readFileSync, writeFileSync} from 'node:fs';
import type {FeatureCollection, MultiPolygon} from 'geojson';

type BoundaryProperties = {
    id: string;
    oceanic: '0' | '1';
    label_lat: string;
    label_lon: string;
};

const source = new URL('../../Boundaries.geojson', import.meta.url);
const destination = new URL('../../FIRBoundaries.dat', import.meta.url);
const boundaries: FeatureCollection<MultiPolygon, BoundaryProperties> = JSON.parse(readFileSync(source, 'utf8'));
const seen = new Set<string>();
const lines: string[] = [];

for (const {properties, geometry} of boundaries.features) {
    const {id, oceanic, label_lat, label_lon} = properties;
    const key = `${id}|${oceanic}`;
    // FIRBoundaries.dat stores one exterior ring per record.
    for (const [ring] of geometry.coordinates) {
        let minLat = Infinity;
        let minLon = Infinity;
        let maxLat = -Infinity;
        let maxLon = -Infinity;
        for (const [lon, lat] of ring) {
            minLat = Math.min(minLat, lat);
            minLon = Math.min(minLon, lon);
            maxLat = Math.max(maxLat, lat);
            maxLon = Math.max(maxLon, lon);
        }

        const header = [
            id, oceanic, Number(seen.has(key)), ring.length,
            minLat, minLon, maxLat, maxLon, label_lat, label_lon,
        ];
        lines.push(header.join('|'));
        for (const [lon, lat] of ring) {
            lines.push(`${lat.toFixed(6)}|${lon.toFixed(6)}`);
        }
        seen.add(key);
    }
}

if (!lines.length) throw new Error('No boundaries to export');
writeFileSync(destination, lines.join('\n') + '\n');
