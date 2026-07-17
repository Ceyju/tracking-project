import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMapEvents } from 'react-leaflet';

function markerIcon(status = 'active', selected = false) {
    const colors = { delivered: '#15803D', failed: '#C81E1E', needs_reassignment: '#A16207', offered: '#A16207', active: '#000000', in_transit: '#000000' };
    const color = selected ? '#FF3000' : (colors[status] ?? '#000000');
    return L.divIcon({
        className: '',
        html: `<span style="display:block;width:${selected ? 24 : 18}px;height:${selected ? 24 : 18}px;background:${color};border:4px solid #fff;box-shadow:0 0 0 2px #000"></span>`,
        iconSize: [selected ? 24 : 18, selected ? 24 : 18],
        iconAnchor: [selected ? 12 : 9, selected ? 12 : 9],
    });
}

function PinEvents({ onChange }) {
    useMapEvents({ click: (event) => onChange?.({ latitude: event.latlng.lat, longitude: event.latlng.lng }) });
    return null;
}

export default function OperationsMap({
    markers = [],
    selectedId,
    center = [14.5995, 120.9842],
    zoom = 12,
    tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution = '© OpenStreetMap contributors',
    className = 'h-[420px]',
    path = [],
    onMarkerClick,
    editablePin,
    onPinChange,
}) {
    const validCenter = center?.every?.((value) => Number.isFinite(Number(value))) ? center.map(Number) : [14.5995, 120.9842];
    return (
        <div className={`relative border-2 border-black bg-muted ${className}`}>
            <MapContainer center={validCenter} zoom={zoom} scrollWheelZoom className="h-full w-full" zoomControl>
                <TileLayer url={tileUrl} attribution={attribution} />
                <PinEvents onChange={onPinChange} />
                {markers.filter((marker) => marker.latitude && marker.longitude).map((marker) => (
                    <Marker key={marker.id} position={[Number(marker.latitude), Number(marker.longitude)]} icon={markerIcon(marker.status, String(marker.id) === String(selectedId))} eventHandlers={{ click: () => onMarkerClick?.(marker) }}>
                        <Popup><strong>{marker.label}</strong><br />{marker.detail}</Popup>
                    </Marker>
                ))}
                {editablePin?.latitude && editablePin?.longitude && <Marker position={[Number(editablePin.latitude), Number(editablePin.longitude)]} icon={markerIcon('active', true)} draggable eventHandlers={{ dragend: (event) => { const point = event.target.getLatLng(); onPinChange?.({ latitude: point.lat, longitude: point.lng }); } }} />}
                {path.length > 1 && <Polyline positions={path.map((point) => [Number(point.latitude), Number(point.longitude)])} pathOptions={{ color: '#000', weight: 4 }} />}
            </MapContainer>
            <div className="pointer-events-none absolute left-0 top-0 z-[500] border-b-2 border-r-2 border-black bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-wider">Live operational map</div>
        </div>
    );
}
