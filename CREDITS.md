# Lowell campus simulator · data register

Local unofficial project. Reference review and extracts dated December 15, 2026. The browser loads static local assets. The map is unsuitable for navigation, accessibility planning, water safety or construction.

|Source|Use and terms|Limits|
|---|---|---|
|[OpenStreetMap contributors](https://www.openstreetmap.org/copyright)|© OpenStreetMap contributors. The supplied map and derived geographic database are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See client/data/lowell.json and routes.json.|Original import date unknown. Faces retain footprint IDs. Route schedules and vehicle occupancy are simulated.|
|[USGS 3DEP](https://www.usgs.gov/3d-elevation-program) and [2021 Central and Eastern Massachusetts EPT](https://usgs-lidar-public.s3.amazonaws.com/MA_CentralEastern_1_2021/ept.json)|Federal public data. [USGS acknowledgment](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). Class 2 ground, 5 vegetation, 6 buildings, 9 water and 17 bridge decks.|USGS collection label 2021. No independent check of geoid or vertical datum. Elevations used only within this source.|
|[MassGIS 2023 aerial photography](https://www.mass.gov/info-details/massgis-data-2023-aerial-imagery)|Public Commonwealth data. Spring RGB service at zoom 17 for ground variation. Higher-resolution inspection of Riverside, Pawtucket Dam, LeLacheur, University Crossing and North Garage. Only bounded local brightness deviations are distributed in tone.png.|No source photos bundled. Roof and seating detail inferred. No claim of 15 cm accuracy from resampled tiles.|
|[MassGIS building structures](https://www.mass.gov/info-details/massgis-data-building-structures-2-d)|Public Commonwealth data for overlap diagnostics. The browser uses the original footprints.|Source dates vary by feature. Best single overlap includes possible multipart or roof-overhang mismatches.|
|[Facilities building codes](https://www.uml.edu/facilities/building-codes.aspx), [campus map](https://www.uml.edu/apps/campus-map.aspx), [parking](https://www.uml.edu/ucaps/parking/locations/campus-maps.aspx), [day shuttles](https://www.uml.edu/student-services/transportation-services/day-shuttle/)|Directory facts and reference links. Local procedural geometry.|No affiliation. The locations of accessible stalls, routes, operating hours and entrances are unverified.|
|[Lowell National Historical Park](https://www.nps.gov/lowe/) and [Pawtucket Dam archive](https://www.loc.gov/resource/hhh.ma1173.photos/?sp=2)|Historical context. Spill alignment uses the mapped boundary and spring aerial.|Foam and flow are illustrative. No hydrodynamic model.|
|[Open-Meteo](https://open-meteo.com/en/docs/elevation-api), Copernicus DEM GLO-90|Legacy heights preserved in lowell.json. Open-Meteo CC BY 4.0.|The current runtime substitutes USGS relief.|
|Three.js r170, BufferGeometryUtils and the starter toolkit|MIT. See client/vendor/LICENSE and client/toolkit-LICENSE.txt.|Browser uses WebGL2. Original geometry, shader art, avatar, vehicle and procedural material code. Barlow is bundled separately.|
|Development tools|Playwright (Apache 2.0), NumPy and SciPy (BSD), requests (Apache 2.0), laspy (BSD), lazrs (Apache 2.0), Shapely (BSD), Pillow (HPND), Astral (Apache 2.0).|Excluded from dist.|

## Reading the derived layers

Coordinates use eastward x, southward z, upward y in metres, centered at 42.6485 N, 71.3195 W. Inverse EPSG:3857 to geographic coordinates, then the import's local approximation of 111320 cos(latitude) east and 110574 north per degree. The native cloud height minus 31 m defines scene y. The two grids in relief.bin are signed little-endian centimetres, 481 × 481, ordered ground including deck then water. Local class-9 medians use the mapped water body. Bed depth 5.5 m, underside thickness about 1.1 m, pier spacing and bank slopes are modeled.

In survey.json the roof record for each original ID contains estimated height at the 75th percentile, occupied class-6 cells and total footprint cells. Low support falls back to imported heights. The four main custom landmarks retain bespoke massing. Upper sections are fitted rectangles and heights from clusters of elevated class-6 returns. Canopy records contain x, z and estimated crown height at 2 m local maxima. Mapped trees have priority and paving and buildings filter the candidates. Shape, species, pedestrian motion, lighting, signage, furniture, window rhythms and interior effects are artistic estimates. No street-level imagery or third-party game assets are distributed.

## Desktop additions

- The state aerial service listed above also informed the 25 crossing paint estimates. A sidewalk endpoint pair fills in part of an obscured crossing. Arrow shapes, centerlines, lane widths and wear are illustrative.
- The [MassGIS address layer](https://www.mass.gov/info-details/massgis-data-master-address-data-basic-address-points) provided point evidence for estimated search matches. [UMass Lowell’s notice](https://www.uml.edu/myuml/submissions/2026/2026-06-16-17-25-19-updating-the-meehan-student-center.aspx) supplied the Meehan name and address. No raw address export is included.
- The floating-point display options use the tone mapping routines in the existing Three.js distribution. Original mathematical material noise, procedural leaf art, vehicle shapes, bridge girder details and interior shading are illustrative.

## Entrance references

University [campus map photographs](https://www.uml.edu/apps/campus-map.aspx) and the [accessible entry map](https://www.uml.edu/facilities/accessibility-maps.aspx) informed the artwork. The entrance layer contains local model parameters keyed to the supplied OSM footprints. Source photos and raw university features are excluded. Gallery images are renders from the simulator.

## Interface and North Campus update

The River Hawks primary mark comes from [UMass Lowell Athletics](https://brand.uml.edu/our-brand-in-action/athletics). The mark belongs to the university. This simulator is unofficial. The interface, map and signs use [Barlow](https://fonts.google.com/specimen/Barlow) from Jeremy Tribby under the [SIL Open Font License](client/vendor/Barlow-OFL.txt). The grass texture is generated locally.

## Surrounding Lowell

The scenery in `client/data/skyline.json` uses the OpenStreetMap extract and its Riverview extension (© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0), the USGS survey and MassGIS aerial data listed above. Roof pitch, brightness and sightlines are estimates. The sampling includes ground and building occlusion and leaves out seasonal foliage. Siding, doors, window spacing and colors are illustrative. No household names or address data are added.

Reference views informed the upper silhouettes of [Lowell City Hall](https://lostnewengland.com/2015/07/city-hall-lowell-mass/), [St. Patrick’s](https://structurae.net/de/bauwerke/saint-patricks-church-1853-lowell), [Pollard Memorial Library](https://www.creativeground.org/profile/samuel-s-pollard-memorial-library-lowell-massachusetts) and the finishes of [River Place Towers](https://www.corporatehousing.com/ma/lowell/river-place-towers/223jkb8) and the [Ayotte garage](https://www.groupon.com/deals/parkwhiz-l-a-z-parking-549). The models contain no downloaded textures from these sources.

The loading footage and still are silent encodes of the owner-supplied UMass-Lowell-Hockey-Loop.mp4.
