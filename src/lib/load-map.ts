// Native imports are cached by the browser. Keeping MapLibre outside the bundle
// prevents the worker URL lookup from pulling development builds into Next.
export async function loadMap(): Promise<typeof import('maplibre-gl')> {
  const url = '/vendor/maplibre-gl-' + process.env.NEXT_PUBLIC_MAP_VERSION + '.mjs';
  const maps: typeof import('maplibre-gl') = await import(/* webpackIgnore: true */ url);
  maps.setWorkerUrl('/vendor/maplibre-gl-worker-' + maps.getVersion() + '.mjs');
  return maps;
}
