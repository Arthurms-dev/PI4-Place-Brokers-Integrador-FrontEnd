import { useEffect, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, useMap } from "react-leaflet";
import { MapTiles } from "@/components/map/MapTiles";

const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const ponto = (item, ativo) =>
  L.divIcon({
    className: "",
    html: `<span class="pb-ponto${ativo ? " pb-ponto-ativo" : ""}">${ativo ? `<b>${escapar(item.title)}</b>` : ""}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });

function Enquadrar({ itens, foco, margem }) {
  const mapa = useMap();
  useEffect(() => {
    mapa.fitBounds(itens.map((i) => [i.lat, i.lng]), { paddingTopLeft: [50, 60], paddingBottomRight: margem, maxZoom: 15, animate: false });
    // Só ao abrir a cidade: depois disso quem manda no mapa é a pessoa.
  }, [mapa]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const item = itens.find((i) => i.id === foco);
    if (item) mapa.panInside([item.lat, item.lng], { paddingTopLeft: [70, 80], paddingBottomRight: margem });
  }, [mapa, itens, foco]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** O mapa com as ruas (OpenStreetMap) nas cores da noite da Place, com cada imóvel no endereço exato. */
export default function MapaDaCidade({ itens, foco, onEscolher, largo }) {
  // No PC, o painel da cidade cobre a direita do mapa.
  const margem = useMemo(() => (largo ? [Math.max(430, (window.innerWidth - 1280) / 2 + 430), 60] : [50, 50]), [largo]);
  return (
    <MapContainer center={[itens[0].lat, itens[0].lng]} zoom={12} scrollWheelZoom={false} dragging={!L.Browser.mobile} className="pb-mapa-ruas absolute! inset-0">
      <MapTiles />
      <Enquadrar itens={itens} foco={foco} margem={margem} />
      {itens.map((item) => (
        <Marker key={item.id} position={[item.lat, item.lng]} icon={ponto(item, item.id === foco)} title={item.title} alt={item.title}
          zIndexOffset={item.id === foco ? 1000 : 0} eventHandlers={{ click: () => onEscolher(item.id) }} />
      ))}
    </MapContainer>
  );
}
