import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMapEvents } from 'react-leaflet';

function markerIcon(marker = {}, selected = false) {
    const alert = ['failed', 'needs_reassignment'].includes(marker.status);
    const complete = marker.status === 'delivered';
    const label = marker.initials || (marker.kind === 'rider' ? 'FM' : marker.kind === 'office' ? 'HQ' : 'D');
    const size = selected ? 36 : 28;
    return L.divIcon({
        className: '',
        html: `<span class="ops-marker${selected ? ' is-selected' : ''}${alert ? ' is-alert' : ''}${complete ? ' is-complete' : ''}"><span>${label}</span></span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
}

function PinEvents({ onChange }) {
    useMapEvents({ click: (event) => onChange?.({ latitude: event.latlng.lat, longitude: event.latlng.lng }) });
    return null;
}

export default function OperationsMap({
    markers = [], selectedId, center = [14.5995, 120.9842], zoom = 12,
    tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution = '© OpenStreetMap contributors',
    className = 'h-[420px]', path = [], onMarkerClick, editablePin, onPinChange,
    label = 'Live operational map', mode = 'Live network',
}) {
    const validCenter = center?.every?.((value) => Number.isFinite(Number(value))) ? center.map(Number) : [14.5995, 120.9842];
    return (
        <div className={`operations-map map-grid-pattern relative overflow-hidden border border-console-line bg-console ${className}`}>
            <MapContainer center={validCenter} zoom={zoom} scrollWheelZoom className="h-full w-full" zoomControl>
                <TileLayer url={tileUrl} attribution={attribution} />
                <PinEvents onChange={onPinChange} />
                {markers.filter((marker) => marker.latitude && marker.longitude).map((marker) => (
                    <Marker key={marker.id} position={[Number(marker.latitude), Number(marker.longitude)]} icon={markerIcon(marker, String(marker.id) === String(selectedId))} eventHandlers={{ click: () => onMarkerClick?.(marker) }}>
                        <Popup><p className="font-mono text-[9px] uppercase tracking-widest text-black/55">{marker.kind || 'Delivery'} / {marker.status || 'active'}</p><strong className="mt-1 block font-display text-xl uppercase">{marker.label}</strong><span className="text-xs">{marker.detail}</span></Popup>
                    </Marker>
                ))}
                {editablePin?.latitude && editablePin?.longitude && <Marker position={[Number(editablePin.latitude), Number(editablePin.longitude)]} icon={markerIcon({ kind: 'pin', initials: 'P' }, true)} draggable eventHandlers={{ dragend: (event) => { const point = event.target.getLatLng(); onPinChange?.({ latitude: point.lat, longitude: point.lng }); } }} />}
                {path.length > 1 && <Polyline positions={path.map((point) => [Number(point.latitude), Number(point.longitude)])} pathOptions={{ color: '#D4942F', weight: 4, opacity: .95, dashArray: '10 8' }} />}
            </MapContainer>
            <div className="pointer-events-none absolute right-3 top-3 z-[500] border border-console-line bg-console/90 px-3 py-2 text-paper"><p className="font-mono text-[8px] uppercase tracking-[.2em] text-signal">{mode}</p><p className="mt-1 font-display text-lg font-semibold uppercase tracking-wide">{label}</p></div>
            <div className="pointer-events-none absolute bottom-6 right-3 z-[500] flex items-center gap-2 border border-console-line bg-console/90 px-3 py-2 font-mono text-[8px] uppercase tracking-widest text-paper"><span className="h-2 w-2 animate-signal-pulse bg-signal" />Telemetry active</div>
        </div>
    );
}
