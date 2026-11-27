# Data sources

Every file that enters the product gets a row in data/MANIFEST.md with the fetch time and
checksum. Raw files stay in data/raw (not committed).

| Source | What we take | Address | Licence and attribution | Space data? |
| --- | --- | --- | --- | --- |
| Copernicus EMS Rapid Mapping, activation EMSR756 | flood polygons (delineation) and graded road damage (grading), per area of interest | product list: https://rapidmapping.emergency.copernicus.eu/backend/dashboard-api/public-activations/?code=EMSR756 ; packages from each product's `downloadPath` | free reuse with source named: "Copernicus Emergency Management Service (© 2024 European Union), [EMSR756] <area>: <map type>" | yes, Copernicus service |
| GHSL population grid GHS-POP R2023A, epoch 2020 | estimated residents per 100 m cell | https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_POP_GLOBE_R2023A/ (tile R4_C20) | CC BY 4.0; cite Schiavina M., Freire S., Carioli A., MacManus K., doi:10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE | yes, Copernicus EMS exposure mapping |
| Global Flood Monitoring | Sentinel-1 flood extent, second observation or fallback | https://stac.eodc.eu/api/v1/collections/GFM (no account) | Copernicus EMS terms | yes |
| OpenStreetMap via Geofabrik | roads, bridges, places, facilities | https://download.geofabrik.de/europe/poland/ (opolskie, dolnoslaskie; dated file 240101 is the last before the flood) | ODbL, "© OpenStreetMap contributors" on the map and in the deck | no |

Facts to keep in mind:

- EMS files are EPSG:4326; GHSL is World Mollweide (ESRI:54009), nodata -200. Measure in
  EPSG:2180.
- Observation dates are in the EMS product list, not in the shapefiles.
- Nysa is area AOI03: products DEL_PRODUCT (15 Sep 2024, Sentinel-1), DEL_MONIT01 (18 Sep,
  Sentinel-2), DEL_MONIT02 (21 Sep). Stronie Slaskie is AOI19 and Ladek-Zdroj AOI18, both
  with grading products that contain the layer `transportationL` (`damage_gra`).
- A road under a flood polygon is "potentially impassable", not "closed". The population grid
  is a model: say "estimated residents".
- `amenity=hospital` in OSM is not the same as emergency care: the target list is curated by
  hand.
- Build the road graph from shared nodes, so bridges do not connect to the roads below them.
