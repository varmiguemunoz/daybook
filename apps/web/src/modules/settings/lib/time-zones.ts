export interface ZoneOption {
  zone: string;
  region: string;
  city: string;
  offsetMinutes: number;
  label: string;
  search: string;
}

const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

function offsetMinutes(zone: string, at: number): number {
  let formatter = offsetFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' });
    offsetFormatters.set(zone, formatter);
  }
  const name = formatter.formatToParts(at).find(part => part.type === 'timeZoneName')?.value ?? 'GMT';
  const match = name.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === '-' ? -minutes : minutes;
}

export function offsetLabel(minutes: number): string {
  const sign = minutes < 0 ? '−' : '+';
  const hours = String(Math.floor(Math.abs(minutes) / 60)).padStart(2, '0');
  const rest = String(Math.abs(minutes) % 60).padStart(2, '0');
  return `(UTC${sign}${hours}:${rest})`;
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function cityOf(zone: string): string {
  return (zone.split('/').at(-1) ?? zone).replace(/_/g, ' ');
}

function supportedZones(): string[] {
  const zones = Intl.supportedValuesOf('timeZone');
  return zones.includes('UTC') ? zones : ['UTC', ...zones];
}

export function zoneOption(zone: string, at = Date.now()): ZoneOption {
  const minutes = offsetMinutes(zone, at);
  const city = cityOf(zone);
  const region = zone.includes('/') ? (zone.split('/')[0] ?? 'Etc') : 'Etc';
  const label = `${offsetLabel(minutes)} ${city}`;
  return { zone, region, city, offsetMinutes: minutes, label, search: normalize(`${label} ${zone}`) };
}

export function allZoneOptions(at = Date.now()): ZoneOption[] {
  return supportedZones()
    .map(zone => zoneOption(zone, at))
    .toSorted((a, b) => a.region.localeCompare(b.region) || a.offsetMinutes - b.offsetMinutes || a.city.localeCompare(b.city));
}

export function groupByRegion(options: ZoneOption[]): Array<[string, ZoneOption[]]> {
  const groups = new Map<string, ZoneOption[]>();
  for (const option of options) groups.set(option.region, [...(groups.get(option.region) ?? []), option]);
  return [...groups.entries()];
}
