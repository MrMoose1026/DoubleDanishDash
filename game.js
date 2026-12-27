import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
                                                       
// ========================================
// DOUBLE DANISH DASH
// Prototype 001: The Bowl Awakens
// ========================================

const container = document.getElementById('game-container');
const statusText = document.getElementById('game-status');

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 25, 65);

// CAMERA
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(0, 4, 9);

// RENDERER
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xffffff, 0x776655, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 3);
sunlight.position.set(-5, 10, 7);
sunlight.castShadow = true;
scene.add(sunlight);

// =========================
// WORLD DIMENSIONS
// =========================

const worldBounds = {
    minX: -100,
    maxX: 100,
    minZ: -245,
    maxZ: 100
};

const worldWidth =
    worldBounds.maxX - worldBounds.minX;

const worldLength =
    worldBounds.maxZ - worldBounds.minZ;

const worldCenterX =
    (worldBounds.minX + worldBounds.maxX) / 2;

const worldCenterZ =
    (worldBounds.minZ + worldBounds.maxZ) / 2;

// GROUND

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(
        worldWidth,
        worldLength
    ),
    new THREE.MeshStandardMaterial({
        color: 0x73b85b
    })
);

ground.rotation.x = -Math.PI / 2;

ground.position.set(
    worldCenterX,
    -0.05,
    worldCenterZ
);

ground.receiveShadow = true;

scene.add(ground);

// RESIDENTIAL ROADS
const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x45494d,
    roughness: 1
});

const lineMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4e6a0,
    roughness: 1
});

const roadWidth = 12;
const roadLength = 144;
const streetCount = 5;
const housesPerSide = 10;

const streetSpacing = 42;
const houseSpacing = 12;

for (let street = 0; street < 5; street++) {
    const streetX =
        (street - (streetCount - 1) / 2) * streetSpacing;

    // Road surface
    const road = new THREE.Mesh(
        new THREE.PlaneGeometry(roadWidth, roadLength),
        roadMaterial
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(streetX, 0, 0);
    road.receiveShadow = true;
    scene.add(road);

    // Center line
    const centerLine = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, roadLength - roadWidth),
        lineMaterial
    );

    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(streetX, 0.012, 0);
    scene.add(centerLine);
}


 // CONNECTOR ROADS — JOIN ALL FIVE RESIDENTIAL STREETS
const connectorLength = worldWidth;

const connectorPositions = [
    -roadLength / 2,
    roadLength / 2
];

for (const connectorZ of connectorPositions) {
    // Connector road surface
    const connectorRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(connectorLength, roadWidth),
        roadMaterial
    );

    connectorRoad.rotation.x = -Math.PI / 2;
    connectorRoad.position.set(0, 0, connectorZ);
    connectorRoad.receiveShadow = true;
    scene.add(connectorRoad);

    // Connector road center line
    const connectorLine = new THREE.Mesh(
        new THREE.PlaneGeometry(connectorLength, 0.12),
        lineMaterial
    );

    connectorLine.rotation.x = -Math.PI / 2;
    connectorLine.position.set(0, 0.012, connectorZ);
    scene.add(connectorLine);
}

// SIDEWALKS
const sidewalkMaterial = new THREE.MeshStandardMaterial({
    color: 0xc9c7bd,
    roughness: 1
});

 // SIDEWALKS — ALL FIVE RESIDENTIAL STREETS
const sidewalkWidth = 2;
const sidewalkOffset = roadWidth / 2 + sidewalkWidth / 2;
const sidewalkLength = roadLength - roadWidth;

// WALKABLE TERRAIN SURFACES

const walkableSurfaces = [];

function getGroundHeight(x, z) {

    let height = 0;

    for (const surface of walkableSurfaces) {

        if (
            x >= surface.minX &&
            x <= surface.maxX &&
            z >= surface.minZ &&
            z <= surface.maxZ
        ) {
            height = Math.max(
                height,
                surface.height
            );
        }
    }

    return height;
}

function createSidewalk(x, z, width, length) {

    const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.16, length),
        sidewalkMaterial
    );

    sidewalk.position.set(x, 0.04, z);
    sidewalk.receiveShadow = true;

    scene.add(sidewalk);

    walkableSurfaces.push({
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - length / 2,
        maxZ: z + length / 2,
        height: 0.12
    });
}
 
 // CONNECTOR ROAD SIDEWALKS — LEAVE ROAD CROSSINGS CLEAR
const connectorSidewalkOffset = roadWidth / 2 + sidewalkWidth / 2;

for (const connectorZ of connectorPositions) {
    // Create sidewalk sections between residential streets.
    const streetCenters = [];

    for (let street = 0; street < streetCount; street++) {
        streetCenters.push(
            (street - (streetCount - 1) / 2) * streetSpacing
        );
    }

   // Split sidewalks at the edges of residential roads.
const boundaries = [
    -connectorLength / 2,
    ...streetCenters.flatMap(x => [
        x - roadWidth / 2,
        x + roadWidth / 2
    ]),
    connectorLength / 2
].sort((a, b) => a - b);

    for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    const segmentLength = end - start;

    if (segmentLength <= 0) continue;

    // Skip sections directly over residential-road asphalt.
    const segmentCenter = (start + end) / 2;
    const overResidentialRoad = streetCenters.some(
        x => Math.abs(segmentCenter - x) < roadWidth / 2
    );

    if (overResidentialRoad) continue;

    createSidewalk(
        segmentCenter,
        connectorZ - connectorSidewalkOffset,
        segmentLength,
        sidewalkWidth
    );

    createSidewalk(
        segmentCenter,
        connectorZ + connectorSidewalkOffset,
        segmentLength,
        sidewalkWidth
    );
}
}

// Put sidewalks on both sides of every residential road.
for (let street = 0; street < streetCount; street++) {
    const streetX =
        (street - (streetCount - 1) / 2) * streetSpacing;

    createSidewalk(
        streetX - sidewalkOffset,
        0,
        sidewalkWidth,
        sidewalkLength
    );

    createSidewalk(
        streetX + sidewalkOffset,
        0,
        sidewalkWidth,
        sidewalkLength
    );
}

// CLOSE UNUSED CONNECTOR ROAD CROSSINGS

for (let street = 0; street < streetCount; street++) {

    const streetX =
        (street - (streetCount - 1) / 2) *
        streetSpacing;

    // Southern connector remains closed.

    createSidewalk(
        streetX,
        72 + connectorSidewalkOffset,
        roadWidth,
        sidewalkWidth
    );

    // Northern connector has two city entrances.

    if (streetX !== -42 && streetX !== 42) {

        createSidewalk(
            streetX,
            -72 - connectorSidewalkOffset,
            roadWidth,
            sidewalkWidth
        );
    }
}

// =========================
// URBAN ROAD NETWORK
// =========================

const urbanRoadWidth = 12;
const urbanAvenueWidth = 16;
const urbanSidewalkWidth = 3;

const urbanMinX = -90;
const urbanMaxX = 90;

const urbanStreetCenters = [-42, 42];

const urbanCrossStreets = [
    { z: -202, width: urbanRoadWidth },
    { z: -160, width: urbanRoadWidth },
    { z: -112, width: urbanAvenueWidth }
];

function createUrbanRoad(x, z, width, length) {

    const road = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        roadMaterial
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0, z);
    road.receiveShadow = true;

    scene.add(road);
}

function createUrbanLine(x, z, width, length) {

    const line = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        lineMaterial
    );

    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.012, z);

    scene.add(line);
}

// HORIZONTAL URBAN ROADS

for (const street of urbanCrossStreets) {

    createUrbanRoad(
        (urbanMinX + urbanMaxX) / 2,
        street.z,
        urbanMaxX - urbanMinX,
        street.width
    );

    const boundaries = [
        urbanMinX,

        ...urbanStreetCenters.flatMap(x => [
            x - urbanRoadWidth / 2,
            x + urbanRoadWidth / 2
        ]),

        urbanMaxX
    ].sort((a, b) => a - b);

    for (let i = 0; i < boundaries.length - 1; i++) {

        const start = boundaries[i];
        const end = boundaries[i + 1];

        const center = (start + end) / 2;
        const length = end - start;

        const intersection = urbanStreetCenters.some(
            x => Math.abs(center - x) <
                urbanRoadWidth / 2
        );

        if (intersection) continue;

        // Road markings stop at intersections.

        createUrbanLine(
            center,
            street.z,
            length,
            0.12
        );

        // Sidewalks on both sides.

        const offset =
            street.width / 2 +
            urbanSidewalkWidth / 2;

        createSidewalk(
            center,
            street.z - offset,
            length,
            urbanSidewalkWidth
        );

        createSidewalk(
            center,
            street.z + offset,
            length,
            urbanSidewalkWidth
        );
    }
}

// CLOSE UNUSED NORTHERN URBAN CROSSINGS

const northernmostStreet = urbanCrossStreets.reduce(
    (north, street) =>
        street.z < north.z ? street : north
);

for (const streetX of urbanStreetCenters) {

    createSidewalk(
        streetX,
        northernmostStreet.z -
            northernmostStreet.width / 2 -
            urbanSidewalkWidth / 2,
        urbanRoadWidth,
        urbanSidewalkWidth
    );
}

// VERTICAL URBAN ROADS

for (const streetX of urbanStreetCenters) {

    let segmentStart = -78;

    // Work northward through the cross streets.

    const orderedCrossStreets =
        [...urbanCrossStreets].sort(
            (a, b) => b.z - a.z
        );

    for (const crossStreet of orderedCrossStreets) {

        const segmentEnd =
            crossStreet.z + crossStreet.width / 2;

        const segmentLength =
            segmentStart - segmentEnd;

        const segmentCenter =
            (segmentStart + segmentEnd) / 2;

        if (segmentLength > 0) {

            createUrbanRoad(
                streetX,
                segmentCenter,
                urbanRoadWidth,
                segmentLength
            );

            createUrbanLine(
                streetX,
                segmentCenter,
                0.12,
                segmentLength
            );

            // Leave room for horizontal sidewalks.

            const sidewalkStart =
                segmentStart -
                (segmentStart === -78
                    ? 0
                    : urbanSidewalkWidth);

            const sidewalkEnd =
                segmentEnd + urbanSidewalkWidth;

            const length =
                sidewalkStart - sidewalkEnd;

            const center =
                (sidewalkStart + sidewalkEnd) / 2;

            const offset =
                urbanRoadWidth / 2 +
                urbanSidewalkWidth / 2;

            if (length > 0) {

                createSidewalk(
                    streetX - offset,
                    center,
                    urbanSidewalkWidth,
                    length
                );

                createSidewalk(
                    streetX + offset,
                    center,
                    urbanSidewalkWidth,
                    length
                );
            }
        }

        segmentStart =
            crossStreet.z - crossStreet.width / 2;
    }
}

// =========================
// URBAN PEDESTRIAN ALLEYS
// =========================

const urbanAlleyMaterial =
    new THREE.MeshStandardMaterial({
        color: 0x777c80,
        roughness: 1
    });

function createUrbanAlley(x, z, width, length) {

    const alley = new THREE.Mesh(
        new THREE.PlaneGeometry(width, length),
        urbanAlleyMaterial
    );

    alley.rotation.x = -Math.PI / 2;
    alley.position.set(x, 0.005, z);
    alley.receiveShadow = true;

    scene.add(alley);
}

// Commercial district through alley.

createUrbanAlley(
    0,
    -137,
    4,
    34
);

// Commercial district dead-end alley.

createUrbanAlley(
    66,
    -132,
    4,
    24
);

// Downtown through alley.

createUrbanAlley(
    -66,
    -181,
    4,
    30
);

// HOUSE-BUILDING MATERIALS
const houseMaterials = {
    cream: new THREE.MeshStandardMaterial({ color: 0xe8d7b5, roughness: 1 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x8bb8d8, roughness: 1 }),
    brick: new THREE.MeshStandardMaterial({ color: 0xb86f58, roughness: 1 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x51434a, roughness: 1 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xf5eee0, roughness: 1 }),
    window: new THREE.MeshStandardMaterial({
        color: 0x8ed8ed,
        emissive: 0x244957,
        roughness: 0.35
    }),
    door: new THREE.MeshStandardMaterial({ color: 0x594536, roughness: 1 })
};

// REUSABLE HOUSE BUILDER
const buildingColliders = [];

const stopSignColliders = [];

function collidesWithStopSign(x, z, radius) {

    for (const sign of stopSignColliders) {

        const dx = x - sign.x;
        const dz = z - sign.z;

        const combinedRadius = radius + sign.radius;

        if (
            dx * dx + dz * dz <
            combinedRadius * combinedRadius
        ) {
            return true;
        }
    }

    return false;
}

function collidesWithBuilding(x, z, radius) {
    for (const box of buildingColliders) {

        const closestX = THREE.MathUtils.clamp(
            x, box.min.x, box.max.x
        );

        const closestZ = THREE.MathUtils.clamp(
            z, box.min.z, box.max.z
        );

        const dx = x - closestX;
        const dz = z - closestZ;

        if (dx * dx + dz * dz < radius * radius) {
            return true;
        }
    }

    return false;
}

function collidesWithCharacter(x, z, radius, other, otherRadius) {
    const dx = x - other.position.x;
    const dz = z - other.position.z;

    const combinedRadius = radius + otherRadius;

    return dx * dx + dz * dz <
        combinedRadius * combinedRadius;
}

// =========================
// WORLD BOUNDARY COLLISION
// =========================

function isOutsideWorld(x, z, radius = 0) {

    return (
        x - radius < worldBounds.minX ||
        x + radius > worldBounds.maxX ||
        z - radius < worldBounds.minZ ||
        z + radius > worldBounds.maxZ
    );
}

function moveWithCollision(object, dx, dz, radius, others = []) {

    function isBlocked(x, z) {
            if (isOutsideWorld(x, z, radius)) {
        return true;
    }
        if (collidesWithStopSign(x, z, radius)) {
    return true;
}
        if (collidesWithBuilding(x, z, radius)) {
            return true;
        }
        if (collidesWithVehicle(
    x,
    object.position.y,
    z,
    radius
)) {
    return true;
}

        for (const other of others) {
            if (other.object === object) continue;

          if (collidesWithCharacter(
    x, z, radius,
    other.object, other.radius
)) {

    const currentDistance = Math.hypot(
        object.position.x - other.object.position.x,
        object.position.z - other.object.position.z
    );

    const nextDistance = Math.hypot(
        x - other.object.position.x,
        z - other.object.position.z
    );

    if (nextDistance <= currentDistance) {
        return true;
    }
}
        }

        return false;
    }

    const nextX = THREE.MathUtils.clamp(
    object.position.x + dx,
    worldBounds.minX + radius,
    worldBounds.maxX - radius
);

    if (!isBlocked(nextX, object.position.z)) {
        object.position.x = nextX;
    }

    const nextZ = THREE.MathUtils.clamp(
    object.position.z + dz,
    worldBounds.minZ + radius,
    worldBounds.maxZ - radius
);

    if (!isBlocked(object.position.x, nextZ)) {
        object.position.z = nextZ;
    }
}

function createHouse(x, z, wallMaterial, rotation = 0) {
    const house = new THREE.Group();

// Main house body
const body = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 3.8, 5),
    wallMaterial
);
body.position.y = 1.9;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

// Roof - Egyptian-inspired truncated pyramid
const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 4.1, 1.2, 4),
    houseMaterials.roof
);

roof.position.set(0.1, 4.35, 0);
roof.rotation.y = 15;
roof.scale.z = 0.85;

roof.castShadow = true;
house.add(roof);

// Front door
    const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.8, 0.12),
        houseMaterials.door
    );
    door.position.set(0, 0.9, 2.56);
    house.add(door);

// Front windows
    for (const windowX of [-1.55, 1.55]) {
        const window = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, 1.05, 0.12),
            houseMaterials.window
        );
        window.position.set(windowX, 2, 2.56);
        house.add(window);

// Window trim above
        const trim = new THREE.Mesh(
            new THREE.BoxGeometry(1.2, 0.1, 0.16),
            houseMaterials.trim
        );
        trim.position.set(windowX, 2.58, 2.58);
        house.add(trim);
    }

    house.position.set(x, 0, z);
house.rotation.y = rotation;
scene.add(house);

// BUILDING COLLISION
house.updateMatrixWorld(true);

const collider = new THREE.Box3().setFromObject(body);

buildingColliders.push(collider);
return house;
}

// RESIDENTIAL NEIGHBORHOOD LAYOUT
const houseStyles = [
    houseMaterials.cream,
    houseMaterials.blue,
    houseMaterials.brick
];

for (let street = 0; street < streetCount; street++) {
    // Streets run along the Z axis.
    const streetX = (street - (streetCount - 1) / 2) * streetSpacing;

    for (let side of [-1, 1]) {
        for (let i = 0; i < housesPerSide; i++) {
            // Spread houses along each street.
            const houseZ = (i - (housesPerSide - 1) / 2) * houseSpacing;

            // Place houses on either side of the road.
            const houseX = streetX + side * 12;

            // Rotate each house so its front faces its street.
            const facingStreet = side === -1
                ? Math.PI / 2
                : -Math.PI / 2;

            // Rotate house styles for a little neighborhood variety.
            const styleIndex = (street + i + (side === 1 ? 1 : 0))
                % houseStyles.length;

            createHouse(
                houseX,
                houseZ,
                houseStyles[styleIndex],
                facingStreet
            );
        }
    }
}

// =========================
// COMMERCIAL BUILDINGS
// =========================

const commercialMaterials = {

    roof: new THREE.MeshStandardMaterial({
        color: 0x55595c,
        roughness: 1
    }),

    glass: new THREE.MeshStandardMaterial({
        color: 0x568a9e,
        emissive: 0x142d38,
        roughness: 0.25
    }),

    frame: new THREE.MeshStandardMaterial({
        color: 0x34383b,
        roughness: 0.8
    }),

    trim: new THREE.MeshStandardMaterial({
        color: 0xe8dfcf,
        roughness: 1
    })
};

// COMMERCIAL STOREFRONT SIGNS

function createCommercialSign(
    text,
    width,
    height,
    backgroundColor
) {

    const canvas = document.createElement("canvas");

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 12;

    ctx.strokeRect(
        16,
        16,
        canvas.width - 32,
        canvas.height - 32
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
        text,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width - 80
    );

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    return new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({
            map: texture
        })
    );
}

// REUSABLE COMMERCIAL BUILDING GENERATOR

function createCommercialBuilding({
    x,
    z,
    width,
    depth,
    height = 6,
    color = 0xd8c5a8,
    name = "SHOP",
    signColor = "#594536",
    rotation = 0
}) {

    const building = new THREE.Group();

    const wallMaterial =
        new THREE.MeshStandardMaterial({
            color: color,
            roughness: 1
        });

    // MAIN BUILDING BODY

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(
            width,
            height,
            depth
        ),
        wallMaterial
    );

    body.position.y = height / 2;

    body.castShadow = true;
    body.receiveShadow = true;

    building.add(body);

    // FLAT ROOF

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(
            width + 0.2,
            0.3,
            depth + 0.2
        ),
        commercialMaterials.roof
    );

    roof.position.y = height + 0.15;

    roof.castShadow = true;
    roof.receiveShadow = true;

    building.add(roof);

    // FRONT FACADE

    const frontZ = depth / 2;

    // ENTRANCE FRAME

    const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(
            2.2,
            3.1,
            0.12
        ),
        commercialMaterials.frame
    );

    doorFrame.position.set(
        0,
        1.55,
        frontZ + 0.06
    );

    building.add(doorFrame);

    // GLASS ENTRANCE DOORS

    for (const side of [-1, 1]) {

        const door = new THREE.Mesh(
            new THREE.BoxGeometry(
                0.94,
                2.85,
                0.06
            ),
            commercialMaterials.glass
        );

        door.position.set(
            side * 0.51,
            1.5,
            frontZ + 0.14
        );

        building.add(door);
    }

    // STOREFRONT WINDOWS

    const windowWidth = Math.min(
        3.2,
        (width - 3.5) / 2
    );

    const windowOffset =
        1.5 + windowWidth / 2;

    for (const side of [-1, 1]) {

        const frame = new THREE.Mesh(
            new THREE.BoxGeometry(
                windowWidth + 0.2,
                2.4,
                0.12
            ),
            commercialMaterials.frame
        );

        frame.position.set(
            side * windowOffset,
            1.9,
            frontZ + 0.06
        );

        building.add(frame);

        const glass = new THREE.Mesh(
            new THREE.BoxGeometry(
                windowWidth,
                2.2,
                0.06
            ),
            commercialMaterials.glass
        );

        glass.position.set(
            side * windowOffset,
            1.9,
            frontZ + 0.14
        );

        building.add(glass);
    }

    // HORIZONTAL FACADE TRIM

    const trim = new THREE.Mesh(
        new THREE.BoxGeometry(
            width,
            0.18,
            0.16
        ),
        commercialMaterials.trim
    );

    trim.position.set(
        0,
        3.4,
        frontZ + 0.08
    );

    building.add(trim);

    // BUSINESS SIGN

    const sign = createCommercialSign(
        name,
        Math.min(width - 1, 14),
        1.5,
        signColor
    );

    sign.position.set(
        0,
        height - 1.15,
        frontZ + 0.18
    );

    building.add(sign);

    // POSITION BUILDING

    building.position.set(x, 0, z);
    building.rotation.y = rotation;

    scene.add(building);

    // REGISTER BUILDING COLLISION

    building.updateMatrixWorld(true);

    const collider =
        new THREE.Box3().setFromObject(body);

    buildingColliders.push(collider);

    return building;
}

// =========================
// COMMERCIAL DISTRICT LAYOUT
// =========================

// WESTERN COMMERCIAL BLOCK

createCommercialBuilding({
    x: -69,
    z: -137,
    width: 32,
    depth: 26,
    height: 7,
    color: 0xb7b89a,
    name: "GROCERY",
    signColor: "#356c45"
});

// CENTRAL COMMERCIAL BLOCK

// West side of through alley

createCommercialBuilding({
    x: -17.5,
    z: -137,
    width: 27,
    depth: 26,
    height: 6,
    color: 0xd9b48c,
    name: "BAKERY",
    signColor: "#8b4938"
});

// East side of through alley

createCommercialBuilding({
    x: 17.5,
    z: -137,
    width: 27,
    depth: 26,
    height: 6,
    color: 0x9ab78b,
    name: "PRODUCE",
    signColor: "#486d32"
});

// EASTERN COMMERCIAL BLOCK

// West side of dead-end alley

createCommercialBuilding({
    x: 58,
    z: -133,
    width: 12,
    depth: 20,
    height: 6,
    color: 0xd3b49a,
    name: "CAFE",
    signColor: "#79563b"
});

// East side of dead-end alley

createCommercialBuilding({
    x: 77,
    z: -133,
    width: 18,
    depth: 20,
    height: 6,
    color: 0xc69b89,
    name: "RESTAURANT",
    signColor: "#993c32"
});

// Building closing the dead-end alley

createCommercialBuilding({
    x: 69.5,
    z: -147,
    width: 33,
    depth: 8,
    height: 7,
    color: 0xc9b7a3,
    name: "DELI",
    signColor: "#465e83",
    rotation: Math.PI
});

// =========================
// DOWNTOWN OFFICE BUILDINGS
// =========================

const officeMaterials = {

    glass: new THREE.MeshStandardMaterial({
        color: 0x426b80,
        emissive: 0x10202b,
        roughness: 0.25,
        metalness: 0.15
    }),

    ventilation: new THREE.MeshStandardMaterial({
        color: 0x92989c,
        roughness: 0.85
    }),

    ventGrille: new THREE.MeshStandardMaterial({
        color: 0x45494d,
        roughness: 1
    })
};

const officeWindowGeometry =
    new THREE.BoxGeometry(1.3, 1.65, 0.08);

    // REUSABLE OFFICE BUILDING GENERATOR

function createOfficeBuilding({
    x,
    z,
    width,
    depth,
    height,
    color = 0xa5a9ad,
    name = "OFFICES"
}) {

    const building = new THREE.Group();

    // MAIN BUILDING BODY

    const wallMaterial =
        new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.9
        });

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(
            width,
            height,
            depth
        ),
        wallMaterial
    );

    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    building.add(body);

    // FLAT ROOF

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(
            width + 0.2,
            0.35,
            depth + 0.2
        ),
        commercialMaterials.roof
    );

    roof.position.y = height + 0.175;

    roof.castShadow = true;
    roof.receiveShadow = true;

    building.add(roof);

    // WINDOW POSITIONS

    const windowPositions = [];

    const floorSpacing = 3;
    const windowSpacing = 2.4;

    for (
        let y = 4.5;
        y <= height - 1.3;
        y += floorSpacing
    ) {

        // FRONT AND BACK WINDOWS

        for (
            let wx = -width / 2 + 1.5;
            wx <= width / 2 - 1.5;
            wx += windowSpacing
        ) {

            windowPositions.push({
                x: wx,
                y: y,
                z: depth / 2 + 0.04,
                rotation: 0
            });

            windowPositions.push({
                x: wx,
                y: y,
                z: -depth / 2 - 0.04,
                rotation: Math.PI
            });
        }

        // LEFT AND RIGHT WINDOWS

        for (
            let wz = -depth / 2 + 1.5;
            wz <= depth / 2 - 1.5;
            wz += windowSpacing
        ) {

            windowPositions.push({
                x: width / 2 + 0.04,
                y: y,
                z: wz,
                rotation: Math.PI / 2
            });

            windowPositions.push({
                x: -width / 2 - 0.04,
                y: y,
                z: wz,
                rotation: -Math.PI / 2
            });
        }
    }

    // INSTANCED WINDOW MESH

    const windows = new THREE.InstancedMesh(
        officeWindowGeometry,
        officeMaterials.glass,
        windowPositions.length
    );

    const dummy = new THREE.Object3D();

    windowPositions.forEach((window, index) => {

        dummy.position.set(
            window.x,
            window.y,
            window.z
        );

        dummy.rotation.set(
            0,
            window.rotation,
            0
        );

        dummy.updateMatrix();

        windows.setMatrixAt(
            index,
            dummy.matrix
        );
    });

    windows.instanceMatrix.needsUpdate = true;
    windows.computeBoundingSphere();

    building.add(windows);

    // GROUND FLOOR ENTRANCE

    const entrance = new THREE.Mesh(
        new THREE.BoxGeometry(
            2.8,
            3.2,
            0.15
        ),
        commercialMaterials.frame
    );

    entrance.position.set(
        0,
        1.6,
        depth / 2 + 0.08
    );

    building.add(entrance);

    // DOUBLE GLASS DOORS

    for (const side of [-1, 1]) {

        const door = new THREE.Mesh(
            new THREE.BoxGeometry(
                1.2,
                2.9,
                0.08
            ),
            officeMaterials.glass
        );

        door.position.set(
            side * 0.65,
            1.55,
            depth / 2 + 0.18
        );

        building.add(door);
    }

    // OFFICE SIGN

    const sign = createCommercialSign(
        name,
        Math.min(width - 1, 8),
        0.9,
        "#394952"
    );

    sign.position.set(
        0,
        3.65,
        depth / 2 + 0.18
    );

    building.add(sign);

    // ROOFTOP VENTILATION

    for (const side of [-1, 1]) {

        const vent = new THREE.Mesh(
            new THREE.BoxGeometry(
                2.4,
                1.2,
                1.8
            ),
            officeMaterials.ventilation
        );

        vent.position.set(
            side * width / 4,
            height + 0.95,
            -depth / 4
        );

        vent.castShadow = true;

        building.add(vent);

        const grille = new THREE.Mesh(
            new THREE.BoxGeometry(
                1.9,
                0.75,
                0.06
            ),
            officeMaterials.ventGrille
        );

        grille.position.set(
            vent.position.x,
            vent.position.y,
            vent.position.z + 0.93
        );

        building.add(grille);
    }

    // POSITION BUILDING

    building.position.set(x, 0, z);

    scene.add(building);

    // REGISTER BUILDING COLLISION

    building.updateMatrixWorld(true);

    const collider =
        new THREE.Box3().setFromObject(body);

    buildingColliders.push(collider);

    return building;
}

// =========================
// DOWNTOWN DISTRICT LAYOUT
// =========================

// WESTERN BLOCK
// West side of through alley

createOfficeBuilding({
    x: -78,
    z: -181,
    width: 16,
    depth: 24,
    height: 12,
    color: 0xb8ad9f,
    name: "WEST OFFICES"
});

// East side of through alley

createOfficeBuilding({
    x: -56,
    z: -181,
    width: 12,
    depth: 24,
    height: 18,
    color: 0x929da6,
    name: "CITY OFFICES"
});

// CENTRAL BLOCK

createOfficeBuilding({
    x: -18,
    z: -181,
    width: 24,
    depth: 24,
    height: 26,
    color: 0x8296a3,
    name: "DASH TOWER"
});

createOfficeBuilding({
    x: 18,
    z: -181,
    width: 24,
    depth: 24,
    height: 20,
    color: 0xa5a9ad,
    name: "METRO PLAZA"
});

// EASTERN BLOCK

createOfficeBuilding({
    x: 69,
    z: -181,
    width: 32,
    depth: 24,
    height: 16,
    color: 0xa9afb3,
    name: "EAST OFFICES"
});

// =========================
// NORTHERN DOWNTOWN EXPANSION
// =========================

createOfficeBuilding({
    x: -70,
    z: -225,
    width: 34,
    depth: 26,
    height: 22,
    color: 0x9ba8b2,
    name: "DASHLAND BANK"
});

createOfficeBuilding({
    x: -23,
    z: -225,
    width: 26,
    depth: 26,
    height: 16,
    color: 0xc1b5a3,
    name: "CITY HALL"
});

createOfficeBuilding({
    x: 23,
    z: -225,
    width: 26,
    depth: 26,
    height: 24,
    color: 0x879aa8,
    name: "NORTH TOWER"
});

createOfficeBuilding({
    x: 70,
    z: -225,
    width: 34,
    depth: 26,
    height: 19,
    color: 0xa9adb5,
    name: "DASHLAND PLAZA"
});

// =========================
// ROAD CLOSURE BARRICADES
// =========================

const barricadeStripeCanvas =
    document.createElement("canvas");

barricadeStripeCanvas.width = 256;
barricadeStripeCanvas.height = 256;

const stripeCtx =
    barricadeStripeCanvas.getContext("2d");

stripeCtx.fillStyle = "#f5f5ed";
stripeCtx.fillRect(0, 0, 256, 256);

stripeCtx.strokeStyle = "#ef861e";
stripeCtx.lineWidth = 45;

for (let x = -256; x < 512; x += 128) {

    stripeCtx.beginPath();
    stripeCtx.moveTo(x, 0);
    stripeCtx.lineTo(x + 256, 256);
    stripeCtx.stroke();
}

const barricadeStripeTexture =
    new THREE.CanvasTexture(
        barricadeStripeCanvas
    );

barricadeStripeTexture.colorSpace =
    THREE.SRGBColorSpace;

barricadeStripeTexture.wrapS =
    THREE.RepeatWrapping;

barricadeStripeTexture.wrapT =
    THREE.RepeatWrapping;

const barricadeMaterials = {

    metal: new THREE.MeshStandardMaterial({
        color: 0x777e83,
        roughness: 0.7,
        metalness: 0.3
    }),

    light: new THREE.MeshStandardMaterial({
        color: 0xffb52d,
        emissive: 0xff9900,
        emissiveIntensity: 0.6,
        roughness: 0.3
    }),

    white: new THREE.MeshStandardMaterial({
        color: 0xf5f5ed,
        roughness: 0.8
    })
};

function createRoadClosedSign() {

    const canvas =
        document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 320;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 512, 320);

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 12;

    ctx.strokeRect(12, 12, 488, 296);

    ctx.fillStyle = "#111111";
    ctx.font = "bold 105px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("ROAD", 256, 95);
    ctx.fillText("CLOSED", 256, 225);

    const texture =
        new THREE.CanvasTexture(canvas);

    texture.colorSpace =
        THREE.SRGBColorSpace;

    return new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
    });
}

const roadClosedSignMaterial =
    createRoadClosedSign();

    function createRoadBarricade(
    x,
    z,
    width,
    rotation
) {

    const barricade = new THREE.Group();

    // STRIPED BOARD MATERIAL

    const stripeTexture =
        barricadeStripeTexture.clone();

    stripeTexture.repeat.set(
        width / 1.2,
        1
    );

    stripeTexture.needsUpdate = true;

    const stripeMaterial =
        new THREE.MeshStandardMaterial({
            map: stripeTexture,
            roughness: 0.8
        });

    // SUPPORT POSTS

    for (const side of [-1, 1]) {

        const postX =
            side * (width / 2 - 0.5);

        const post = new THREE.Mesh(
            new THREE.BoxGeometry(
                0.18, 2.4, 0.18
            ),
            barricadeMaterials.metal
        );

        post.position.set(postX, 1.2, 0);
        post.castShadow = true;

        barricade.add(post);

        // SUPPORT FEET

        const foot = new THREE.Mesh(
            new THREE.BoxGeometry(
                0.3, 0.15, 1.2
            ),
            barricadeMaterials.metal
        );

        foot.position.set(
            postX, 0.075, 0
        );

        barricade.add(foot);

        // AMBER WARNING LIGHTS

        const warningLight = new THREE.Mesh(
            new THREE.SphereGeometry(
                0.18, 16, 12
            ),
            barricadeMaterials.light
        );

        warningLight.position.set(
            postX, 2.55, 0
        );

        barricade.add(warningLight);
    }

    // THREE HORIZONTAL STRIPED BOARDS

    for (const y of [0.55, 1.25, 1.95]) {

        const board = new THREE.Mesh(
            new THREE.BoxGeometry(
                width, 0.45, 0.14
            ),
            [
                barricadeMaterials.white,
                barricadeMaterials.white,
                barricadeMaterials.white,
                barricadeMaterials.white,
                stripeMaterial,
                stripeMaterial
            ]
        );

        board.position.y = y;
        board.castShadow = true;
        board.receiveShadow = true;

        barricade.add(board);
    }

    // CENTRAL ROAD CLOSED SIGN

    const signBacking = new THREE.Mesh(
        new THREE.BoxGeometry(
            2.8, 1.75, 0.12
        ),
        barricadeMaterials.white
    );

    signBacking.position.set(
        0, 1.4, 0
    );

    barricade.add(signBacking);

    // SIGNS ON BOTH SIDES

    for (const side of [-1, 1]) {

        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(
                2.8, 1.75
            ),
            roadClosedSignMaterial
        );

        sign.position.set(
            0, 1.4, side * 0.085
        );

        if (side === -1) {
            sign.rotation.y = Math.PI;
        }

        barricade.add(sign);
    }

    // POSITION BARRICADE

    barricade.position.set(x, 0, z);
    barricade.rotation.y = rotation;

    scene.add(barricade);

    // REGISTER SOLID COLLISION BOX

    barricade.updateMatrixWorld(true);

    const collider =
        new THREE.Box3().setFromObject(
            barricade
        );

    buildingColliders.push(collider);

    return barricade;
}

// =========================
// URBAN ROAD CLOSURES
// =========================

for (const street of urbanCrossStreets) {

    createRoadBarricade(
        urbanMinX + 0.75,
        street.z,
        street.width,
        Math.PI / 2
    );

    createRoadBarricade(
        urbanMaxX - 0.75,
        street.z,
        street.width,
        -Math.PI / 2
    );
}

console.log("Urban road barricades: 6");
// =========================
// RESIDENTIAL ROAD CLOSURES
// =========================

for (const connectorZ of connectorPositions) {

    createRoadBarricade(
        worldBounds.minX + 2,
        connectorZ,
        roadWidth,
        Math.PI / 2
    );

    createRoadBarricade(
        worldBounds.maxX - 2,
        connectorZ,
        roadWidth,
        -Math.PI / 2
    );
}

console.log("Residential road barricades: 4");

// =========================
// PERIMETER CONSTRUCTION
// =========================

const perimeterMaterials = {

    brick: new THREE.MeshStandardMaterial({
        color: 0xa45c43,
        roughness: 1
    }),

    stone: new THREE.MeshStandardMaterial({
        color: 0xc5bbae,
        roughness: 0.9
    }),

    wood: new THREE.MeshStandardMaterial({
        color: 0xb58b59,
        roughness: 1
    }),

    darkWood: new THREE.MeshStandardMaterial({
        color: 0x805b37,
        roughness: 1
    })
};

// PROCEDURAL BRICK TEXTURE

const perimeterBrickCanvas =
    document.createElement("canvas");

perimeterBrickCanvas.width = 256;
perimeterBrickCanvas.height = 128;

const brickCtx =
    perimeterBrickCanvas.getContext("2d");

brickCtx.fillStyle = "#b6a497";
brickCtx.fillRect(0, 0, 256, 128);

const brickColors = [
    "#a45c43",
    "#98513c",
    "#ad654b",
    "#b16b50"
];

for (let row = 0; row < 4; row++) {

    const offset = row % 2 === 0 ? 0 : -32;

    for (let col = 0; col < 5; col++) {

        brickCtx.fillStyle =
            brickColors[
                (row * 3 + col) % brickColors.length
            ];

        brickCtx.fillRect(
            col * 64 + offset + 2,
            row * 32 + 2,
            60,
            28
        );
    }
}

const perimeterBrickTexture =
    new THREE.CanvasTexture(perimeterBrickCanvas);

perimeterBrickTexture.colorSpace =
    THREE.SRGBColorSpace;

perimeterBrickTexture.wrapS =
    THREE.RepeatWrapping;

perimeterBrickTexture.wrapT =
    THREE.RepeatWrapping;

    function createGardenWall(x, z, length, rotation) {

    const wall = new THREE.Group();

    const brickTexture =
        perimeterBrickTexture.clone();

    brickTexture.repeat.set(
        length / 2.4,
        4
    );

    brickTexture.needsUpdate = true;

    const brickMaterial =
        new THREE.MeshStandardMaterial({
            map: brickTexture,
            roughness: 1
        });

    // MAIN BRICK WALL

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(
            length, 4, 0.5
        ),
        brickMaterial
    );

    body.position.y = 2;
    body.receiveShadow = true;
    body.castShadow = true;

    wall.add(body);

    // STONE COPING

    const cap = new THREE.Mesh(
        new THREE.BoxGeometry(
            length, 0.18, 0.7
        ),
        perimeterMaterials.stone
    );

    cap.position.y = 4.09;
    wall.add(cap);

    // SUPPORT PILLARS

    const sections = Math.ceil(length / 8);
    const pillarCount = sections + 1;

    const pillars = new THREE.InstancedMesh(
        new THREE.BoxGeometry(
            0.8, 4.4, 0.8
        ),
        perimeterMaterials.brick,
        pillarCount
    );

    const pillarCaps = new THREE.InstancedMesh(
        new THREE.BoxGeometry(
            0.95, 0.2, 0.95
        ),
        perimeterMaterials.stone,
        pillarCount
    );

    const dummy = new THREE.Object3D();

    for (let i = 0; i < pillarCount; i++) {

        const px =
            -length / 2 +
            i * length / sections;

        dummy.position.set(px, 2.2, 0);
        dummy.updateMatrix();

        pillars.setMatrixAt(i, dummy.matrix);

        dummy.position.y = 4.5;
        dummy.updateMatrix();

        pillarCaps.setMatrixAt(i, dummy.matrix);
    }

    pillars.instanceMatrix.needsUpdate = true;
    pillarCaps.instanceMatrix.needsUpdate = true;

    pillars.castShadow = true;
    pillars.receiveShadow = true;

    wall.add(pillars, pillarCaps);

    wall.position.set(x, 0, z);
    wall.rotation.y = rotation;

    scene.add(wall);

    wall.updateMatrixWorld(true);

    buildingColliders.push(
        new THREE.Box3().setFromObject(wall)
    );

    return wall;
}

function createPrivacyFence(x, z, length, rotation) {

    const fence = new THREE.Group();

    const boardCount = Math.ceil(length / 0.3);
    const boardWidth = length / boardCount;

    const boards = new THREE.InstancedMesh(
        new THREE.BoxGeometry(
            boardWidth - 0.008,
            3,
            0.12
        ),
        perimeterMaterials.wood,
        boardCount
    );

    const dummy = new THREE.Object3D();

    const woodColors = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xeedbc5),
        new THREE.Color(0xdac3aa)
    ];

    // VERTICAL FENCE BOARDS

    for (let i = 0; i < boardCount; i++) {

        dummy.position.set(
            -length / 2 +
                (i + 0.5) * boardWidth,
            1.5,
            0
        );

        dummy.updateMatrix();

        boards.setMatrixAt(i, dummy.matrix);

        boards.setColorAt(
            i,
            woodColors[i % woodColors.length]
        );
    }

    boards.instanceMatrix.needsUpdate = true;
    boards.instanceColor.needsUpdate = true;

    boards.castShadow = true;
    boards.receiveShadow = true;

    fence.add(boards);

    // HORIZONTAL SUPPORT RAILS

    for (const y of [0.65, 2.35]) {

        const rail = new THREE.Mesh(
            new THREE.BoxGeometry(
                length, 0.18, 0.18
            ),
            perimeterMaterials.darkWood
        );

        rail.position.set(0, y, 0);
        fence.add(rail);
    }

    // SUPPORT POSTS

    const sections = Math.ceil(length / 3);
    const postCount = sections + 1;

    const posts = new THREE.InstancedMesh(
        new THREE.BoxGeometry(
            0.28, 3.2, 0.28
        ),
        perimeterMaterials.darkWood,
        postCount
    );

    for (let i = 0; i < postCount; i++) {

        dummy.position.set(
            -length / 2 +
                i * length / sections,
            1.6,
            0
        );

        dummy.updateMatrix();

        posts.setMatrixAt(i, dummy.matrix);
    }

    posts.instanceMatrix.needsUpdate = true;
    posts.castShadow = true;

    fence.add(posts);

    fence.position.set(x, 0, z);
    fence.rotation.y = rotation;

    scene.add(fence);

    fence.updateMatrixWorld(true);

    buildingColliders.push(
        new THREE.Box3().setFromObject(fence)
    );

    return fence;
}

// =========================
// INSTALL WORLD PERIMETER
// =========================

const perimeterTransitionZ =
    -roadLength / 2 - roadWidth / 2;

const perimeterWestX =
    worldBounds.minX + 0.5;

const perimeterEastX =
    worldBounds.maxX - 0.5;

const perimeterNorthZ =
    worldBounds.minZ + 0.5;

const perimeterSouthZ =
    worldBounds.maxZ - 0.5;

const perimeterWidth =
    perimeterEastX - perimeterWestX;

const gardenWallLength =
    perimeterTransitionZ - perimeterNorthZ;

const gardenWallCenterZ =
    (perimeterTransitionZ + perimeterNorthZ) / 2;

const privacyFenceLength =
    perimeterSouthZ - perimeterTransitionZ;

const privacyFenceCenterZ =
    (perimeterSouthZ + perimeterTransitionZ) / 2;

// NORTHERN GARDEN WALL

createGardenWall(
    worldCenterX,
    perimeterNorthZ,
    perimeterWidth,
    0
);

// SOUTHERN PRIVACY FENCE

createPrivacyFence(
    worldCenterX,
    perimeterSouthZ,
    perimeterWidth,
    0
);

// EASTERN AND WESTERN PERIMETERS

for (const x of [
    perimeterWestX,
    perimeterEastX
]) {

    createGardenWall(
        x,
        gardenWallCenterZ,
        gardenWallLength,
        Math.PI / 2
    );

    createPrivacyFence(
        x,
        privacyFenceCenterZ,
        privacyFenceLength,
        Math.PI / 2
    );
}

console.log("Garden wall sections: 3");
console.log("Privacy fence sections: 3");
console.log("Dashland perimeter complete");

// NPC CREATION
function createHairTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    // Neutral base color
    ctx.fillStyle = "#dddddd";
    ctx.fillRect(0, 0, 256, 256);

    // Individual hair strands
    for (let i = 0; i < 500; i++) {
        const x = Math.random() * 256;
        const shade = Math.floor(140 + Math.random() * 115);

        ctx.strokeStyle = `rgb(${shade}, ${shade}, ${shade})`;
        ctx.lineWidth = 0.5 + Math.random() * 1.5;

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
}

const hairTexture = createHairTexture();

function createHairCap(frontAngle, backAngle) {
    const radius = 0.345;
    const geometry = new THREE.SphereGeometry(radius, 48, 32);
    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        const azimuth = Math.atan2(x, z);

        const polar = Math.acos(
            THREE.MathUtils.clamp(y / radius, -1, 1)
        );

        const backFactor = (1 - Math.cos(azimuth)) / 2;

        const hairline = THREE.MathUtils.lerp(
            frontAngle,
            backAngle,
            backFactor
        );

        const theta = (polar / Math.PI) * hairline;

        positions.setXYZ(
            i,
            radius * Math.sin(theta) * Math.sin(azimuth),
            radius * Math.cos(theta),
            radius * Math.sin(theta) * Math.cos(azimuth)
        );
    }

    positions.needsUpdate = true;
    geometry.computeVertexNormals();

    return geometry;
}

function createHair(head, style, color) {

    if (style === "bald") return;

    const hairMaterial = new THREE.MeshStandardMaterial({
    color: color,
    map: hairTexture,
    roughness: 0.85,
    side: THREE.DoubleSide
});

    switch (style) {
 
        case "maleLong": {
    const geometry = new THREE.SphereGeometry(
        0.345, 48, 32
    );

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        const azimuth = Math.atan2(x, z);

        const polar = Math.acos(
            THREE.MathUtils.clamp(y / 0.345, -1, 1)
        );

        const backFactor = (1 - Math.cos(azimuth)) / 2;

        const hairline = THREE.MathUtils.lerp(
            Math.PI / 2.8,
            Math.PI / 1.15,
            backFactor
        );

        const theta = (polar / Math.PI) * hairline;

        positions.setXYZ(
            i,
            0.345 * Math.sin(theta) * Math.sin(azimuth),
            0.345 * Math.cos(theta),
            0.345 * Math.sin(theta) * Math.cos(azimuth)
        );
    }

    positions.needsUpdate = true;
    geometry.computeVertexNormals();

    const hair = new THREE.Mesh(geometry, hairMaterial);

    hair.castShadow = true;
    head.add(hair);

    break;
}
        case "long": {
    const cap = new THREE.Mesh(
        createHairCap(
            Math.PI / 2.8,
            Math.PI / 1.15
        ),
        hairMaterial
    );

    head.add(cap);

    const back = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 32, 24),
        hairMaterial
    );

    back.scale.set(1, 1.25, 0.55);
    back.position.set(0, -0.16, -0.18);

    head.add(back);

    break;
}

case "ponytail": {
    const cap = new THREE.Mesh(
        createHairCap(
            Math.PI / 2.8,
            Math.PI / 1.15
        ),
        hairMaterial
    );

    head.add(cap);

    const tail = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 16),
        hairMaterial
    );

    tail.scale.set(1, 2.5, 1);
    tail.position.set(0, -0.12, -0.34);
    tail.rotation.x = 0.25;

    head.add(tail);

    break;
}

case "braids": {
    const cap = new THREE.Mesh(
        createHairCap(
            Math.PI / 2.8,
            Math.PI / 1.15
        ),
        hairMaterial
    );

    head.add(cap);

    for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
            const braid = new THREE.Mesh(
                new THREE.SphereGeometry(0.09, 12, 12),
                hairMaterial
            );

            braid.position.set(
                side * (0.28 + Math.sin(i * 2) * 0.025),
                -0.08 - i * 0.12,
                -0.10
            );

            head.add(braid);
        }
    }

    break;
}

case "twintails": {
    const cap = new THREE.Mesh(
    createHairCap(
        Math.PI / 2.8,
        Math.PI / 1.15
    ),
    hairMaterial
);

    head.add(cap);

    for (const side of [-1, 1]) {
        const tail = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 16, 16),
            hairMaterial
        );

        tail.scale.set(1, 3, 1);
        tail.position.set(side * 0.36, -0.18, -0.08);
        tail.rotation.z = side * 0.2;

        head.add(tail);
    }

    break;
}

        case "short": {
            const hair = new THREE.Mesh(
                new THREE.SphereGeometry(
                    0.335, 24, 16,
                    0, Math.PI * 2,
                    0, Math.PI / 3
                ),
                hairMaterial
            );

            hair.castShadow = true;
            head.add(hair);
            break;
        }

        case "bowlCut": {
    const hair = new THREE.Mesh(
        new THREE.SphereGeometry(
            0.345, 24, 16,
            0, Math.PI * 2,
            0, Math.PI / 2.2
        ),
        hairMaterial
    );

    hair.scale.set(1.04, 0.85, 1.04);
    hair.position.y = 0.06;
    hair.castShadow = true;

    head.add(hair);
    break;
}
    }
}

const shirtMaterials = [
    0x3498db, // Blue
    0xc0392b, // Red
    0x27ae60, // Green
    0x8e44ad, // Purple
    0xf1c40f, // Yellow
    0xe67e22, // Orange
    0xecf0f1, // White
    0x252525  // Black
].map(color => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.8
}));

const pantsMaterials = [
    0x34495e, // Dark blue jeans
    0x527da5, // Light blue jeans
    0xc2b280, // Khakis
    0x252525, // Black pants
    0x777777, // Gray sweatpants
    0x556b2f  // Olive green pants
].map(color => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.9
}));

const npcGenders = ["male", "female"];

const maleHairStyles = [
    "bald",
    "short",
    "bowlCut",
    "maleLong"
]

const femaleHairStyles = [
    "long",
    "ponytail",
    "twintails",
    "braids"
];

const hairColors = [
    0x211711, // Black
    0x593821, // Brown
    0xd9b45b, // Blonde
    0xa44722, // Ginger
    0x999999  // Gray
];

const facialHairStyles = [
    "none",
    "mustache",
    "goatee",
    "beard"
];

function randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function createFacialHair(head, style, color) {
    if (style === "none") return;

    const material = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.85
    });

    function addHair(x, y, z, sx, sy, sz) {
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(1, 16, 12),
            material
        );

        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, sz);

        head.add(mesh);
    }

    switch (style) {
        case "mustache":
            addHair(0, -0.055, 0.305,
                0.12, 0.028, 0.035);
            break;

        case "goatee":
            addHair(0, -0.19, 0.25,
                0.085, 0.09, 0.065);
            break;

        case "beard":
            // Chin
            addHair(0, -0.22, 0.19,
                0.19, 0.12, 0.13);

            // Left cheek
            addHair(-0.19, -0.13, 0.17,
                0.09, 0.13, 0.12);

            // Right cheek
            addHair(0.19, -0.13, 0.17,
                0.09, 0.13, 0.12);

            // Mustache
            addHair(0, -0.055, 0.305,
                0.12, 0.028, 0.035);
            break;
    }
}

// CHEF HAT

function createChefHat(head) {

    const hat = new THREE.Group();

    const hatMaterial =
        new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.9
        });

    // Lower hat band

    const band = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.35,
            0.34,
            0.28,
            24
        ),
        hatMaterial
    );

    band.position.y = 0.36;
    band.castShadow = true;

    hat.add(band);

    // Puffy upper section

    const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.39, 24, 16),
        hatMaterial
    );

    crown.scale.set(1, 0.85, 1);
    crown.position.y = 0.62;
    crown.castShadow = true;

    hat.add(crown);

    // Individual puffs

    for (let i = 0; i < 6; i++) {

        const angle = i / 6 * Math.PI * 2;

        const puff = new THREE.Mesh(
            new THREE.SphereGeometry(
                0.19, 16, 12
            ),
            hatMaterial
        );

        puff.position.set(
            Math.cos(angle) * 0.25,
            0.65,
            Math.sin(angle) * 0.25
        );

        puff.castShadow = true;

        hat.add(puff);
    }

    head.add(hat);
}

function createNPC(
    x,
    z,
    gender = randomChoice(npcGenders),
    role = "civilian"
) {
    const npc = new THREE.Group();
    const isChef = role === "chef";

npc.userData.role = role;

//const hairStyle = "maleLong";
const hairStyle = randomChoice(gender === "male" ? maleHairStyles : femaleHairStyles);
const hairColor = randomChoice(hairColors);

const facialHair = gender === "female"
    ? "none"
    : randomChoice(facialHairStyles);

npc.userData.gender = gender;
npc.userData.hairStyle = hairStyle;
npc.userData.hairColor = hairColor;
npc.userData.facialHair = facialHair;


// NPC TORSO
const torsoGeometry = new THREE.BoxGeometry(0.8, 1.0, 0.5);

const torsoMaterial = isChef
    ? new THREE.MeshStandardMaterial({
        color: 0xf5f5f5,
        roughness: 0.8
    })
    : randomChoice(shirtMaterials);

const torso = new THREE.Mesh(torsoGeometry, torsoMaterial);

torso.position.y = 1.4;
torso.castShadow = true;

npc.add(torso);
// CHEF COAT DETAILS

if (isChef) {

    const buttonGeometry =
        new THREE.SphereGeometry(
            0.035, 12, 8
        );

    const buttonMaterial =
        new THREE.MeshStandardMaterial({
            color: 0x222222
        });

    for (const x of [-0.14, 0.14]) {

        for (let i = 0; i < 4; i++) {

            const button = new THREE.Mesh(
                buttonGeometry,
                buttonMaterial
            );

            button.position.set(
                x,
                0.30 - i * 0.19,
                0.25
            );

            torso.add(button);
        }
    }
}

// NPC HEAD
const headGeometry = new THREE.SphereGeometry(0.32, 24, 16);

const skinMaterial = new THREE.MeshStandardMaterial({
    color: 0xe8b88a,
    roughness: 0.8
});

const head = new THREE.Mesh(headGeometry, skinMaterial);

head.position.y = 2.22;
head.castShadow = true;

npc.add(head);

if (isChef) {
    createChefHat(head);
} else {
    createHair(head, hairStyle, hairColor);
}

createFacialHair(head, facialHair, hairColor);

// NPC EYES
const eyeGeometry = new THREE.SphereGeometry(0.045, 12, 8);
const eyeMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111
});

for (const eyeX of [-0.11, 0.11]) {
    const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    eye.position.set(eyeX, 0.06, 0.29);
    head.add(eye);
}

// NPC MOUTH
const mouthGeometry = new THREE.SphereGeometry(1, 16, 12);

const mouthMaterial = new THREE.MeshStandardMaterial({
    color: 0x321818
});

const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);

mouth.scale.set(0.09, 0.015, 0.035);
mouth.position.set(0, -0.10, 0.30);

head.add(mouth);

// NPC LEGS
const legGeometry = new THREE.BoxGeometry(0.28, 0.98, 0.32);
legGeometry.translate(0, -0.49, 0);
const pantsMaterial = isChef
    ? new THREE.MeshStandardMaterial({
        color: 0x252525,
        roughness: 0.9
    })
    : randomChoice(pantsMaterials);

// LEFT LEG
const leftLeg = new THREE.Mesh(legGeometry, pantsMaterial);
leftLeg.position.set(-0.2, 0.98, 0);
leftLeg.castShadow = true;
npc.add(leftLeg);

// RIGHT LEG
const rightLeg = new THREE.Mesh(legGeometry, pantsMaterial);
rightLeg.position.set(0.2, 0.98, 0);
rightLeg.castShadow = true;
npc.add(rightLeg);

// NPC ARMS
const armGeometry = new THREE.BoxGeometry(0.22, 0.85, 0.25);
armGeometry.translate(0, -0.425, 0);

// LEFT ARM
const leftArm = new THREE.Mesh(armGeometry, skinMaterial);
leftArm.position.set(-0.53, 1.875, 0);
leftArm.castShadow = true;
npc.add(leftArm);

// RIGHT ARM
const rightArm = new THREE.Mesh(armGeometry, skinMaterial);
rightArm.position.set(0.53, 1.875, 0);
rightArm.castShadow = true;
npc.add(rightArm);

// NPC SHIRT SLEEVES
const sleeveLength = isChef
    ? 0.75
    : 0.85 * 0.25;

const sleeveGeometry = new THREE.BoxGeometry(
    0.26,
    sleeveLength,
    0.29
);

const leftSleeve = new THREE.Mesh(
    sleeveGeometry,
    torsoMaterial
);

leftSleeve.position.y = -sleeveLength / 2 + 0.025;
leftSleeve.castShadow = true;
leftArm.add(leftSleeve);

const rightSleeve = new THREE.Mesh(
    sleeveGeometry,
    torsoMaterial
);

rightSleeve.position.y = -sleeveLength / 2 + 0.025;
rightSleeve.castShadow = true;
rightArm.add(rightSleeve);

position: new THREE.Vector3(
    x,
    getGroundHeight(x, z),
    z
),

    scene.add(npc);
npc.userData.leftLeg = leftLeg;
npc.userData.rightLeg = rightLeg;
npc.userData.rightArm = rightArm;
npc.userData.leftArm = leftArm;
npc.userData.mouth = mouth;
console.log("NPC Appearance:", {
    gender,
    hairStyle,
    hairColor,
    facialHair
});
    return npc;
}

// NPC SIDEWALK NAVIGATION
const npcWaypoints = [];

function addWaypoint(x, z) {
    const index = npcWaypoints.length;

    npcWaypoints.push({
        position: new THREE.Vector3(x, 0.12, z),
        neighbors: []
    });

    return index;
}

function connectWaypoints(a, b) {
    npcWaypoints[a].neighbors.push(b);
    npcWaypoints[b].neighbors.push(a);
}

// PEDESTRIAN CROSSWALKS

const crosswalks = [];

const crosswalkMaterial =
    new THREE.MeshStandardMaterial({
        color: 0xffffff
    });

function createCrosswalk(a, b, crossingWidth = roadWidth) {

    const start = npcWaypoints[a].position;
    const end = npcWaypoints[b].position;

    const center = start.clone()
        .add(end)
        .multiplyScalar(0.5);

    const direction = end.clone()
        .sub(start)
        .normalize();

    const stripeCount = Math.round(crossingWidth / 1.2);
const stripeSpacing = crossingWidth / stripeCount;

    for (let i = 0; i < stripeCount; i++) {

        const offset =
            (i - (stripeCount - 1) / 2)
            * stripeSpacing;

        const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(
                0.6,
                0.015,
                1.4
            ),
            crosswalkMaterial
        );

        stripe.position.copy(center);

        stripe.position.addScaledVector(
            direction,
            offset
        );

        stripe.position.y = 0.025;

        stripe.rotation.y = Math.atan2(
            -direction.z,
            direction.x
        );

        scene.add(stripe);
    }

    connectWaypoints(a, b);

    crosswalks.push({
        a: a,
        b: b,
        start: start.clone(),
        end: end.clone(),
        center: center.clone()
    });
}

// Generate residential block routes
for (let street = 0; street < streetCount - 1; street++) {

    const streetX =
        (street - (streetCount - 1) / 2) * streetSpacing;

    const leftX = streetX + sidewalkOffset;
    const rightX = streetX + streetSpacing - sidewalkOffset;

    const topZ = -roadLength / 2 + connectorSidewalkOffset;
    const bottomZ = roadLength / 2 - connectorSidewalkOffset;

    const a = addWaypoint(leftX, topZ);
    const b = addWaypoint(rightX, topZ);
    const c = addWaypoint(rightX, bottomZ);
    const d = addWaypoint(leftX, bottomZ);

    connectWaypoints(a, b);
    connectWaypoints(b, c);
    connectWaypoints(c, d);
    connectWaypoints(d, a);
}

// CONNECT ADJACENT RESIDENTIAL BLOCKS

for (let block = 0; block < streetCount - 2; block++) {

    const currentBlock = block * 4;
    const nextBlock = (block + 1) * 4;

    // Northern crosswalk
    createCrosswalk(
        currentBlock + 1,
        nextBlock
    );

    // Southern crosswalk
    createCrosswalk(
        currentBlock + 2,
        nextBlock + 3
    );
}

// =========================
// URBAN PEDESTRIAN NETWORK
// =========================

const urbanPedestrianBlocks = [];

const urbanPedestrianOffset =
    urbanRoadWidth / 2 +
    urbanSidewalkWidth / 2;

const urbanPedestrianRows = [
    { south: -79, north: -102.5 },
    { south: -121.5, north: -152.5 },
    { south: -167.5, north: -194.5 }
];

for (const row of urbanPedestrianRows) {

    const leftX = -42 + urbanPedestrianOffset;
    const rightX = 42 - urbanPedestrianOffset;

    const sw = addWaypoint(leftX, row.south);
    const se = addWaypoint(rightX, row.south);
    const nw = addWaypoint(leftX, row.north);
    const ne = addWaypoint(rightX, row.north);

    connectWaypoints(sw, nw);
    connectWaypoints(se, ne);

    // Horizontal sidewalks exist along
    // the commercial and downtown blocks.

    if (urbanPedestrianBlocks.length > 0) {

        connectWaypoints(sw, se);
    }

    connectWaypoints(nw, ne);

    urbanPedestrianBlocks.push({
        sw,
        se,
        nw,
        ne
    });
}

// CONNECT RESIDENTIAL SIDEWALKS TO CITY

createCrosswalk(
    4,
    urbanPedestrianBlocks[0].sw,
    roadWidth
);

createCrosswalk(
    9,
    urbanPedestrianBlocks[0].se,
    roadWidth
);

// CONNECT URBAN BLOCKS ACROSS CROSS STREETS

for (
    let i = 0;
    i < urbanPedestrianBlocks.length - 1;
    i++
) {

    const south = urbanPedestrianBlocks[i];
    const north = urbanPedestrianBlocks[i + 1];

    const crossingWidth = i === 0
        ? urbanAvenueWidth
        : urbanRoadWidth;

    createCrosswalk(
        south.nw,
        north.sw,
        crossingWidth
    );

    createCrosswalk(
        south.ne,
        north.se,
        crossingWidth
    );
}

console.log("Pedestrian waypoints:", npcWaypoints.length);
console.log("Pedestrian crosswalks:", crosswalks.length);

// CIVILIAN SPAWNING
const civilians = [];
const civilianCount = 10;

for (let i = 0; i < civilianCount; i++) {
    const civilianSpawnWaypoints = [
    0,
    2,
    4,
    7,
    9,
    13,
    urbanPedestrianBlocks[0].nw,
    urbanPedestrianBlocks[1].sw,
    urbanPedestrianBlocks[2].nw,
    urbanPedestrianBlocks[2].se
];

const previousWaypoint =
    civilianSpawnWaypoints[i];

    const spawnPoint =
        npcWaypoints[previousWaypoint].position;

    const npc = createNPC(
        spawnPoint.x,
        spawnPoint.z
    );

    npc.position.copy(spawnPoint);

    civilians.push({
    npc: npc,
    previousWaypoint: previousWaypoint,
    currentWaypoint: randomChoice(
        npcWaypoints[previousWaypoint].neighbors
    ),
    walkSpeed: THREE.MathUtils.randFloat(1.5, 2.5),
    runSpeed: THREE.MathUtils.randFloat(5.5, 7),

    state: "wander",
    detectionRadius: 8,
    safeDistance: 15,
    fearTimer: 0,
    fearDuration: 3,
    stunTimer: 0,
    impactVelocity: new THREE.Vector3(),
    impactSpin: new THREE.Vector3()
});
}

// CHEF SPAWNING

const chefs = [];
const chefCount = 4;

for (let i = 0; i < chefCount; i++) {

const chefSpawnWaypoints = [
    10,
    12,
    urbanPedestrianBlocks[1].ne,
    urbanPedestrianBlocks[2].sw
];

const previousWaypoint =
    chefSpawnWaypoints[i];

    const spawnPoint =
        npcWaypoints[previousWaypoint].position;

    const npc = createNPC(
        spawnPoint.x,
        spawnPoint.z,
        "male",
        "chef"
    );

    npc.position.copy(spawnPoint);

    chefs.push({

        npc: npc,

        previousWaypoint: previousWaypoint,

        currentWaypoint: randomChoice(
            npcWaypoints[previousWaypoint].neighbors
        ),

        walkSpeed: 2.5,
        runSpeed: 7.5,

        detectionRadius: 15,
        lastKnownPosition: null,
        lastSeenTime: -Infinity,
        state: "wander",

        stunTimer: 0,

        impactVelocity: new THREE.Vector3(),
        impactSpin: new THREE.Vector3()

    });
}

console.log("Chefs spawned:", chefs.length);

/* ========================================
   DOUBLE DANISH DASH: REAL BOWL STRIPES
   Curved bands that follow the ceramic body
======================================== */

// BOWL CHARACTER ROOT
const bowl = new THREE.Group();
scene.add(bowl);

// CERAMIC BODY
const ceramic = new THREE.MeshStandardMaterial({
    color: 0xf2e5ce,
    roughness: 0.35,
    metalness: 0.0,
    side: THREE.DoubleSide
});

const bowlShape = new THREE.Shape();
bowlShape.moveTo(-0.72, 0.85);
bowlShape.quadraticCurveTo(-0.63, 0.15, 0, 0.12);
bowlShape.quadraticCurveTo(0.63, 0.15, 0.72, 0.85);
bowlShape.lineTo(0.58, 0.85);
bowlShape.quadraticCurveTo(0.48, 0.32, 0, 0.29);
bowlShape.quadraticCurveTo(-0.48, 0.32, -0.58, 0.85);
bowlShape.closePath();

const bowlGeometry = new THREE.LatheGeometry(
    [
        new THREE.Vector2(0.34, 0.12),
        new THREE.Vector2(0.48, 0.18),
        new THREE.Vector2(0.62, 0.42),
        new THREE.Vector2(0.72, 0.85)
    ],
    48
);

const body = new THREE.Mesh(bowlGeometry, ceramic);

body.position.y = 0.15;

// Make the bowl wider and slightly taller
body.scale.set(1.3, 1.15, 1.15);

body.castShadow = true;
body.receiveShadow = true;

bowl.add(body);

// THICK RIM
const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.065, 12, 48),
    ceramic
);

// Widen the rim to match the bowl
rim.scale.set(1.3, 1.17, 1.15);

// ROTATE THE RIM INTO A HORIZONTAL RING
rim.rotation.x = Math.PI / 2;

rim.position.set(0, 1.08, 0.045);
rim.castShadow = true;

bowl.add(rim);

const blueStripeMaterial = new THREE.MeshStandardMaterial({
    color: 0x2868bd,
    roughness: 0.38,
    metalness: 0.02,
    side: THREE.DoubleSide
});

const redStripeMaterial = new THREE.MeshStandardMaterial({
    color: 0xc83e43,
    roughness: 0.38,
    metalness: 0.02,
    side: THREE.DoubleSide
});

// These are the original radius/height points
// used to create our bowl's curved body.
const bowlProfile = [
    { radius: 0.34, height: 0.12 },
    { radius: 0.48, height: 0.18 },
    { radius: 0.62, height: 0.42 },
    { radius: 0.72, height: 0.85 }
];

// Find the bowl's radius at any height.
// This interpolates between profile points.
function getBowlRadius(height) {
    for (let i = 0; i < bowlProfile.length - 1; i++) {
        const lower = bowlProfile[i];
        const upper = bowlProfile[i + 1];

        if (
            height >= lower.height &&
            height <= upper.height
        ) {
            const t =
                (height - lower.height) /
                (upper.height - lower.height);

            return lower.radius +
                (upper.radius - lower.radius) * t;
        }
    }

    return 0;
}

// Build a curved band directly over the bowl.
function makeStripe(centerY, bandHeight, material) {
    const segments = 96;
    const rows = 4;

    const positions = [];
    const indices = [];

    // Convert world-like bowl heights into the
    // body's original, unscaled profile heights.
    const bottomY =
        (centerY - bandHeight / 2 - body.position.y) /
        body.scale.y;

    const topY =
        (centerY + bandHeight / 2 - body.position.y) /
        body.scale.y;

    for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        const localY = bottomY + (topY - bottomY) * t;

        // Match the radius to the bowl's curvature.
        const radius = getBowlRadius(localY);

        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;

            // Slightly lift the stripe off the ceramic
            // to prevent flickering from overlapping faces.
            const r = (radius + 0.008) * 1.15;

          positions.push(
    Math.cos(angle) * (radius + 0.008) * body.scale.x,
    body.position.y + localY * body.scale.y,
    Math.sin(angle) * (radius + 0.008) * body.scale.z
);
        }
    }

    // Connect neighboring vertices into curved faces.
    for (let row = 0; row < rows; row++) {
        for (let i = 0; i < segments; i++) {
            const a = row * (segments + 1) + i;
            const b = a + segments + 1;

            indices.push(a, b, a + 1);
            indices.push(b, b + 1, a + 1);
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const stripe = new THREE.Mesh(geometry, material);

    stripe.castShadow = true;
    stripe.receiveShadow = true;

    bowl.add(stripe);

    return stripe;
}

// BLUE — RED — BLUE
// Each band follows the bowl's actual profile.
makeStripe(0.77, 0.085, blueStripeMaterial);
makeStripe(0.65, 0.085, redStripeMaterial);
makeStripe(0.53, 0.085, blueStripeMaterial);

// GOOGLY EYES
const whiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25
});

const blackMaterial = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: 0.15
});

function makeEye(x) {
    const eye = new THREE.Group();

    const white = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 24, 16),
        whiteMaterial
    );

    white.scale.set(0.82, 1, 0.65);
    eye.add(white);

    const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 20, 10),
        blackMaterial
    );

    pupil.position.set(0.015, -0.005, 0.075);
    eye.add(pupil);

    // Position the eyes on the front of the bowl
eye.position.set(x, 0.82, 0.76);

// Give each eye a slight inward tilt
eye.rotation.z = x * -0.15;

    bowl.add(eye);
    return eye;
}

const leftEye = makeEye(-0.25);
const rightEye = makeEye(0.25);

// TINY LEGS
const legMaterial = new THREE.MeshStandardMaterial({
    color: 0x444444,
    roughness: 0.8
});

function makeLeg(x) {
    const leg = new THREE.Group();

    const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.075, 0.28, 12),
        legMaterial
    );

    upper.position.y = -0.14;
    leg.add(upper);

    const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 12),
        legMaterial
    );

    foot.scale.set(1.3, 0.55, 1.5);
    foot.position.set(0, -0.30, 0.07);
    leg.add(foot);

    leg.position.set(x, 0.32, 0);
    bowl.add(leg);

    return leg;
}

const leftLeg = makeLeg(-0.35);
const rightLeg = makeLeg(0.35);

// A LITTLE MOUTH
const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.10, 0.025, 8, 24, Math.PI),
    blackMaterial
);

mouth.position.set(0, 0.55, 0.77);
mouth.rotation.z = Math.PI;
bowl.add(mouth);

// SHADOW / CHARACTER PLACEMENT
bowl.position.set(0, 0, 0);

// =========================
// DASHLAND MONUMENT
// =========================

const dashlandMonument = new THREE.Group();

const monumentMaterials = {

    stone: new THREE.MeshStandardMaterial({
        color: 0xb5b2a9,
        roughness: 0.9
    }),

    bronze: new THREE.MeshStandardMaterial({
        color: 0xb58b48,
        metalness: 0.65,
        roughness: 0.4,
        side: THREE.DoubleSide
    }),

    darkBronze: new THREE.MeshStandardMaterial({
        color: 0x79552d,
        metalness: 0.65,
        roughness: 0.45,
        side: THREE.DoubleSide
    }),

    paving: new THREE.MeshStandardMaterial({
        color: 0xc9c7bd,
        roughness: 1
    }),

    soil: new THREE.MeshStandardMaterial({
        color: 0x594330,
        roughness: 1
    })
};

// PAVED MONUMENT PLAZA

const monumentPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.16, 18),
    monumentMaterials.paving
);

monumentPlaza.position.y = 0.04;
walkableSurfaces.push({
    minX: -8,
    maxX: 8,
    minZ: -229,
    maxZ: -211,
    height: 0.12
});
monumentPlaza.receiveShadow = true;

dashlandMonument.add(monumentPlaza);

// LOWER PEDESTAL

const monumentBase = new THREE.Mesh(
    new THREE.CylinderGeometry(
        2.5, 2.7, 0.4, 64
    ),
    monumentMaterials.stone
);

monumentBase.position.y = 0.32;
monumentBase.castShadow = true;
monumentBase.receiveShadow = true;

dashlandMonument.add(monumentBase);

// UPPER PEDESTAL

const monumentPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(
        2.1, 2.1, 1.2, 64
    ),
    monumentMaterials.stone
);

monumentPedestal.position.y = 1.12;
monumentPedestal.castShadow = true;
monumentPedestal.receiveShadow = true;

dashlandMonument.add(monumentPedestal);

// CLONE THE ORIGINAL BOWL CHARACTER

const bowlStatue = bowl.clone(true);

// REPLACE STATUE MATERIALS ONLY

bowlStatue.traverse(object => {

    if (!object.isMesh) return;

    const originalMaterial = object.material;

    const isDark =
        originalMaterial === blackMaterial ||
        originalMaterial === legMaterial;

    object.material = isDark
        ? monumentMaterials.darkBronze
        : monumentMaterials.bronze;

    object.castShadow = true;
    object.receiveShadow = true;
});

// ENLARGE THE STATUE

bowlStatue.scale.setScalar(3.5);
bowlStatue.rotation.set(0, 0, 0);
bowlStatue.position.set(0, 0, 0);

bowlStatue.updateMatrixWorld(true);

// ALIGN STATUE FEET WITH PEDESTAL

const statueBounds =
    new THREE.Box3().setFromObject(bowlStatue);

bowlStatue.position.y =
    1.72 - statueBounds.min.y;

dashlandMonument.add(bowlStatue);

// WELCOME TO DASHLAND PLAQUE

const plaqueCanvas =
    document.createElement("canvas");

plaqueCanvas.width = 1024;
plaqueCanvas.height = 320;

const plaqueCtx =
    plaqueCanvas.getContext("2d");

plaqueCtx.fillStyle = "#493722";
plaqueCtx.fillRect(0, 0, 1024, 320);

plaqueCtx.strokeStyle = "#d6b477";
plaqueCtx.lineWidth = 12;

plaqueCtx.strokeRect(16, 16, 992, 288);

plaqueCtx.fillStyle = "#f1d6a0";
plaqueCtx.textAlign = "center";
plaqueCtx.textBaseline = "middle";

plaqueCtx.font = "bold 76px Arial";
plaqueCtx.fillText("WELCOME TO", 512, 95);

plaqueCtx.font = "bold 126px Arial";
plaqueCtx.fillText("DASHLAND", 512, 220);

const plaqueTexture =
    new THREE.CanvasTexture(plaqueCanvas);

plaqueTexture.colorSpace =
    THREE.SRGBColorSpace;

const monumentPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1),
    new THREE.MeshBasicMaterial({
        map: plaqueTexture
    })
);

monumentPlaque.position.set(
    0, 1.12, 2.13
);

dashlandMonument.add(monumentPlaque);

// DECORATIVE FLOWER MATERIALS

const monumentFlowerColors = [
    0xe45c72,
    0xffd45c,
    0xfff4e8,
    0xb58cdb
].map(color =>
    new THREE.MeshStandardMaterial({
        color,
        roughness: 0.8
    })
);

const flowerStemMaterial =
    new THREE.MeshStandardMaterial({
        color: 0x397a35,
        roughness: 1
    });

const flowerStemGeometry =
    new THREE.CylinderGeometry(
        0.025, 0.035, 0.35, 6
    );

const flowerHeadGeometry =
    new THREE.SphereGeometry(
        0.13, 8, 6
    );

// REUSABLE FLOWER BED GENERATOR
const monumentFlowerBedBorders = [];
function createMonumentFlowerBed(x, z) {

    const bed = new THREE.Group();

    const border = new THREE.Mesh(
        new THREE.CylinderGeometry(
            1.8, 1.85, 0.3, 40
        ),
        monumentMaterials.stone
    );

    border.position.y = 0.27;
    bed.add(border);
monumentFlowerBedBorders.push(border);
    const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(
            1.6, 1.6, 0.08, 40
        ),
        monumentMaterials.soil
    );

    soil.position.y = 0.43;
    bed.add(soil);

    // TWO CIRCULAR ROWS OF FLOWERS

    for (const radius of [0.65, 1.3]) {

        const count = radius < 1 ? 8 : 16;

        for (let i = 0; i < count; i++) {

            const angle =
                i / count * Math.PI * 2;

            const fx = Math.cos(angle) * radius;
            const fz = Math.sin(angle) * radius;

            const stem = new THREE.Mesh(
                flowerStemGeometry,
                flowerStemMaterial
            );

            stem.position.set(fx, 0.62, fz);
            bed.add(stem);

            const flower = new THREE.Mesh(
                flowerHeadGeometry,
                monumentFlowerColors[
                    i % monumentFlowerColors.length
                ]
            );

            flower.position.set(fx, 0.83, fz);
            flower.scale.y = 0.65;

            bed.add(flower);
        }
    }

    bed.position.set(x, 0, z);

    dashlandMonument.add(bed);
}

createMonumentFlowerBed(-5.5, 0);
createMonumentFlowerBed(5.5, 0);

// POSITION THE COMPLETE MONUMENT

dashlandMonument.position.set(
    0, 0, -220
);

scene.add(dashlandMonument);

// REGISTER MONUMENT COLLISION

dashlandMonument.updateMatrixWorld(true);

const monumentCollider =
    new THREE.Box3().setFromObject(
        monumentBase
    );

monumentCollider.union(
    new THREE.Box3().setFromObject(
        monumentPedestal
    )
);

monumentCollider.union(
    new THREE.Box3().setFromObject(
        bowlStatue
    )
);

buildingColliders.push(monumentCollider);
// REGISTER FLOWER BED COLLISIONS

for (const border of monumentFlowerBedBorders) {

    const collider =
        new THREE.Box3().setFromObject(border);

    buildingColliders.push(collider);
}

console.log(
    "Monument flower bed colliders:",
    monumentFlowerBedBorders.length
);
console.log(
    "Dashland monument constructed"
);

// =========================
// STREET FURNITURE
// =========================

const streetFurniture = [];

const furnitureMaterials = {

    wood: new THREE.MeshStandardMaterial({
        color: 0xa66e3d,
        roughness: 0.85
    }),

    metal: new THREE.MeshStandardMaterial({
        color: 0x41474a,
        roughness: 0.55,
        metalness: 0.35
    }),

    hydrant: new THREE.MeshStandardMaterial({
        color: 0xc82d30,
        roughness: 0.5
    }),

    lamp: new THREE.MeshStandardMaterial({
        color: 0xffe6a2,
        emissive: 0xffe6a2,
        emissiveIntensity: 0.2
    }),

    brick: new THREE.MeshStandardMaterial({
        color: 0xa86b50,
        roughness: 1
    }),

    soil: new THREE.MeshStandardMaterial({
        color: 0x59402c
    }),

    stem: new THREE.MeshStandardMaterial({
        color: 0x478143
    })

};

const furnitureGeometryCache = new Map();

function furnitureBox(
    parent, width, height, depth,
    x, y, z, material
) {

    const key = `box:${width}:${height}:${depth}`;

    if (!furnitureGeometryCache.has(key)) {

        furnitureGeometryCache.set(
            key,
            new THREE.BoxGeometry(
                width, height, depth
            )
        );

    }

    const mesh = new THREE.Mesh(
        furnitureGeometryCache.get(key),
        material
    );

    mesh.position.set(x, y, z);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

function furnitureCylinder(
    parent, topRadius, bottomRadius,
    height, x, y, z, material
) {

    const key =
        `cylinder:${topRadius}:${bottomRadius}:${height}`;

    if (!furnitureGeometryCache.has(key)) {

        furnitureGeometryCache.set(
            key,
            new THREE.CylinderGeometry(
                topRadius,
                bottomRadius,
                height,
                12
            )
        );

    }

    const mesh = new THREE.Mesh(
        furnitureGeometryCache.get(key),
        material
    );

    mesh.position.set(x, y, z);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

// PROTECT INGREDIENT AND ENERGY SPAWNS

const furnitureProtectedLocations = [

    // PLAYER AND RETURN HOME

    [0, 0], [7, 6],

    // INGREDIENTS

    [7, -18], [-49, 30],
    [91, -42], [-77, -30],
    [35, 42], [-17.5, -121.5],
    [-69, -121.5], [66, -138],
    [0, -137], [17.5, -121.5],
    [-66, -181], [-18, -167.5],
    [18, -194.5], [69, -167.5],

    // ENERGY PICKUPS

    [-35, 6], [49, -30],
    [-91, 60], [7, 60],
    [-69, -152.5], [0, -129],
    [49.5, -139], [77, -121.5],
    [-77, -194.5], [0, -181],
    [49.5, -180], [69, -194.5]

];

// =========================
// FURNITURE ROAD EXCLUSION
// =========================

const furnitureRoadBounds = [];

scene.updateMatrixWorld(true);

scene.traverse(object => {

    if (
        object.isMesh &&
        (
            object.material === roadMaterial ||
            object.material === urbanAlleyMaterial
        )
    ) {

        furnitureRoadBounds.push(
            new THREE.Box3().setFromObject(object)
        );

    }

});

function furnitureOverlapsRoad(
    x, z, rotation, width, depth
) {

    const cos = Math.abs(Math.cos(rotation));
    const sin = Math.abs(Math.sin(rotation));

    const halfX =
        (width * cos + depth * sin) / 2 + 0.15;

    const halfZ =
        (width * sin + depth * cos) / 2 + 0.15;

    return furnitureRoadBounds.some(road =>

        x + halfX > road.min.x &&
        x - halfX < road.max.x &&
        z + halfZ > road.min.z &&
        z - halfZ < road.max.z

    );
}

function canPlaceStreetFurniture(
    group, x, z, rotation,
    width, height, depth,
    quiet = false
) {

    const radius =
        Math.hypot(width / 2, depth / 2);

    const clearance = radius + 0.75;

    if (
        isOutsideWorld(x, z, clearance) ||
        collidesWithBuilding(x, z, clearance) ||
        collidesWithStopSign(x, z, clearance)
    ) {

        if (!quiet) console.warn(
            "Furniture placement obstructed:",
            group.name, x, z
        );

        return false;
    }

    // KEEP FURNITURE OUT OF TRAFFIC

if (
    furnitureOverlapsRoad(
        x, z, rotation, width, depth
    )
) {

if (!quiet) console.warn(
        "Furniture overlaps roadway:",
        group.name, x, z
    );

    return false;
}

    // KEEP PICKUPS ACCESSIBLE

    for (const [px, pz] of furnitureProtectedLocations) {

        if (
            Math.hypot(x - px, z - pz) <
            radius + 2.5
        ) {

            if (!quiet) console.warn(
                "Furniture too close to pickup:",
                group.name, x, z
            );

            return false;
        }
    }

    // KEEP PEDESTRIAN ROUTES CLEAR

    for (const waypoint of npcWaypoints) {

        for (const neighbor of waypoint.neighbors) {

            const start = waypoint.position;

            const end =
                npcWaypoints[neighbor].position;

            const dx = end.x - start.x;
            const dz = end.z - start.z;

            const lengthSquared =
                dx * dx + dz * dz;

            if (lengthSquared === 0) continue;

            const t = THREE.MathUtils.clamp(

                (
                    (x - start.x) * dx +
                    (z - start.z) * dz
                ) / lengthSquared,

                0, 1

            );

            const nearestX = start.x + dx * t;
            const nearestZ = start.z + dz * t;

            if (
                Math.hypot(
                    x - nearestX,
                    z - nearestZ
                ) < radius + 0.8
            ) {

                if (!quiet) console.warn(
                    "Furniture obstructs pedestrian route:",
                    group.name, x, z
                );

                return false;
            }
        }
    }
    return true;
}

function registerStreetFurniture(
    group, x, z, rotation,
    width, height, depth
) {

    if (!canPlaceStreetFurniture(
        group, x, z, rotation,
        width, height, depth
    )) {
        return false;
    }

    // POSITION DECORATION

    group.position.set(
        x,
        getGroundHeight(x, z),
        z
    );

    group.rotation.y = rotation;

    group.updateMatrixWorld(true);

    // CREATE FOOTPRINT COLLIDER

    const collider = new THREE.Box3(

        new THREE.Vector3(
            -width / 2,
            0,
            -depth / 2
        ),

        new THREE.Vector3(
            width / 2,
            height,
            depth / 2
        )

    );

    collider.applyMatrix4(group.matrixWorld);

    buildingColliders.push(collider);

    scene.add(group);

    streetFurniture.push(group);

    return true;
}
// =========================
// AUTOMATIC FURNITURE PLACEMENT
// =========================

function findFurniturePlacement(
    name, x, z, rotation,
    width, height, depth,
    searchRadius = 15
) {

    const candidates = [];
    const step = 0.5;

    for (
        let dx = -searchRadius;
        dx <= searchRadius;
        dx += step
    ) {

        for (
            let dz = -searchRadius;
            dz <= searchRadius;
            dz += step
        ) {

            const distance = Math.hypot(dx, dz);

            if (distance > searchRadius) continue;

            candidates.push({
                x: x + dx,
                z: z + dz,
                distance
            });

        }
    }

    // CHECK NEAREST LOCATIONS FIRST

    candidates.sort(
        (a, b) => a.distance - b.distance
    );

    for (const candidate of candidates) {

        if (!canPlaceStreetFurniture(
            { name },
            candidate.x,
            candidate.z,
            rotation,
            width,
            height,
            depth,
            true
        )) continue;

        console.log(
            name + " placement approved:",
            candidate.x,
            candidate.z
        );

        return candidate;
    }

    console.warn(
        "No suitable placement found:",
        name, x, z
    );

    return null;
}

// =========================
// BENCHES
// =========================

function createBench(x, z, rotation = 0) {

    const bench = new THREE.Group();

    bench.name = "Bench";

    const wood = furnitureMaterials.wood;
    const metal = furnitureMaterials.metal;

    // METAL LEGS AND BACK SUPPORTS

    for (const side of [-1, 1]) {

        for (const front of [-1, 1]) {

            furnitureBox(
                bench,
                0.09, 0.48, 0.09,
                side * 0.85,
                0.24,
                front * 0.25,
                metal
            );

        }

        furnitureBox(
            bench,
            0.08, 0.65, 0.08,
            side * 0.85,
            0.75,
            -0.30,
            metal
        );

    }

    // WOODEN SEAT SLATS

    for (let i = 0; i < 4; i++) {

        furnitureBox(
            bench,
            2.1, 0.08, 0.15,
            0, 0.5,
            -0.24 + i * 0.16,
            wood
        );

    }

    // WOODEN BACKREST SLATS

    for (let i = 0; i < 3; i++) {

        furnitureBox(
            bench,
            2.1, 0.15, 0.08,
            0,
            0.67 + i * 0.17,
            -0.30,
            wood
        );

    }

    return registerStreetFurniture(
        bench, x, z, rotation,
        2.1, 1.1, 0.75
    );
}

// =========================
// FIRE HYDRANTS
// =========================

function createFireHydrant(x, z, rotation = 0) {

    const hydrant = new THREE.Group();

    hydrant.name = "Fire hydrant";

    const red = furnitureMaterials.hydrant;

    // BASE

    furnitureCylinder(
        hydrant,
        0.25, 0.29, 0.10,
        0, 0.05, 0,
        red
    );

    // MAIN BODY

    furnitureCylinder(
        hydrant,
        0.18, 0.21, 0.65,
        0, 0.42, 0,
        red
    );

    // TOP RIM

    furnitureCylinder(
        hydrant,
        0.25, 0.25, 0.08,
        0, 0.75, 0,
        red
    );

    // DOMED CAP

    furnitureCylinder(
        hydrant,
        0.10, 0.23, 0.16,
        0, 0.87, 0,
        red
    );

    // SIDE OUTLETS

    for (const side of [-1, 1]) {

        const outlet = furnitureCylinder(
            hydrant,
            0.12, 0.12, 0.20,
            side * 0.24, 0.48, 0,
            red
        );

        outlet.rotation.z = Math.PI / 2;

        const cap = furnitureCylinder(
            hydrant,
            0.15, 0.15, 0.07,
            side * 0.35, 0.48, 0,
            red
        );

        cap.rotation.z = Math.PI / 2;

    }

    // FRONT OUTLET

    const front = furnitureCylinder(
        hydrant,
        0.14, 0.14, 0.20,
        0, 0.48, 0.22,
        red
    );

    front.rotation.x = Math.PI / 2;

    return registerStreetFurniture(
        hydrant, x, z, rotation,
        0.80, 0.95, 0.70
    );
}

// =========================
// STREETLIGHTS
// =========================

function createStreetlight(x, z, rotation = 0) {

    const light = new THREE.Group();

    light.name = "Streetlight";

    const metal = furnitureMaterials.metal;

    // FOUNDATION

    furnitureCylinder(
        light,
        0.22, 0.27, 0.18,
        0, 0.09, 0,
        metal
    );

    // LOWER POLE

    furnitureCylinder(
        light,
        0.10, 0.15, 0.70,
        0, 0.45, 0,
        metal
    );

    // MAIN POLE

    furnitureCylinder(
        light,
        0.065, 0.10, 4.4,
        0, 2.9, 0,
        metal
    );

    // CURVED LAMP ARM

    const curve = new THREE.QuadraticBezierCurve3(

        new THREE.Vector3(0, 5.0, 0),

        new THREE.Vector3(0, 5.8, 0),

        new THREE.Vector3(1.25, 5.8, 0)

    );

    const arm = new THREE.Mesh(

        new THREE.TubeGeometry(
            curve, 12, 0.065, 8, false
        ),

        metal

    );

    arm.castShadow = true;

    light.add(arm);

    // LAMP HOUSING

    furnitureBox(
        light,
        0.65, 0.15, 0.35,
        1.25, 5.75, 0,
        metal
    );

    // LAMP SURFACE

    furnitureBox(
        light,
        0.52, 0.04, 0.27,
        1.25, 5.66, 0,
        furnitureMaterials.lamp
    );

    // COLLISION ONLY AROUND THE POLE

    return registerStreetFurniture(
        light, x, z, rotation,
        0.54, 5.1, 0.54
    );
}

// =========================
// FLOWER PLANTERS
// =========================

const planterFlowerMaterials = [

    0xe66483,
    0xf6cb4d,
    0xf4eee3,
    0xa48adc

].map(color =>

    new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.8
    })

);

const planterFlowerGeometry =
    new THREE.SphereGeometry(0.11, 8, 6);

function createFlowerPlanter(x, z, rotation = 0) {

    const planter = new THREE.Group();

    planter.name = "Flower planter";

    // BRICK PLANTER BODY

    furnitureBox(
        planter,
        2.4, 0.40, 0.95,
        0, 0.20, 0,
        furnitureMaterials.brick
    );

    // SOIL

    furnitureBox(
        planter,
        2.16, 0.04, 0.71,
        0, 0.40, 0,
        furnitureMaterials.soil
    );

    // FLOWERS

    for (let row = 0; row < 2; row++) {

        for (let column = 0; column < 7; column++) {

            const flowerX = -0.9 + column * 0.30;
            const flowerZ = -0.18 + row * 0.36;

            const height =
                0.22 + Math.random() * 0.12;

            furnitureCylinder(
                planter,
                0.018, 0.018, height,
                flowerX,
                0.42 + height / 2,
                flowerZ,
                furnitureMaterials.stem
            );

            const flower = new THREE.Mesh(

                planterFlowerGeometry,

                planterFlowerMaterials[
                    (row + column) %
                    planterFlowerMaterials.length
                ]

            );

            flower.position.set(
                flowerX,
                0.42 + height,
                flowerZ
            );

            planter.add(flower);

        }
    }

    return registerStreetFurniture(
        planter, x, z, rotation,
        2.4, 0.42, 0.95
    );
}

function createFlowerPlanterNearby(
    x, z, rotation = 0
) {

    const location = findFurniturePlacement(
        "Flower planter",
        x, z, rotation,
        2.4, 0.42, 0.95,
        15
    );

    if (!location) return false;

    return createFlowerPlanter(
        location.x,
        location.z,
        rotation
    );
}

// =========================
// LANDSCAPING
// =========================

const landscapingMaterials = {

    bark: new THREE.MeshStandardMaterial({
        color: 0x805634,
        roughness: 1
    }),

    leaves: [
        0x477e37,
        0x538e3e,
        0x69a449,
        0x599440
    ].map(color =>
        new THREE.MeshStandardMaterial({
            color,
            roughness: 1,
            flatShading: true
        })
    ),

    evergreen: [
        0x30623c,
        0x3c7945,
        0x4c8b4c
    ].map(color =>
        new THREE.MeshStandardMaterial({
            color,
            roughness: 1,
            flatShading: true
        })
    )

};

const foliageGeometry =
    new THREE.IcosahedronGeometry(1, 1);

const evergreenGeometry =
    new THREE.ConeGeometry(1, 1, 8);

const landscaping = [];

function addFoliage(
    parent, geometry, material,
    x, y, z, sx, sy, sz
) {

    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

function createDeciduousTree(
    x, z, size = 1
) {

    const tree = new THREE.Group();

    tree.name = "Deciduous tree";

    // TRUNK

    furnitureCylinder(
        tree,
        0.17 * size,
        0.32 * size,
        3.5 * size,
        0, 1.75 * size, 0,
        landscapingMaterials.bark
    );

    // LEAF CLUSTERS

    const clusters = [
        [0, 4.7, 0, 1.65],
        [-1.0, 3.9, 0, 1.3],
        [1.0, 4.0, 0, 1.3],
        [0, 3.9, -0.9, 1.2],
        [0, 4.0, 0.9, 1.2]
    ];

    clusters.forEach(
        ([cx, cy, cz, radius], i) => {

            addFoliage(
                tree,
                foliageGeometry,
                landscapingMaterials.leaves[
                    i % 4
                ],
                cx * size,
                cy * size,
                cz * size,
                radius * size,
                radius * size,
                radius * size
            );

        }
    );

    // SOLID TRUNK, WALKABLE CANOPY

    const placed = registerStreetFurniture(
        tree, x, z, 0,
        0.64 * size,
        3.5 * size,
        0.64 * size
    );

    if (placed) landscaping.push(tree);

    return placed;
}

function createEvergreenTree(
    x, z, size = 1
) {

    const tree = new THREE.Group();

    tree.name = "Evergreen tree";

    // TRUNK

    furnitureCylinder(
        tree,
        0.18 * size,
        0.28 * size,
        2.2 * size,
        0, 1.1 * size, 0,
        landscapingMaterials.bark
    );

    // THREE LAYERS OF FOLIAGE

    const layers = [
        [2.8, 1.8, 2.8],
        [4.0, 1.4, 2.6],
        [5.1, 1.0, 2.4]
    ];

    layers.forEach(
        ([height, radius, length], i) => {

            addFoliage(
                tree,
                evergreenGeometry,
                landscapingMaterials.evergreen[i],
                0,
                height * size,
                0,
                radius * size,
                length * size,
                radius * size
            );

        }
    );

    const placed = registerStreetFurniture(
        tree, x, z, 0,
        0.56 * size,
        2.2 * size,
        0.56 * size
    );

    if (placed) landscaping.push(tree);

    return placed;
}

function createBush(
    x, z, size = 1
) {

    const bush = new THREE.Group();

    bush.name = "Ornamental bush";

    for (let i = 0; i < 3; i++) {

        addFoliage(
            bush,
            foliageGeometry,
            landscapingMaterials.leaves[i],
            (i - 1) * 0.48 * size,
            (i === 1 ? 0.65 : 0.45) * size,
            0,
            0.65 * size,
            0.60 * size,
            0.65 * size
        );

    }

    const placed = registerStreetFurniture(
        bush, x, z, 0,
        2.26 * size,
        1.25 * size,
        1.30 * size
    );

    if (placed) landscaping.push(bush);

    return placed;
}

// =========================
// INITIAL FURNITURE PLACEMENT
// =========================

// MONUMENT AREA

createBench(-5.5, -230, 0);
createBench(5.5, -230, 0);
createBench(-5.5, -213.5, Math.PI / 2);
createBench(5.5, -213.5, -Math.PI / 2);

// RESIDENTIAL HYDRANTS

createFireHydrant(-75, -48);
createFireHydrant(9, -48);
createFireHydrant(-33, 24);
createFireHydrant(51, 24);
createFireHydrant(93, -12);

// RESIDENTIAL STREETLIGHTS

createStreetlight(-75, -60, Math.PI);
createStreetlight(-33, -60, Math.PI);
createStreetlight(9, -60, Math.PI);
createStreetlight(51, -60, Math.PI);
createStreetlight(93, -60, Math.PI);

// COMMERCIAL PLANTERS

createFlowerPlanterNearby(-17.5, -171);
createFlowerPlanterNearby(17.5, -171);

// DOWNTOWN STREETLIGHTS
createStreetlight(7, -212, -Math.PI / 2);
createStreetlight(-7, -212, -Math.PI / 2);
createStreetlight(50, -175, Math.PI);

// REPORT SUCCESSFUL PLACEMENTS

console.log(
    "Street furniture placed:",
    streetFurniture.length
);

// =========================
// RESIDENTIAL LANDSCAPING
// =========================

const backyardCenters = [
    -63, -21, 21, 63
];

for (
    let column = 0;
    column < backyardCenters.length;
    column++
) {

    const x = backyardCenters[column];

    for (let row = 0; row < 6; row++) {

        const z = -50 + row * 20;

        const size =
            0.85 + ((column + row) % 3) * 0.1;

        if ((column + row) % 3 === 0) {

            createEvergreenTree(x, z, size);

        } else {

            createDeciduousTree(x, z, size);

        }

    }
}

// DOWNTOWN COURTYARD

const courtyardTreeSize = 1.1;

const courtyardTreeLocation = findFurniturePlacement(
    "Courtyard tree",
    0, -181, 0,
    0.64 * courtyardTreeSize,
    3.5 * courtyardTreeSize,
    0.64 * courtyardTreeSize,
    6
);

if (courtyardTreeLocation) {

    createDeciduousTree(
        courtyardTreeLocation.x,
        courtyardTreeLocation.z,
        courtyardTreeSize
    );

}

createBush(-3.5, -188, 0.85);
createBush(3.5, -188, 0.85);

// =========================
// NORTHERN PUBLIC GARDENS
// =========================

const parkFurnitureStart = streetFurniture.length;

for (const side of [-1, 1]) {

    const x = side * 45.25;

    // CENTRAL GARDEN PATH

    createSidewalk(x, -224.5, 2, 27);

    // TREES

    createDeciduousTree(
        x - 3, -219, 0.9
    );

    createEvergreenTree(
        x + 3, -233, 0.85
    );

    // BENCHES FACING THE PATH

    createBench(
        x - 3, -226, Math.PI / 2
    );

    createBench(
        x + 3, -222, -Math.PI / 2
    );

    // FLOWER PLANTERS

    createFlowerPlanter(
        x - 3, -214
    );

    createFlowerPlanter(
        x + 3, -214
    );

    // REAR SHRUBBERY

    createBush(x - 3, -238, 0.8);
    createBush(x + 3, -238, 0.8);

}

// =========================
// DASHLAND CENTRAL PARK
// =========================

const centralParkSections = [
    { x: -69, width: 30 },
    { x: 0, width: 60 },
    { x: 69, width: 30 }
];

for (const park of centralParkSections) {

    // NORTH-SOUTH WALKING PATH

    createSidewalk(
        park.x, -91, 2.4, 24
    );

    // EAST-WEST WALKING PATH

    // Split at the central path to
    // avoid overlapping pavement.

    const branchLength =
        (park.width - 2.4) / 2;

    for (const side of [-1, 1]) {

        createSidewalk(

            park.x + side * (
                1.2 + branchLength / 2
            ),

            -91,
            branchLength,
            2.4

        );

    }
}

// =========================
// CENTRAL PARK FURNITURE
// =========================

for (const park of centralParkSections) {

    const x = park.x;

    for (const side of [-1, 1]) {

        // BENCHES ALONG THE PATHS

        createBench(
            x + side * 7,
            -87.5,
            Math.PI
        );

        createBench(
            x + side * 7,
            -94.5,
            0
        );

        // FLOWERS NEAR ENTRANCES

        createFlowerPlanter(
            x + side * 4,
            -82
        );

        createFlowerPlanter(
            x + side * 4,
            -100
        );

        // SHADE TREES

        createDeciduousTree(
            x + side * 12,
            -84,
            1.05
        );

        createEvergreenTree(
            x + side * 12,
            -98,
            0.9
        );

        // ORNAMENTAL BUSHES

        createBush(
            x + side * 9,
            -99,
            0.85
        );

    }

    // WALKWAY LIGHTS

    createStreetlight(
        x - 3,
        -86,
        0
    );

    createStreetlight(
        x + 3,
        -96,
        Math.PI
    );

}

// EXTRA CENTRAL PARK LANDSCAPING

for (const side of [-1, 1]) {

    createDeciduousTree(
        side * 23, -83, 1.15
    );

    createEvergreenTree(
        side * 24, -99, 1.05
    );

    createBush(
        side * 20, -87, 1
    );

    createBush(
        side * 20, -95, 1
    );

    createBench(
        side * 23, -94.5, 0
    );

}

// PUBLIC PARK CONSTRUCTION REPORT

console.log(
    "Public park decorations placed:",
    streetFurniture.length - parkFurnitureStart
);

// LANDSCAPING REPORT

console.log(
    "Landscaping objects placed:",
    landscaping.length
);

// MOVEMENT
const keys = {};

let velocityY = 0;
let isGrounded = true;
let walkTime = 0;

const clock = new THREE.Clock();

window.addEventListener('keydown', (event) => {
    keys[event.code] = true;

    if (
        event.code === 'Space' &&
        isGrounded &&
        !event.repeat
    ) {
        velocityY = 7;
        isGrounded = false;
    }

    if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']
            .includes(event.code)
    ) {
        event.preventDefault();
    }
});

window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
});

window.addEventListener('blur', () => {
    for (const key in keys) {
        keys[key] = false;
    }
});

// THIRD-PERSON CAMERA CONTROLS

let cameraYaw = 0;
let cameraPitch = 0.38;
let cameraDistance = 8.5;

const mouseSensitivity = 0.0025;

const minCameraDistance = 3;
const maxCameraDistance = 12;

const cameraRay = new THREE.Ray();
const cameraHitPoint = new THREE.Vector3();

// MOUSE LOOK

document.addEventListener("mousemove", (event) => {

    if (
        document.pointerLockElement !==
        renderer.domElement
    ) return;

    cameraYaw -= event.movementX * mouseSensitivity;

    cameraPitch += event.movementY * mouseSensitivity;

    cameraPitch = THREE.MathUtils.clamp(
        cameraPitch,
        -0.15,
        1.25
    );
});

// SCROLL WHEEL ZOOM

renderer.domElement.addEventListener("wheel", (event) => {

    if (
        document.pointerLockElement !==
        renderer.domElement
    ) return;

    event.preventDefault();

    cameraDistance = THREE.MathUtils.clamp(
        cameraDistance + event.deltaY * 0.005,
        minCameraDistance,
        maxCameraDistance
    );

}, { passive: false });

// RECAPTURE MOUSE AFTER ESCAPE

renderer.domElement.addEventListener("click", () => {

    if (
        gameStarted &&
        document.pointerLockElement !== renderer.domElement
    ) {
        renderer.domElement.requestPointerLock();
    }
});


// TITLE SCREEN ELEMENTS
const mainMenu = document.getElementById('main-menu');
const titleWords = document.querySelectorAll('.title-word');
const menuTagline = document.getElementById('menu-tagline');
const menuOptions = document.getElementById('menu-options');
const menuFooter = document.getElementById('menu-footer');

// Hide the menu details until the title finishes.
menuTagline.style.opacity = '0';
menuOptions.style.opacity = '0';
menuFooter.style.opacity = '0';

// SPLAT SOUND
const splatSound = new Audio('./Sounds/mud-splat.wav');
splatSound.preload = 'auto';
splatSound.volume = 0.8;
// =========================
// GAME AUDIO SYSTEM
// =========================

const menuMusic = new Audio(
    './Sounds/Music/mainmenu.mp3'
);

const neighborhoodAudio = new Audio(
    './Sounds/Ambient/neighborhood.mp3'
);

const birdsAudio = new Audio(
    './Sounds/Ambient/birds.mp3'
);

for (const [audio, volume] of [
    [menuMusic, 0.35],
    [neighborhoodAudio, 0.18],
    [birdsAudio, 0.12]
]) {
    audio.loop = true;
    audio.volume = volume;
    audio.preload = 'auto';
}

const stepSounds = Object.fromEntries(
    ['grass', 'asphalt', 'concrete'].map(surface => [
        surface,
        [1, 2, 3].map(n => {

            const folder =
                surface.charAt(0).toUpperCase() +
                surface.slice(1);

            const audio = new Audio(
                `./Sounds/Steps/${folder}/${folder}_${n}.mp3`
            );

            audio.preload = 'auto';

            return audio;
        })
    ])
);

function playGameAudio(audio) {
    audio.play().catch(error => {
        console.warn(
            'Audio playback:',
            audio.src,
            error.message
        );
    });
}

function syncGameAudio() {

    if (gameOver || victoryReached) return;

    if (gameStarted) {

        menuMusic.pause();

        playGameAudio(neighborhoodAudio);
        playGameAudio(birdsAudio);

    } else if (introStarted) {

        playGameAudio(menuMusic);

    }
}

function stopGameplayAudio() {

    neighborhoodAudio.pause();
    birdsAudio.pause();

    for (const sounds of Object.values(stepSounds)) {
        for (const sound of sounds) {
            sound.pause();
        }
    }
}

// Recover audio if autoplay is blocked
// following a page reload.

window.addEventListener('pointerdown', () => {

    if (introStarted && !gameOver && !victoryReached) {
        syncGameAudio();
    }

});

window.addEventListener('keydown', () => {

    if (gameStarted && neighborhoodAudio.paused) {
        syncGameAudio();
    }

});
// =========================
// FOOTSTEP SURFACE DETECTION
// =========================

const stepRay = new THREE.Raycaster();

const stepDown = new THREE.Vector3(
    0, -1, 0
);

const stepOrigin = new THREE.Vector3();

const stepSurfaces = [];

scene.updateMatrixWorld(true);

scene.traverse(object => {

    if (!object.isMesh) return;

    let surface;

    if (object === ground) {

        surface = 'grass';

    } else if (
        object.material === roadMaterial ||
        object.material === urbanAlleyMaterial
    ) {

        surface = 'asphalt';

    } else if (
        object.material === sidewalkMaterial ||
        object === monumentPlaza
    ) {

        surface = 'concrete';

    }

    if (surface) {

        object.userData.stepSurface = surface;

        stepSurfaces.push(object);

    }

});

console.log(
    "Footstep surfaces registered:",
    stepSurfaces.length
);
// =========================
// FOOTSTEP PLAYBACK
// =========================

let previousStepPhase = 0;

function updatePlayerFootsteps(active) {

    const phase = Math.floor(
        walkTime / Math.PI
    );

    if (active && phase !== previousStepPhase) {

        const leg = phase % 2
            ? leftLeg
            : rightLeg;

        const foot = leg.children[1];

        foot.getWorldPosition(stepOrigin);

        stepOrigin.y += 0.5;

        stepRay.set(stepOrigin, stepDown);

        stepRay.far = 1.5;

        const hits = stepRay.intersectObjects(
            stepSurfaces,
            false
        );

        if (hits.length > 0) {

            const surface =
                hits[0].object.userData.stepSurface;

            const sounds = stepSounds[surface];

            const sound = sounds[
                Math.floor(
                    Math.random() * sounds.length
                )
            ];

            sound.currentTime = 0;

            sound.volume = 0.45;

            sound.playbackRate =
                0.95 + Math.random() * 0.1;

            playGameAudio(sound);

        }

    }

    previousStepPhase = phase;

}

let audioUnlocked = false;

function unlockAudio() {
    audioUnlocked = true;
}
function playSplat() {
    if (!audioUnlocked) return;

    const sound = splatSound.cloneNode();
    sound.volume = 0.8;

    sound.play().catch((error) => {
        console.error('Splat playback failed:', error);
    });
}

// TITLE ANIMATION
async function playTitleAnimation() {
    // Hide all title words before the animation begins.
    titleWords.forEach((word) => {
        word.style.opacity = '0';
        word.style.transform = 'translate(-35px, -25px) scale(1.5) rotate(-5deg)';
    });

    // Let the browser apply the starting styles.
    await new Promise(requestAnimationFrame);

    for (const word of titleWords) {
        word.style.transition =
            'opacity 0.15s ease, transform 0.3s cubic-bezier(.2, 1.5, .5, 1)';

        word.style.opacity = '1';
        word.style.transform = 'translate(0, 0) scale(1) rotate(0deg)';

        playSplat();

        await new Promise((resolve) => setTimeout(resolve, 450));
    }

    // Reveal the menu after all three words land.
    menuTagline.style.transition = 'opacity 0.5s ease';
    menuOptions.style.transition = 'opacity 0.5s ease';
    menuFooter.style.transition = 'opacity 0.5s ease';

    menuTagline.style.opacity = '1';
    menuOptions.style.opacity = '1';
    menuFooter.style.opacity = '1';
}


 // DIFFICULTY SELECTION
const difficultyButtons = document.querySelectorAll('.difficulty-button');

let selectedDifficulty = 'baked';
// =========================
// DIFFICULTY COMPLETION
// =========================

const completedDifficulties = new Set();

try {

    const savedDifficulties = JSON.parse(
        localStorage.getItem(
            'dddCompletedDifficulties'
        ) || '[]'
    );

    for (const difficulty of savedDifficulties) {

        completedDifficulties.add(difficulty);

    }

} catch (error) {

    console.warn(
        'Could not read completion stars',
        error
    );

}

function updateCompletionStars() {

    difficultyButtons.forEach(button => {

        if (
            !completedDifficulties.has(
                button.dataset.difficulty
            ) ||
            button.querySelector('.completion-star')
        ) return;

        const star = document.createElement('span');

        star.className = 'completion-star';

        star.textContent = ' ★';

        star.style.color = '#ffd34d';

        star.setAttribute(
            'aria-label',
            'Completed'
        );

        button.appendChild(star);

    });

}

updateCompletionStars();
difficultyButtons.forEach((button) => {
    button.addEventListener('click', () => {
        // Remember the selected difficulty.
        selectedDifficulty = button.dataset.difficulty;

        // Update the visual selection.
        difficultyButtons.forEach((otherButton) => {
            const isSelected = otherButton === button;

            otherButton.classList.toggle('selected', isSelected);
            otherButton.setAttribute('aria-pressed', String(isSelected));
        });

        console.log('Selected difficulty:', selectedDifficulty);
    });
});

const introScreen = document.getElementById('intro-screen');
const beginButton = document.getElementById('begin-button');

let introStarted = false;

beginButton.addEventListener('click', async () => {
    if (introStarted) return;

    introStarted = true;
    beginButton.disabled = true;

    // The click unlocks audio for the title splats.
    unlockAudio();

    // Fade away the cream opening screen.
    introScreen.classList.add('fade-out');

    await new Promise((resolve) => setTimeout(resolve, 700));

    introScreen.style.display = 'none';

    // Now let the title make its grand entrance!
    await playTitleAnimation();
    syncGameAudio();
});


// GAME LOOP
const bowlWalkSpeed = 5;
const bowlSprintSpeed = 9;
const maxStamina = 100;
const staminaDrainByDifficulty = {
    undercooked: 0,
    baked: 14,
    burnt: 12.5
};
const staminaRegen = 15;
const staminaRecoveryThreshold = 20;

let stamina = maxStamina;
let exhausted = false;

const staminaHUD = document.createElement("div");

staminaHUD.id = "staminaHUD";

staminaHUD.innerHTML = `
    <div id="staminaLabel">STAMINA</div>
    <div id="staminaTrack">
        <div id="staminaFill"></div>
    </div>
`;

document.body.appendChild(staminaHUD);

const staminaFill = document.getElementById("staminaFill");
const staminaLabel = document.getElementById("staminaLabel");

function findNearestWaypoint(position) {
    let nearest = 0;
    let shortestDistance = Infinity;

    for (let i = 0; i < npcWaypoints.length; i++) {
        const distance = position.distanceToSquared(
            npcWaypoints[i].position
        );

        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearest = i;
        }
    }

    return nearest;
}

function findEscapeDirection(npc, desiredDirection) {

    const angles = [
        0, 30, -30, 60, -60,
        90, -90, 120, -120, 180
    ];

    const lookAhead = 1.5;

    for (const angle of angles) {

        const direction = desiredDirection.clone();

        direction.applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            THREE.MathUtils.degToRad(angle)
        );

        const testX =
            npc.position.x + direction.x * lookAhead;

        const testZ =
            npc.position.z + direction.z * lookAhead;

        if (
    !isOutsideWorld(testX, testZ, 0.55) &&
    !collidesWithBuilding(testX, testZ, 0.55) &&
            !collidesWithStopSign(testX, testZ, 0.55) &&
            !collidesWithCharacter(
                testX, testZ, 0.55, bowl, 0.75
            )
        ) {
            return direction;
        }
    }

    return new THREE.Vector3(0, 0, 0);
}

// =========================
// CHEF NAVIGATION
// =========================

function isChefPathClear(start, end) {

    const origin = new THREE.Vector3(
        start.x, 1, start.z
    );

    const destination = new THREE.Vector3(
        end.x, 1, end.z
    );

    const direction = destination.clone()
        .sub(origin);

    const distance = direction.length();

    if (distance < 0.001) return true;

    direction.normalize();

    const ray = new THREE.Ray(origin, direction);
    const hitPoint = new THREE.Vector3();

    for (const box of buildingColliders) {

        const expandedBox = box.clone();

        expandedBox.min.x -= 0.75;
        expandedBox.max.x += 0.75;

        expandedBox.min.z -= 0.75;
        expandedBox.max.z += 0.75;
        // TREAT LOW OBSTACLES AS SOLID
// FOR GROUND-BASED NAVIGATION

expandedBox.min.y = Math.min(
    expandedBox.min.y,
    0
);

expandedBox.max.y = Math.max(
    expandedBox.max.y,
    2
);
        if (expandedBox.containsPoint(origin)) {
            return false;
        }

        const intersection = ray.intersectBox(
            expandedBox,
            hitPoint
        );

        if (
            intersection &&
            origin.distanceTo(hitPoint) < distance
        ) {
            return false;
        }
    }

    return true;
}

const chefNavigationCorners = [];

for (const box of buildingColliders) {

    const clearance = 1;

    const corners = [
        [box.min.x - clearance, box.min.z - clearance],
        [box.min.x - clearance, box.max.z + clearance],
        [box.max.x + clearance, box.min.z - clearance],
        [box.max.x + clearance, box.max.z + clearance]
    ];

    for (const [x, z] of corners) {

        if (collidesWithBuilding(x, z, 0.8)) {
            continue;
        }

        if (
            x < worldBounds.minX + 1 ||
            x > worldBounds.maxX - 1 ||
            z < worldBounds.minZ + 1 ||
            z > worldBounds.maxZ - 1
        ) {
            continue;
        }

        chefNavigationCorners.push(
            new THREE.Vector3(x, 0.12, z)
        );
    }
}

console.log(
    "Chef navigation corners:",
    chefNavigationCorners.length
);

function getChefNavigationTarget(
    chef,
    time,
    destination = bowl.position
) {

    const start = chef.npc.position;

    // DIRECT PURSUIT WHEN POSSIBLE

    if (isChefPathClear(start, destination)) {

        chef.navigationTarget = null;
        chef.navigationTimer = 0;

        return destination;
    }

    // RETAIN CURRENT DETOUR TEMPORARILY

    if (
        chef.navigationTarget &&
        time < chef.navigationTimer &&
        start.distanceTo(
            chef.navigationTarget
        ) > 0.8
    ) {
        return chef.navigationTarget;
    }

    // FIND A NEW DETOUR

    chef.navigationTimer = time + 0.5;

    let bestTarget = null;
    let bestScore = Infinity;

    for (const corner of chefNavigationCorners) {

        const distanceToCorner = Math.hypot(
            corner.x - start.x,
            corner.z - start.z
        );

        if (distanceToCorner < 0.8) continue;

        const distanceToDestination = Math.hypot(
            destination.x - corner.x,
            destination.z - corner.z
        );

        let score =
            distanceToCorner +
            distanceToDestination;

        if (score >= bestScore) continue;

        if (!isChefPathClear(start, corner)) {
            continue;
        }

        // PREFER CORNERS WITH A CLEAR
        // ROUTE TO THE BOWL

        if (!isChefPathClear(corner, destination)) {
            score += 30;
        }

        if (score < bestScore) {

            bestScore = score;
            bestTarget = corner;
        }
    }

    chef.navigationTarget = bestTarget;

    return bestTarget || destination;
}

function hasLineOfSight(observer, target) {

    const origin = observer.position.clone();
    origin.y += 2.22;

    const destination = target.position.clone();
    destination.y += 0.8;

    const direction = destination.clone().sub(origin);
    const distance = direction.length();

    direction.normalize();

    const ray = new THREE.Ray(origin, direction);
    const hitPoint = new THREE.Vector3();

    for (const box of buildingColliders) {

        const intersection = ray.intersectBox(
            box,
            hitPoint
        );

        if (
            intersection &&
            origin.distanceTo(hitPoint) < distance
        ) {
            return false;
        }
    }

    return true;
}

// VEHICLE GENERATION

const carColors = [
    0xcc2222,
    0x2255cc,
    0xeeeeee,
    0x222222,
    0x999999,
    0x228844,
    0xeebb22
];

function createCar(x, z) {

    const car = new THREE.Group();

    const paint = new THREE.MeshStandardMaterial({
        color: randomChoice(carColors)
    });

    const glass = new THREE.MeshStandardMaterial({
        color: 0x668899,
        metalness: 0.3,
        roughness: 0.2
    });

    const rubber = new THREE.MeshStandardMaterial({
        color: 0x151515
    });

    // Main body
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.65, 3.8),
        paint
    );

    body.position.y = 0.7;
    car.add(body);

    // Passenger cabin
    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.65, 1.9),
        glass
    );

    cabin.position.set(0, 1.35, -0.25);
    car.add(cabin);

    // Roof
    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.12, 2),
        paint
    );

    roof.position.set(0, 1.72, -0.25);
    car.add(roof);

    // Wheels
    for (const side of [-1, 1]) {
        for (const axle of [-1, 1]) {

            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.36, 0.36, 0.25, 16
                ),
                rubber
            );

            wheel.rotation.z = Math.PI / 2;

            wheel.position.set(
                side * 0.9,
                0.36,
                axle * 1.25
            );

            car.add(wheel);
        }
    }

    car.position.set(x, 0, z);

    scene.add(car);

    return car;
}

// STOP SIGN MODEL

function createStopSign(x, z, rotation) {

    const sign = new THREE.Group();

    // Metal pole
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.055, 0.055, 2.5, 8
        ),
        new THREE.MeshStandardMaterial({
            color: 0x888888
        })
    );

    pole.position.y = 1.25;
    sign.add(pole);

    // Octagonal sign face
    const face = new THREE.Mesh(
        new THREE.CircleGeometry(
            0.48, 8, Math.PI / 8
        ),
        new THREE.MeshStandardMaterial({
            color: 0xffffff,
            side: THREE.DoubleSide
        })
    );

face.position.set(0, 2.5, 0.07);
    sign.add(face);

    // Generate STOP sign texture
    const canvas = document.createElement("canvas");

    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#c8102e";
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 78px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("STOP", 128, 128);

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    const front = new THREE.Mesh(
        new THREE.CircleGeometry(
            0.44, 8, Math.PI / 8
        ),
        new THREE.MeshStandardMaterial({
            map: texture
        })
    );

    front.position.set(0, 2.5, 0.08);

    sign.add(front);

    sign.position.set(x, 0.12, z);
    sign.rotation.y = rotation;

    scene.add(sign);

    return sign;
}

// TRAFFIC NETWORK

const vehicles = [];
const trafficNodes = [];
const trafficLanes = [];

const laneOffset = 3;
const junctionClearance = 11.5;

// CREATE JUNCTIONS

for (let row = 0; row < 2; row++) {

    for (let street = 0; street < streetCount; street++) {

        const x =
            (street - (streetCount - 1) / 2)
            * streetSpacing;

        const z = row === 0
            ? -roadLength / 2
            : roadLength / 2;

        trafficNodes.push({
            id: trafficNodes.length,
            position: new THREE.Vector3(x, 0, z),
            outgoing: [],
            occupiedBy: null,
            waitingQueue: []
        });
    }
}

// CREATE DIRECTED LANES

function createTrafficLane(from, to) {

    const direction = to.position.clone()
        .sub(from.position)
        .normalize();

    const right = new THREE.Vector3(
        -direction.z,
        0,
        direction.x
    );

    const start = from.position.clone()
        .addScaledVector(direction, junctionClearance)
        .addScaledVector(right, laneOffset);

    const end = to.position.clone()
        .addScaledVector(direction, -junctionClearance)
        .addScaledVector(right, laneOffset);

    const curve = new THREE.LineCurve3(start, end);

    const lane = {
        from,
        to,
        direction,
        start,
        end,
        curve,
        length: curve.getLength()
    };

    trafficLanes.push(lane);
    from.outgoing.push(lane);
}

function connectTrafficNodes(a, b) {

    createTrafficLane(a, b);
    createTrafficLane(b, a);
}

// CONNECT VERTICAL STREETS

for (let i = 0; i < streetCount; i++) {

    connectTrafficNodes(
        trafficNodes[i],
        trafficNodes[i + streetCount]
    );
}

// CONNECT HORIZONTAL STREETS

for (let row = 0; row < 2; row++) {

    for (let i = 0; i < streetCount - 1; i++) {

        const index = row * streetCount + i;

        connectTrafficNodes(
            trafficNodes[index],
            trafficNodes[index + 1]
        );
    }
}

// =========================
// URBAN TRAFFIC NETWORK
// =========================

function createUrbanTrafficNode(x, z) {

    const node = {
        id: trafficNodes.length,
        position: new THREE.Vector3(x, 0, z),
        outgoing: [],
        occupiedBy: null,
        waitingQueue: []
    };

    trafficNodes.push(node);

    return node;
}

// URBAN JUNCTIONS

const urbanTrafficRows = [];

const orderedUrbanStreets =
    [...urbanCrossStreets].sort(
        (a, b) => b.z - a.z
    );

for (const street of orderedUrbanStreets) {

    const west = createUrbanTrafficNode(
        -42,
        street.z
    );

    const east = createUrbanTrafficNode(
        42,
        street.z
    );

    urbanTrafficRows.push({
        west,
        east
    });

    // CONNECT EAST AND WEST JUNCTIONS

    connectTrafficNodes(west, east);
}

// CONNECT URBAN DISTRICT TO RESIDENTIAL DISTRICT

const westResidentialJunction =
    trafficNodes.find(node =>
        node.position.x === -42 &&
        node.position.z === -72
    );

const eastResidentialJunction =
    trafficNodes.find(node =>
        node.position.x === 42 &&
        node.position.z === -72
    );

connectTrafficNodes(
    westResidentialJunction,
    urbanTrafficRows[0].west
);

connectTrafficNodes(
    eastResidentialJunction,
    urbanTrafficRows[0].east
);

// CONNECT NORTHBOUND URBAN STREETS

for (
    let i = 0;
    i < urbanTrafficRows.length - 1;
    i++
) {

    connectTrafficNodes(
        urbanTrafficRows[i].west,
        urbanTrafficRows[i + 1].west
    );

    connectTrafficNodes(
        urbanTrafficRows[i].east,
        urbanTrafficRows[i + 1].east
    );
}

console.log("Traffic junctions:", trafficNodes.length);
console.log("Traffic lanes:", trafficLanes.length);

// INTERSECTION STOP SIGNS

const stopLineMaterial =
    new THREE.MeshStandardMaterial({
        color: 0xffffff
    });

for (const lane of trafficLanes) {

    const right = new THREE.Vector3(
        -lane.direction.z,
        0,
        lane.direction.x
    );

    const stopPosition = lane.end.clone()
        .addScaledVector(lane.direction, 2.1);

    // DETERMINE ROAD WIDTH

const isMainAvenue =
    lane.from.position.z === -112 &&
    lane.to.position.z === -112;

const currentRoadWidth = isMainAvenue
    ? urbanAvenueWidth
    : roadWidth;

const signOffset =
    currentRoadWidth / 2 - laneOffset + 0.1;

// POSITION STOP SIGN OUTSIDE ASPHALT

const signPosition = stopPosition.clone()
    .addScaledVector(right, signOffset)
    .addScaledVector(lane.direction, 0.5);

    const rotation = Math.atan2(
        -lane.direction.x,
        -lane.direction.z
    );

    createStopSign(
        signPosition.x,
        signPosition.z,
        rotation
    );
stopSignColliders.push({
    x: signPosition.x,
    z: signPosition.z,
    radius: 0.12
});
    // Painted stop line

    const stopLine = new THREE.Mesh(
        new THREE.BoxGeometry(5.4, 0.015, 0.3),
        stopLineMaterial
    );

    stopLine.position.copy(stopPosition);
    stopLine.position.y = 0.025;

    stopLine.rotation.y = Math.atan2(
        lane.direction.x,
        lane.direction.z
    );

    scene.add(stopLine);
}

// TRAFFIC SPAWNING

const vehicleCount = 12;

const availableLanes = [...trafficLanes];

for (let i = 0; i < vehicleCount; i++) {

    const index = Math.floor(
        Math.random() * availableLanes.length
    );

    const lane = availableLanes.splice(index, 1)[0];

    const distance = lane.length * 0.5;

    const position = lane.curve.getPointAt(
        distance / lane.length
    );

    const car = createCar(position.x, position.z);

    car.rotation.y = Math.atan2(
        lane.direction.x,
        lane.direction.z
    );

    vehicles.push({
        car,
        lane,
        distance,

        state: "driving",
        stopTimer: 0,
        requiredStopTime: 1,

        nextLane: null,
        junction: null,
        turnCurve: null,
        turnLength: 0,
        turnDistance: 0,

        speed: 0,
        maxSpeed: THREE.MathUtils.randFloat(8, 12),

        acceleration: 4,
        braking: 12,

        followingDistance: 6,
        detectionDistance: 16
    });
}

// SOLID VEHICLE COLLISION

function collidesWithVehicle(x, y, z, radius) {

    for (const vehicle of vehicles) {

        const local = vehicle.car.worldToLocal(
            new THREE.Vector3(x, y, z)
        );

        // Allow characters to pass above the roof
        if (local.y >= 1.85) continue;

        const closestX = THREE.MathUtils.clamp(
            local.x, -1.05, 1.05
        );

        const closestZ = THREE.MathUtils.clamp(
            local.z, -1.9, 1.9
        );

        const dx = local.x - closestX;
        const dz = local.z - closestZ;

        if (dx * dx + dz * dz < radius * radius) {
            return true;
        }
    }

    return false;
}

function resolveVehicleOverlap(vehicle, object, radius) {

    const local = vehicle.car.worldToLocal(
        object.position.clone()
    );

    if (local.y >= 1.85) return;
if (object === bowl && bowlStunned &&
    bowlImpactVelocity.y > 0) {
    return;
}

const civilian = [...civilians, ...chefs].find(
    c => c.npc === object
);

if (civilian &&
    civilian.state === "stunned" &&
    civilian.impactVelocity.y > 0) {
    return;
}
    const halfWidth = 1.05 + radius;
    const halfLength = 1.9 + radius;

    if (
        Math.abs(local.x) >= halfWidth ||
        Math.abs(local.z) >= halfLength
    ) {
        return;
    }

    const overlapX = halfWidth - Math.abs(local.x);
    const overlapZ = halfLength - Math.abs(local.z);

    if (overlapX < overlapZ) {

        local.x =
            (local.x >= 0 ? 1 : -1) *
            (halfWidth + 0.02);

    } else {

        local.z =
            (local.z >= 0 ? 1 : -1) *
            (halfLength + 0.02);
    }

    const correctedPosition =
        vehicle.car.localToWorld(local);

    if (
    !isOutsideWorld(
        correctedPosition.x,
        correctedPosition.z,
        radius
    ) &&
    !collidesWithBuilding(
        correctedPosition.x,
        correctedPosition.z,
        radius
    )
) {
        object.position.x = correctedPosition.x;
        object.position.z = correctedPosition.z;
    }
}

function vehicleHitsNPC(vehicle, npc) {

    const radius = npc === bowl ? 0.75 : 0.55;

    const local = vehicle.car.worldToLocal(
        npc.position.clone()
    );

    if (local.y >= 1.85) return false;

    const closestX = THREE.MathUtils.clamp(
        local.x, -1.05, 1.05
    );

    const closestZ = THREE.MathUtils.clamp(
        local.z, -1.9, 1.9
    );

    const dx = local.x - closestX;
    const dz = local.z - closestZ;

    return dx * dx + dz * dz < radius * radius;
}

function hitCivilian(civilian, vehicle) {

    const npc = civilian.npc;

    const forward = new THREE.Vector3(0, 0, 1);

    forward.applyQuaternion(
        vehicle.car.quaternion
    );

    civilian.state = "stunned";
    civilian.stunTimer = 4;

    civilian.impactVelocity.copy(forward);

    civilian.impactVelocity.multiplyScalar(
        vehicle.speed * 0.15
    );

    civilian.impactVelocity.y = 10;

    civilian.impactSpin.set(
        THREE.MathUtils.randFloat(-8, 8),
        THREE.MathUtils.randFloat(-4, 4),
        THREE.MathUtils.randFloat(-8, 8)
    );
}

function getTrafficSpeed(vehicle) {

    let targetSpeed = vehicle.maxSpeed;

    if (vehicle.state === "turning") {
        return Math.min(targetSpeed, 5);
    }

    for (const other of vehicles) {

        if (other === vehicle) continue;
        if (other.state !== "driving") continue;
        if (other.lane !== vehicle.lane) continue;

        const gap =
            other.distance - vehicle.distance;

        if (gap <= 0) continue;

        if (gap < vehicle.detectionDistance) {

            const safeSpeed = Math.max(
                0,
                other.speed +
                (gap - vehicle.followingDistance) * 1.5
            );

            targetSpeed = Math.min(
                targetSpeed,
                safeSpeed
            );
        }
    }

    // Slow down approaching a junction

    const remaining =
        vehicle.lane.length - vehicle.distance;

    const stoppingSpeed = Math.sqrt(
        2 * vehicle.braking * Math.max(0, remaining)
    );

    return Math.min(targetSpeed, stoppingSpeed);
}

function chooseNextLane(vehicle) {

    const junction = vehicle.lane.to;

    const options = junction.outgoing.filter(
        lane => lane.to !== vehicle.lane.from
    );

    if (options.length === 0) {
        return null;
    }

    return randomChoice(options);
}

function canEnterLane(lane, vehicle) {

    for (const other of vehicles) {

        if (other === vehicle) continue;

        if (
            other.state === "driving" &&
            other.lane === lane &&
            other.distance < 6
        ) {
            return false;
        }

        if (
            other.state === "turning" &&
            other.nextLane === lane
        ) {
            return false;
        }
    }

    return true;
}

// PEDESTRIAN RIGHT OF WAY

function getCivilianCrosswalk(civilian) {

    if (civilian.state !== "wander") {
        return null;
    }

    return crosswalks.find(crosswalk =>

        (
            crosswalk.a === civilian.previousWaypoint &&
            crosswalk.b === civilian.currentWaypoint
        ) ||

        (
            crosswalk.b === civilian.previousWaypoint &&
            crosswalk.a === civilian.currentWaypoint
        )

    ) || null;
}

function getCrosswalkJunction(crosswalk) {

    const crossesEastWestRoad =
        Math.abs(
            crosswalk.end.z - crosswalk.start.z
        ) >
        Math.abs(
            crosswalk.end.x - crosswalk.start.x
        );

    return trafficNodes.find(junction => {

        const dx = Math.abs(
            junction.position.x - crosswalk.center.x
        );

        const dz = Math.abs(
            junction.position.z - crosswalk.center.z
        );

        if (crossesEastWestRoad) {

            return dx <= junctionClearance &&
                   dz < 0.1;
        }

        return dx < 0.1 &&
               dz <= junctionClearance;
    });
}

function pedestriansHaveRightOfWay(junction) {

    return [...civilians, ...chefs].some(civilian => {

        const crosswalk =
            getCivilianCrosswalk(civilian);

        if (!crosswalk) return false;

        return getCrosswalkJunction(crosswalk)
            === junction;
    });
}

function beginTrafficTurn(vehicle) {

    const junction = vehicle.lane.to;

    if (junction.occupiedBy !== null) return false;
    // Yield to pedestrians

if (pedestriansHaveRightOfWay(junction)) {
    return false;
}
    // Only the first waiting vehicle may proceed

if (junction.waitingQueue[0] !== vehicle) {
    return false;
}

if (vehicle.stopTimer < vehicle.requiredStopTime) {
    return false;
}

    if (!vehicle.nextLane) {
        vehicle.nextLane = chooseNextLane(vehicle);
    }

    if (!vehicle.nextLane) return false;

    if (!canEnterLane(vehicle.nextLane, vehicle)) {
        return false;
    }

    junction.occupiedBy = vehicle;
junction.waitingQueue.shift();

vehicle.stopTimer = 0;
    vehicle.junction = junction;

    const start = vehicle.lane.end.clone();
    const end = vehicle.nextLane.start.clone();

    const controlA = start.clone()
        .addScaledVector(vehicle.lane.direction, 6);

    const controlB = end.clone()
        .addScaledVector(vehicle.nextLane.direction, -6);

    vehicle.turnCurve = new THREE.CubicBezierCurve3(
        start,
        controlA,
        controlB,
        end
    );

    vehicle.turnLength = vehicle.turnCurve.getLength();
    vehicle.turnDistance = 0;

    vehicle.state = "turning";

    return true;
}

function updateTrafficVehicle(vehicle, delta) {

    const targetSpeed = getTrafficSpeed(vehicle);

    if (vehicle.speed < targetSpeed) {

        vehicle.speed = Math.min(
            targetSpeed,
            vehicle.speed + vehicle.acceleration * delta
        );

    } else {

        vehicle.speed = Math.max(
            targetSpeed,
            vehicle.speed - vehicle.braking * delta
        );
    }

    let travel = vehicle.speed * delta;

    let position;
    let direction;

    if (vehicle.state === "driving") {

        // Prevent rear-end collisions

        for (const other of vehicles) {

            if (other === vehicle) continue;
            if (other.state !== "driving") continue;
            if (other.lane !== vehicle.lane) continue;

            const gap =
                other.distance - vehicle.distance;

            if (gap <= 0) continue;

            travel = Math.min(
                travel,
                Math.max(0, gap - 4.5)
            );
        }

        travel = Math.min(
            travel,
            vehicle.lane.length - vehicle.distance
        );

        vehicle.speed =
            travel / Math.max(delta, 0.000001);

        vehicle.distance += travel;

        const progress = THREE.MathUtils.clamp(
            vehicle.distance / vehicle.lane.length,
            0, 1
        );

        position = vehicle.lane.curve.getPointAt(progress);

        direction = vehicle.lane.direction;

        // Arrived at intersection

if (
    vehicle.lane.length - vehicle.distance
    < 0.05
) {

    vehicle.distance = vehicle.lane.length;
    position = vehicle.lane.end.clone();
    vehicle.speed = 0;

    const junction = vehicle.lane.to;

    // Register arrival only once

    if (!junction.waitingQueue.includes(vehicle)) {

        junction.waitingQueue.push(vehicle);

        vehicle.stopTimer = 0;

    } else {

        vehicle.stopTimer += delta;
    }

    // Proceed only after stopping
    // and receiving right-of-way

        beginTrafficTurn(vehicle);
}

    } else if (vehicle.state === "turning") {

        vehicle.turnDistance = Math.min(
            vehicle.turnDistance + travel,
            vehicle.turnLength
        );

        const progress =
            vehicle.turnDistance / vehicle.turnLength;

        position = vehicle.turnCurve.getPointAt(progress);

        direction = vehicle.turnCurve.getTangentAt(progress);

        // Finished crossing intersection

        if (progress >= 1) {

            vehicle.junction.occupiedBy = null;

            vehicle.lane = vehicle.nextLane;
            vehicle.distance = 0;

            vehicle.nextLane = null;
            vehicle.junction = null;

            vehicle.state = "driving";
        }
    }

    vehicle.car.position.copy(position);

    vehicle.car.rotation.y = Math.atan2(
        direction.x,
        direction.z
    );
}

// BOWL IMPACT SYSTEM

let bowlStunned = false;
let bowlStunTimer = 0;
let bowlImpactImmunity = 0;

const bowlImpactVelocity = new THREE.Vector3();
const bowlImpactSpin = new THREE.Vector3();

function getBowlGroundY() {

    return getGroundHeight(
        bowl.position.x,
        bowl.position.z
    );
}

function hitBowl(vehicle) {

    if (bowlStunned || bowlImpactImmunity > 0) {
        return;
    }

    bowlStunned = true;
    bowlStunTimer = 2;
    dropAllIngredients();

    const forward = new THREE.Vector3(0, 0, 1);

    forward.applyQuaternion(
        vehicle.car.quaternion
    );

    bowlImpactVelocity.copy(forward);

    bowlImpactVelocity.multiplyScalar(
        vehicle.speed * 0.15
    );

    bowlImpactVelocity.y = 10;

    bowlImpactSpin.set(
        THREE.MathUtils.randFloat(-10, 10),
        THREE.MathUtils.randFloat(-6, 6),
        THREE.MathUtils.randFloat(-10, 10)
    );
}

function updateBowlImpact(delta) {

    bowlImpactImmunity = Math.max(
        0,
        bowlImpactImmunity - delta
    );

    if (!bowlStunned) return;

    bowlStunTimer -= delta;

    if (
        bowl.position.y > getBowlGroundY() ||
        bowlImpactVelocity.y > 0
    ) {

        bowlImpactVelocity.y -= 18 * delta;

        moveWithCollision(
            bowl,
            bowlImpactVelocity.x * delta,
            bowlImpactVelocity.z * delta,
            0.75
        );

        bowl.position.y +=
            bowlImpactVelocity.y * delta;

        bowl.rotation.x +=
            bowlImpactSpin.x * delta;

        bowl.rotation.y +=
            bowlImpactSpin.y * delta;

        bowl.rotation.z +=
            bowlImpactSpin.z * delta;

        if (bowl.position.y <= getBowlGroundY()) {

            bowl.position.y = getBowlGroundY();

            bowlImpactVelocity.set(0, 0, 0);
            bowlImpactSpin.set(0, 0, 0);

            bowl.rotation.x = Math.PI / 2;
            bowl.rotation.z = 0;
        }
    }

    if (bowlStunTimer <= 0) {

        bowlStunned = false;
        bowlImpactImmunity = 1.5;
        velocityY = 0;
isGrounded = true;

        bowl.position.y = getBowlGroundY();

        bowl.rotation.x = 0;
        bowl.rotation.z = 0;

        bowlImpactVelocity.set(0, 0, 0);
        bowlImpactSpin.set(0, 0, 0);
    }
}

function avoidNearbyCivilians(
    civilian,
    direction,
    ignoreBowl = false
) {
const pedestrians = [...civilians, ...chefs];
    const npc = civilian.npc;
    const detectionDistance = 2.5;
    const lookAhead = 1.3;

    function isDirectionClear(candidate) {

        const x = npc.position.x +
            candidate.x * lookAhead;

        const z = npc.position.z +
            candidate.z * lookAhead;
        if (isOutsideWorld(x, z, 0.55)) {
            return false;
        }
        if (collidesWithBuilding(x, z, 0.55)) {
            return false;
        }
        if (collidesWithStopSign(x, z, 0.55)) {
    return false;
        }
        if (collidesWithVehicle(
            x, npc.position.y, z, 0.55
        )) {
            return false;
        }

        if (!ignoreBowl && collidesWithCharacter(
    x, z, 0.55, bowl, 0.75
)) {
    return false;
}

        for (const other of pedestrians) {

            if (other === civilian) continue;
            if (other.state === "stunned") continue;

            if (collidesWithCharacter(
                x, z, 0.55, other.npc, 0.55
            )) {
                return false;
            }
        }

        return true;
    }

    let pedestrianAhead = false;

    for (const other of pedestrians) {

        if (other === civilian) continue;
        if (other.state === "stunned") continue;

        const offset = other.npc.position.clone()
            .sub(npc.position);

        offset.y = 0;

        const distance = offset.length();

        if (
            distance < detectionDistance &&
            distance > 0.001 &&
            direction.dot(offset.normalize()) > 0.5
        ) {
            pedestrianAhead = true;
            break;
        }
    }

    if (!pedestrianAhead &&
        isDirectionClear(direction)) {
        return direction;
    }

    const angles = [
        -45, 45,
        -90, 90,
        -135, 135,
        180
    ];

    for (const angle of angles) {

        const candidate = direction.clone()
            .applyAxisAngle(
                new THREE.Vector3(0, 1, 0),
                THREE.MathUtils.degToRad(angle)
            );

        if (isDirectionClear(candidate)) {
            return candidate;
        }
    }

    return new THREE.Vector3(0, 0, 0);
}

// CHEF PATROL MOVEMENT

function updateChef(chef, delta, time) {

    const npc = chef.npc;
// STUNNED CHEF

if (chef.state === "stunned") {

    chef.stunTimer -= delta;

    if (
        npc.position.y > 0.12 ||
        chef.impactVelocity.y > 0
    ) {

        chef.impactVelocity.y -= 18 * delta;

        moveWithCollision(
            npc,
            chef.impactVelocity.x * delta,
            chef.impactVelocity.z * delta,
            0.55
        );

        npc.position.y +=
            chef.impactVelocity.y * delta;

        npc.rotation.x +=
            chef.impactSpin.x * delta;

        npc.rotation.y +=
            chef.impactSpin.y * delta;

        npc.rotation.z +=
            chef.impactSpin.z * delta;

        if (npc.position.y <= 0.12) {

            npc.position.y = 0.12;

            chef.impactVelocity.set(0, 0, 0);
            chef.impactSpin.set(0, 0, 0);

            npc.rotation.x = Math.PI / 2;
            npc.rotation.z = 0;
        }
    }

    // RELAX LIMBS DURING INCAPACITATION

    npc.userData.leftLeg.rotation.x = 0;
    npc.userData.rightLeg.rotation.x = 0;
    npc.userData.leftArm.rotation.x = 0;
    npc.userData.rightArm.rotation.x = 0;

    // RETURN TO DUTY

    if (chef.stunTimer <= 0) {

        npc.rotation.x = 0;
        npc.rotation.z = 0;

        npc.position.y = 0.12;

        chef.state = "recover";

        chef.currentWaypoint =
            findNearestWaypoint(npc.position);

        chef.previousWaypoint = -1;
    }

    return;
}
    const nearbyCharacters = [

        { object: bowl, radius: 0.75 },

        ...[...civilians, ...chefs]
            .filter(other =>
                other !== chef &&
                other.state !== "stunned"
            )
            .map(other => ({
                object: other.npc,
                radius: 0.55
            }))
    ];
// CHEF DETECTION AND PURSUIT

const distanceToBowl = Math.hypot(
    npc.position.x - bowl.position.x,
    npc.position.z - bowl.position.z
);

const detectionRadius =
    selectedDifficulty === "burnt"
        ? 25
        : chef.detectionRadius;

const canSeeBowl =
    distanceToBowl < detectionRadius &&
    hasLineOfSight(npc, bowl);

if (canSeeBowl) {

    chef.state = "chase";

    chef.lastKnownPosition =
        bowl.position.clone();

    chef.lastSeenTime = time;

} else if (chef.state === "chase") {

    const canInvestigate =
        selectedDifficulty === "burnt" &&
        chef.lastKnownPosition !== null &&
        time - chef.lastSeenTime < 5 &&
        Math.hypot(
            npc.position.x -
                chef.lastKnownPosition.x,
            npc.position.z -
                chef.lastKnownPosition.z
        ) > 1;

    if (!canInvestigate) {

        chef.state = "recover";

        chef.lastKnownPosition = null;
        chef.lastSeenTime = -Infinity;

        chef.navigationTarget = null;
        chef.navigationTimer = 0;

        chef.currentWaypoint =
            findNearestWaypoint(npc.position);

        chef.previousWaypoint = -1;
    }
}

// CHASE BEHAVIOR

if (chef.state === "chase") {

    const chaseSpeed =
        selectedDifficulty === "undercooked"
            ? chef.walkSpeed
            : chef.runSpeed;

    const pursuitDestination = canSeeBowl
    ? bowl.position
    : chef.lastKnownPosition;

const navigationTarget =
    getChefNavigationTarget(
        chef,
        time,
        pursuitDestination
    );

const direction = new THREE.Vector3(
    navigationTarget.x - npc.position.x,
    0,
    navigationTarget.z - npc.position.z
).normalize();

    const steeredDirection =
        avoidNearbyCivilians(chef, direction, true);

    const previousPosition = npc.position.clone();

    moveWithCollision(
        npc,
        steeredDirection.x * chaseSpeed * delta,
        steeredDirection.z * chaseSpeed * delta,
        0.55,
        nearbyCharacters
    );

    npc.rotation.y = Math.atan2(
        direction.x,
        direction.z
    );

    const actuallyMoving =
        npc.position.distanceToSquared(
            previousPosition
        ) > 0.000001;

    const running =
        selectedDifficulty !== "undercooked";

    const swing = actuallyMoving
        ? Math.sin(time * (running ? 18 : 10))
            * (running ? 0.85 : 0.5)
        : 0;

    npc.userData.leftLeg.rotation.x = swing;
    npc.userData.rightLeg.rotation.x = -swing;

    // GLORIOUS ZOMBIE ARMS

    npc.userData.leftArm.rotation.x = -Math.PI / 2;
    npc.userData.rightArm.rotation.x = -Math.PI / 2;

    return;
}
    // CROSSWALK RIGHT OF WAY

    const activeCrosswalk =
        getCivilianCrosswalk(chef);

    if (activeCrosswalk) {

        const junction =
            getCrosswalkJunction(activeCrosswalk);

        if (junction && junction.occupiedBy !== null) {

            npc.userData.leftLeg.rotation.x = 0;
            npc.userData.rightLeg.rotation.x = 0;

            npc.userData.leftArm.rotation.x = 0;
            npc.userData.rightArm.rotation.x = 0;

            return;
        }
    }

    // PATROL TARGET

    const previousPosition = npc.position.clone();

    const target =
        npcWaypoints[chef.currentWaypoint].position;

    const direction = target.clone()
        .sub(npc.position);

    direction.y = 0;

    const distance = direction.length();

    const step = chef.walkSpeed * delta;

    if (distance > 0.001) {

        direction.normalize();

        const travel = Math.min(step, distance);

        const steeredDirection =
            avoidNearbyCivilians(chef, direction);

        moveWithCollision(
            npc,
            steeredDirection.x * travel,
            steeredDirection.z * travel,
            0.55,
            nearbyCharacters
        );

        if (steeredDirection.lengthSq() > 0) {

            npc.rotation.y = Math.atan2(
                steeredDirection.x,
                steeredDirection.z
            );
        }
    }

    // SELECT NEXT WAYPOINT

    if (
    Math.hypot(
        npc.position.x - target.x,
        npc.position.z - target.z
    ) < 0.001
) {
chef.state = "wander";
        const neighbors =
            npcWaypoints[chef.currentWaypoint].neighbors;

        const options = neighbors.filter(
            index => index !== chef.previousWaypoint
        );

        const nextWaypoint = randomChoice(
            options.length > 0 ? options : neighbors
        );

        chef.previousWaypoint =
            chef.currentWaypoint;

        chef.currentWaypoint = nextWaypoint;
    }

    // CHEF WALKING ANIMATION

    const actuallyMoving =
        npc.position.distanceToSquared(
            previousPosition
        ) > 0.000001;

    const swing = actuallyMoving
        ? Math.sin(time * 10) * 0.5
        : 0;

    npc.userData.leftLeg.rotation.x = swing;
    npc.userData.rightLeg.rotation.x = -swing;

    npc.userData.leftArm.rotation.x = -swing * 0.7;
    npc.userData.rightArm.rotation.x = swing * 0.7;
}

// GAME OVER SYSTEM

let gameOver = false;
let captureImmunity = 0;

const retrySnapshotKey = "dddRetrySnapshot";

const gameOverScreen = document.createElement("div");

gameOverScreen.id = "gameOverScreen";

gameOverScreen.innerHTML = `
    <div class="game-over-title">

        <div class="game-over-word">
            <span>G</span>
            <span>A</span>
            <span>M</span>
            <span>E</span>
        </div>

        <div class="game-over-word">
            <span>O</span>
            <span>V</span>
            <span>E</span>
            <span>R</span>
        </div>

    </div>

    <img
        id="gameOverImage"
        src="./Images/chefGameOver.png"
        alt="Game Over"
    >

    <div class="game-over-buttons">

        <button id="retryButton">
            TRY AGAIN
        </button>

        <button id="returnMenuButton">
            MAIN MENU
        </button>

    </div>
`;

document.body.appendChild(gameOverScreen);

document.getElementById("retryButton")
    .addEventListener("click", () => {

        saveRetryProgress();

        sessionStorage.setItem(
            "retryDifficulty",
            selectedDifficulty
        );

        window.location.reload();
    });

document.getElementById("returnMenuButton")
    .addEventListener("click", () => {

        sessionStorage.removeItem("retryDifficulty");
        sessionStorage.removeItem(retrySnapshotKey);

        sessionStorage.setItem(
            "returnToMenu",
            "true"
        );

        window.location.reload();
    });

function triggerGameOver(captureType) {

    if (gameOver || captureImmunity > 0) return;

    gameOver = true;
    gameStarted = false;
    stopGameplayAudio();

    document.exitPointerLock();

    staminaHUD.style.display = "none";
    minimap.style.display = "none";
    ingredientHUD.hidden = true;
    homeMarker.visible = false;
    returnHomeMessage.style.display = "none";

    if (captureType === "chef") {

        document.getElementById("gameOverImage").src =
            "./Images/chefGameOver.png";
    }

    gameOverScreen.classList.add("visible");

    console.log("Game over:", captureType);
}

// INGREDIENT SYSTEM

const ingredientRequirements = {
    flour: 2,
    sugar: 2,
    icing: 2,
    milk: 2,
    eggs: 2,
    butter: 2,
    strawberries: 1,
    creamCheese: 1
};

const ingredients = [];

const collectedIngredients = {
    flour: 0,
    sugar: 0,
    icing: 0,
    milk: 0,
    eggs: 0,
    butter: 0,
    strawberries: 0,
    creamCheese: 0
};

const totalIngredients = Object.values(
    ingredientRequirements
).reduce((total, amount) => total + amount, 0);

let collectedCount = 0;
let lastIngredientCheckpoint = null;

const ingredientPickupRadius = 1.35;

function createFlourMesh() {
    const flour = new THREE.Group();

    const paperMaterial = new THREE.MeshStandardMaterial({
        color: 0xc9a477,
        roughness: 0.95
    });

    // MAIN PAPER BAG
    const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.1, 0.5),
        paperMaterial
    );

    flour.add(bag);

    // FOLDED TOP
    const fold = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.16, 0.24),
        paperMaterial
    );

    fold.position.set(0, 0.6, 0);
    flour.add(fold);

    // FLOUR LABEL
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#59402b";
    ctx.font = "bold 100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("FLOUR", 256, 128);

    const labelTexture = new THREE.CanvasTexture(canvas);

    const labelMaterial = new THREE.MeshBasicMaterial({
        map: labelTexture,
        transparent: true,
        depthWrite: false
    });

    // FRONT LABEL
    const frontLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.78, 0.39),
        labelMaterial
    );

    frontLabel.position.z = 0.251;
    flour.add(frontLabel);

    // BACK LABEL
    const backLabel = frontLabel.clone();

    backLabel.position.z = -0.251;
    backLabel.rotation.y = Math.PI;

    flour.add(backLabel);

    return flour;
}

function createSugarMesh() {
    const sugar = new THREE.Group();

    const whiteMaterial = new THREE.MeshStandardMaterial({
        color: 0xf5f5f5,
        roughness: 0.9
    });

    const blueMaterial = new THREE.MeshStandardMaterial({
        color: 0x2878c8,
        roughness: 0.9
    });

    // WHITE UPPER HALF
    const upperBag = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.55, 0.48),
        whiteMaterial
    );

    upperBag.position.y = 0.275;
    sugar.add(upperBag);

    // BLUE LOWER HALF
    const lowerBag = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.55, 0.48),
        blueMaterial
    );

    lowerBag.position.y = -0.275;
    sugar.add(lowerBag);

    // FOLDED TOP
    const fold = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.14, 0.22),
        whiteMaterial
    );

    fold.position.y = 0.6;
    sugar.add(fold);

    // SUGAR LABEL
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#195b9e";
    ctx.font = "bold 100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("SUGAR", 256, 128);

    const labelTexture = new THREE.CanvasTexture(canvas);

    const labelMaterial = new THREE.MeshBasicMaterial({
        map: labelTexture,
        transparent: true,
        depthWrite: false
    });

    // FRONT LABEL
    const frontLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.74, 0.37),
        labelMaterial
    );

    frontLabel.position.set(0, 0.275, 0.241);
    sugar.add(frontLabel);

    // BACK LABEL
    const backLabel = frontLabel.clone();

    backLabel.position.z = -0.241;
    backLabel.rotation.y = Math.PI;

    sugar.add(backLabel);

    return sugar;
}

function createMilkMesh() {
    const milk = new THREE.Group();

    const whiteMaterial = new THREE.MeshStandardMaterial({
        color: 0xf5f5f5,
        roughness: 0.85
    });

    const blueMaterial = new THREE.MeshStandardMaterial({
        color: 0x398dcc,
        roughness: 0.85
    });

    // MAIN CARTON
    const carton = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.95, 0.65),
        whiteMaterial
    );

    milk.add(carton);

    // BLUE BOTTOM SECTION
    const bottom = new THREE.Mesh(
        new THREE.BoxGeometry(0.652, 0.25, 0.652),
        blueMaterial
    );

    bottom.position.y = -0.35;
    milk.add(bottom);

    // TRIANGULAR CARTON TOP
    const roofShape = new THREE.Shape();

    roofShape.moveTo(-0.325, 0);
    roofShape.lineTo(0.325, 0);
    roofShape.lineTo(0, 0.3);
    roofShape.closePath();

    const roofGeometry = new THREE.ExtrudeGeometry(
        roofShape,
        {
            depth: 0.65,
            bevelEnabled: false
        }
    );

    roofGeometry.translate(0, 0, -0.325);

    const roof = new THREE.Mesh(
        roofGeometry,
        whiteMaterial
    );

    roof.position.y = 0.475;
    milk.add(roof);

    // SEALED TOP RIDGE
    const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.12, 0.65),
        whiteMaterial
    );

    ridge.position.y = 0.81;
    milk.add(ridge);

    // MILK LABEL
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#246da8";
    ctx.font = "bold 120px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("MILK", 256, 128);

    const labelMaterial = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        depthWrite: false
    });

    // LABELS ON ALL FOUR SIDES
    for (let i = 0; i < 4; i++) {

        const angle = i * Math.PI / 2;

        const label = new THREE.Mesh(
            new THREE.PlaneGeometry(0.6, 0.3),
            labelMaterial
        );

        label.position.set(
            Math.sin(angle) * 0.326,
            0.12,
            Math.cos(angle) * 0.326
        );

        label.rotation.y = angle;

        milk.add(label);
    }

    return milk;
}

function createEggsMesh() {
    const eggs = new THREE.Group();

    const cardboardMaterial = new THREE.MeshStandardMaterial({
        color: 0xb6ad91,
        roughness: 1
    });

    const eggMaterial = new THREE.MeshStandardMaterial({
        color: 0xfff5df,
        roughness: 0.65
    });

    // CARTON BASE
    const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.18, 0.82),
        cardboardMaterial
    );

    base.position.y = -0.15;
    eggs.add(base);

    // SIX EGGS: TWO ROWS OF THREE
    for (let row = 0; row < 2; row++) {

        for (let col = 0; col < 3; col++) {

            const x = (col - 1) * 0.4;
            const z = (row - 0.5) * 0.4;

            // INDIVIDUAL EGG HOLDER
            const holder = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.19,
                    0.14,
                    0.16,
                    12
                ),
                cardboardMaterial
            );

            holder.position.set(x, -0.02, z);
            eggs.add(holder);

            // EGG
            const egg = new THREE.Mesh(
                new THREE.SphereGeometry(0.18, 16, 12),
                eggMaterial
            );

            egg.scale.set(0.88, 1.35, 0.88);

            egg.position.set(x, 0.22, z);

            eggs.add(egg);
        }
    }

    // OPEN CARTON LID
    const lidPivot = new THREE.Group();

    lidPivot.position.set(0, -0.06, -0.41);

    const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.12, 0.82),
        cardboardMaterial
    );

    lid.position.z = -0.41;

    lidPivot.add(lid);

    lidPivot.rotation.x = Math.PI / 3;

    eggs.add(lidPivot);

    return eggs;
}

function createButterMesh() {
    const butter = new THREE.Group();

    const butterMaterial = new THREE.MeshStandardMaterial({
        color: 0xffdf78,
        roughness: 0.65
    });

    const stick = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.38, 0.42),
        butterMaterial
    );

    butter.add(stick);

    return butter;
}

function createIcingMesh() {
    const icing = new THREE.Group();

    const bagMaterial = new THREE.MeshStandardMaterial({
        color: 0xfff5e8,
        roughness: 0.8
    });

    const metalMaterial = new THREE.MeshStandardMaterial({
        color: 0xbfc5cc,
        metalness: 0.65,
        roughness: 0.3
    });

    // MAIN PIPING BAG
    const bag = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.34,
            0.075,
            0.85,
            24
        ),
        bagMaterial
    );

    bag.position.y = 0.05;
    icing.add(bag);

    // ROUNDED UPPER SECTION
    const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 24, 16),
        bagMaterial
    );

    shoulder.scale.y = 0.55;
    shoulder.position.y = 0.475;

    icing.add(shoulder);

    // TWISTED NECK
    const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.085,
            0.12,
            0.15,
            12
        ),
        bagMaterial
    );

    neck.position.y = 0.67;
    icing.add(neck);

    // FOLDED BAG END
    const foldedEnd = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.16, 0.09),
        bagMaterial
    );

    foldedEnd.position.y = 0.8;
    foldedEnd.rotation.z = 0.2;

    icing.add(foldedEnd);

    // METAL PIPING NOZZLE
    const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.085,
            0.035,
            0.22,
            16
        ),
        metalMaterial
    );

    nozzle.position.y = -0.485;
    icing.add(nozzle);

    // CENTER AND TILT THE PIPING BAG
    const model = new THREE.Group();

    icing.position.y = -0.15;
    icing.rotation.z = -Math.PI / 6;

    model.add(icing);

    return model;
}

function createStrawberriesMesh() {
    const strawberries = new THREE.Group();

    const berryMaterial = new THREE.MeshStandardMaterial({
        color: 0xe52b38,
        roughness: 0.65
    });

    const seedMaterial = new THREE.MeshStandardMaterial({
        color: 0xffdc85,
        roughness: 0.8
    });

    const leafMaterial = new THREE.MeshStandardMaterial({
        color: 0x398c32,
        roughness: 0.85
    });

    const stemMaterial = new THREE.MeshStandardMaterial({
        color: 0x32752b,
        roughness: 0.9
    });

    // STRAWBERRY BODY GEOMETRY
    const berryGeometry = new THREE.SphereGeometry(
        0.3, 24, 20
    );

    const positions = berryGeometry.attributes.position;

    // TAPER THE LOWER HALF
    for (let i = 0; i < positions.count; i++) {

        const y = positions.getY(i);

        const taper = 0.75 + (y / 0.3) * 0.25;

        positions.setX(i, positions.getX(i) * taper);
        positions.setZ(i, positions.getZ(i) * taper);
        positions.setY(i, y * 1.35);
    }

    positions.needsUpdate = true;
    berryGeometry.computeVertexNormals();

    const seedGeometry = new THREE.SphereGeometry(
        0.022, 8, 6
    );

    const leafGeometry = new THREE.SphereGeometry(
        0.12, 12, 8
    );

    function createBerry() {
        const berry = new THREE.Group();

        const body = new THREE.Mesh(
            berryGeometry,
            berryMaterial
        );

        berry.add(body);

        // STRAWBERRY SEEDS
        for (let row = 0; row < 5; row++) {

            const theta = 0.55 + row * 0.48;

            const y = Math.cos(theta) * 0.3;

            const taper = 0.75 + (y / 0.3) * 0.25;

            const radius =
                Math.sin(theta) * 0.3 * taper;

            const seedCount = row === 4 ? 6 : 9;

            for (let i = 0; i < seedCount; i++) {

                const angle =
                    i * Math.PI * 2 / seedCount +
                    row * 0.3;

                const seed = new THREE.Mesh(
                    seedGeometry,
                    seedMaterial
                );

                seed.scale.set(0.65, 1.15, 0.65);

                seed.position.set(
                    Math.cos(angle) * (radius + 0.006),
                    y * 1.35,
                    Math.sin(angle) * (radius + 0.006)
                );

                berry.add(seed);
            }
        }

        // GREEN LEAVES
        for (let i = 0; i < 5; i++) {

            const angle = i * Math.PI * 2 / 5;

            const leaf = new THREE.Mesh(
                leafGeometry,
                leafMaterial
            );

            leaf.scale.set(0.55, 0.15, 1.5);

            leaf.position.set(
                Math.sin(angle) * 0.095,
                0.35,
                Math.cos(angle) * 0.095
            );

            leaf.rotation.y = angle;

            berry.add(leaf);
        }

        return berry;
    }

    // THREE STRAWBERRIES
    const berryPositions = [
        [-0.32, -0.08, 0.12],
        [0.32, -0.08, 0.12],
        [0, 0.02, -0.3]
    ];

    const stemJunction = new THREE.Vector3(
        0, 0.68, -0.05
    );

    for (const position of berryPositions) {

        const berry = createBerry();

        berry.position.set(...position);

        strawberries.add(berry);

        // CONNECT EACH BERRY TO THE COMMON STEM
        const stemStart = berry.position.clone();

        stemStart.y += 0.37;

        const stemDirection = stemJunction.clone()
            .sub(stemStart);

        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.025,
                0.025,
                stemDirection.length(),
                8
            ),
            stemMaterial
        );

        stem.position.copy(stemStart)
            .add(stemJunction)
            .multiplyScalar(0.5);

        stem.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            stemDirection.normalize()
        );

        strawberries.add(stem);
    }

    // COMMON UPPER STEM
    const upperStem = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.025, 0.035, 0.2, 8
        ),
        stemMaterial
    );

    upperStem.position.copy(stemJunction);
    upperStem.position.y += 0.1;
    upperStem.rotation.z = -0.2;

    strawberries.add(upperStem);

    return strawberries;
}

function createCreamCheeseMesh() {
    const creamCheese = new THREE.Group();

    const foilMaterial = new THREE.MeshStandardMaterial({
        color: 0xd5dbe0,
        metalness: 0.45,
        roughness: 0.4
    });

    const foldedFoilMaterial =
        new THREE.MeshStandardMaterial({
            color: 0xb9c1c9,
            metalness: 0.4,
            roughness: 0.45
        });

    // MAIN FOIL-WRAPPED BLOCK
    const block = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.42, 0.65),
        foilMaterial
    );

    creamCheese.add(block);

    // FOLDED FOIL ENDS
    for (const side of [-1, 1]) {

        const endFold = new THREE.Mesh(
            new THREE.BoxGeometry(
                0.045, 0.38, 0.59
            ),
            foldedFoilMaterial
        );

        endFold.position.x = side * 0.575;

        creamCheese.add(endFold);
    }

    // FOIL SEAM UNDERNEATH
    const seam = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.025, 0.09),
        foldedFoilMaterial
    );

    seam.position.y = -0.215;

    creamCheese.add(seam);

    // CREAM CHEESE LABEL
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#254d82";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 82px Arial";

    ctx.fillText("CREAM", 256, 82);
    ctx.fillText("CHEESE", 256, 174);

    const labelMaterial = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        depthWrite: false
    });

    // FRONT LABEL
    const frontLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.36),
        labelMaterial
    );

    frontLabel.position.z = 0.326;

    creamCheese.add(frontLabel);

    // BACK LABEL
    const backLabel = frontLabel.clone();

    backLabel.position.z = -0.326;
    backLabel.rotation.y = Math.PI;

    creamCheese.add(backLabel);

    // TOP LABEL
    const topLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.48),
        labelMaterial
    );

    topLabel.rotation.x = -Math.PI / 2;
    topLabel.position.y = 0.211;

    creamCheese.add(topLabel);

    return creamCheese;
}

function createIngredient(type, x, z) {

    const root = new THREE.Group();

    let model;

    switch (type) {
        case "flour":
            model = createFlourMesh();
            break;
        case "sugar":
            model = createSugarMesh();
            break;
        case "milk":
            model = createMilkMesh();
            break;
        case "eggs":
            model = createEggsMesh();
            break;
        case "butter":
            model = createButterMesh();
            break;

        case "icing":
            model = createIcingMesh();
            break;
        case "strawberries":
            model = createStrawberriesMesh();
            break;
        case "creamCheese":
            model = createCreamCheeseMesh();
            break;

        default:
            console.warn("Unknown ingredient:", type);
            return;
    }

    const hoverHeight = 1.15;

    model.position.y = hoverHeight;

    root.add(model);

    // EXPANDING BLUE RING
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 0.92, 64),
        new THREE.MeshBasicMaterial({
            color: 0x80dfff,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );

    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;

    root.add(ring);

    root.position.set(x, 0, z);

    scene.add(root);

    ingredients.push({
    type: type,
    root: root,
    model: model,
    ring: ring,
    hoverHeight: hoverHeight,
    spawnPosition: root.position.clone(),
    collected: false
});
}

function updateIngredients(time) {

    for (const ingredient of ingredients) {

        if (ingredient.collected) continue;

        // SLOW ROTATION
        ingredient.model.rotation.y =
            time * (Math.PI * 2 / 12);

        // GENTLE BOBBING
        ingredient.model.position.y =
            ingredient.hoverHeight +
            Math.sin(time * Math.PI * 2 / 3.5) * 0.15;

        // EXPANDING RING
        const pulse = (time % 3) / 3;

        const ringScale = 0.65 + pulse * 1.65;

        ingredient.ring.scale.set(
            ringScale,
            ringScale,
            1
        );

        ingredient.ring.material.opacity =
            0.55 * (1 - pulse);
    }
}

// =========================
// INGREDIENT SPILL
// =========================

function dropAllIngredients() {

    if (collectedCount === 0) return;

    const droppedIngredients = ingredients.filter(
        ingredient => ingredient.collected
    );

    const droppedPositions = [];

    const impactPosition = bowl.position.clone();

    for (let i = 0; i < droppedIngredients.length; i++) {

        const ingredient = droppedIngredients[i];

        let validPosition = false;

        // FIND A SAFE DROP LOCATION

        for (let attempt = 0; attempt < 40; attempt++) {

            const angle =
                Math.random() * Math.PI * 2;

            const distance =
                THREE.MathUtils.randFloat(3, 8);

            const x =
                impactPosition.x +
                Math.cos(angle) * distance;

            const z =
                impactPosition.z +
                Math.sin(angle) * distance;

            // KEEP INGREDIENTS ON THE MAP

if (
    x < worldBounds.minX + 2 ||
    x > worldBounds.maxX - 2 ||
    z < worldBounds.minZ + 2 ||
    z > worldBounds.maxZ - 2
) continue;

            // AVOID OBSTACLES

            if (
                collidesWithBuilding(x, z, 1) ||
                collidesWithStopSign(x, z, 1) ||
                collidesWithVehicle(x, 0, z, 1)
            ) continue;

            // PREVENT INGREDIENT OVERLAP

            const overlaps = droppedPositions.some(
                position =>
                    Math.hypot(
                        x - position.x,
                        z - position.z
                    ) < 2
            ) || ingredients.some(
                other =>
                    !other.collected &&
                    Math.hypot(
                        x - other.root.position.x,
                        z - other.root.position.z
                    ) < 2
            );

            if (overlaps) continue;

            ingredient.root.position.set(x, 0, z);

            validPosition = true;
            break;
        }

        // FALL BACK TO ORIGINAL SPAWN

        if (!validPosition) {

            ingredient.root.position.copy(
                ingredient.spawnPosition
            );
        }

        droppedPositions.push(
            ingredient.root.position.clone()
        );

        ingredient.collected = false;
        ingredient.root.visible = true;
    }

    // EMPTY INVENTORY

    for (const type of Object.keys(collectedIngredients)) {

        collectedIngredients[type] = 0;
    }

    collectedCount = 0;
    lastIngredientCheckpoint = null;

    // EMPTY BATTER IMMEDIATELY

    batterFill = 0;
    batter.visible = false;

    // RESET HUD

    updateIngredientHUD();

    console.log(
        `VEHICULAR BATTERSLAUGHTER: ` +
        `${droppedIngredients.length} ingredients lost!`
    );
}

function checkIngredientCollection() {

    if (!gameStarted || gameOver || bowlStunned) {
        return;
    }

    for (const ingredient of ingredients) {

        if (ingredient.collected) continue;

        const distance = Math.hypot(
            bowl.position.x - ingredient.root.position.x,
            bowl.position.z - ingredient.root.position.z
        );

        const heightDifference = Math.abs(
            bowl.position.y - ingredient.root.position.y
        );

        if (
            distance <= ingredientPickupRadius &&
            heightDifference <= 1.5
        ) {

            // PREVENT EXCESS COLLECTION
            if (
                collectedIngredients[ingredient.type] >=
                ingredientRequirements[ingredient.type]
            ) {
                continue;
            }

            // MARK INGREDIENT AS COLLECTED
            ingredient.collected = true;

            // HIDE MODEL AND BLUE RING
            ingredient.root.visible = false;

            // UPDATE INVENTORY
            collectedIngredients[ingredient.type]++;

            collectedCount++;

// RECORD LAST INGREDIENT CHECKPOINT

lastIngredientCheckpoint = {
    x: ingredient.root.position.x,
    z: ingredient.root.position.z
};

updateIngredientHUD();

            // TEMPORARY DEBUG OUTPUT
            console.log(
                `Collected ${ingredient.type}: ` +
                `${collectedIngredients[ingredient.type]}/` +
                `${ingredientRequirements[ingredient.type]}`
            );

            console.log(
                `TOTAL INGREDIENTS: ` +
                `${collectedCount}/${totalIngredients}`
            );
        }
    }
}

// =========================
// PERMANENT INGREDIENT SPAWNS
// =========================

// RESIDENTIAL DISTRICT

createIngredient("flour", 7, -18);
createIngredient("sugar", -49, 30);
createIngredient("milk", 91, -42);
createIngredient("eggs", -77, -30);
createIngredient("butter", 35, 42);

// COMMERCIAL DISTRICT

// Bakery
createIngredient("flour", -17.5, -121.5);

// Grocery store
createIngredient("sugar", -69, -121.5);

// Eastern dead-end alley
createIngredient("eggs", 66, -138);

// Central through alley
createIngredient("icing", 0, -137);

// Produce market
createIngredient("strawberries", 17.5, -121.5);

// DOWNTOWN DISTRICT

// Western through alley
createIngredient("milk", -66, -181);

// Dash Tower entrance
createIngredient("butter", -18, -167.5);

// Behind Metro Plaza
createIngredient("icing", 18, -194.5);

// East Offices entrance
createIngredient("creamCheese", 69, -167.5);

// VALIDATE INGREDIENT SPAWN LOCATIONS

for (const ingredient of ingredients) {

    const { x, z } = ingredient.root.position;

    if (
        collidesWithBuilding(x, z, 1) ||
        collidesWithStopSign(x, z, 1)
    ) {

        console.warn(
            "OBSTRUCTED INGREDIENT SPAWN:",
            ingredient.type,
            x,
            z
        );
    }
}

console.log(
    "Total ingredients spawned:",
    ingredients.length
);

// =========================
// BURNT ENERGY PICKUPS
// =========================

const energyPickups = [];

const energyRespawnTime = 60;
const energyPickupRadius = 1.35;

// LIGHTNING BOLT OUTLINE

const boltPoints = [
    [0.10, 0.85],
    [-0.45, -0.05],
    [-0.05, -0.05],
    [-0.20, -0.85],
    [0.50, 0.25],
    [0.08, 0.25],
    [0.30, 0.85]
];

const energyCoreMaterial =
    new THREE.MeshStandardMaterial({
        color: 0x55ff77,
        emissive: 0x00ff44,
        emissiveIntensity: 2,
        roughness: 0.3
    });

const energyGlowMaterial =
    new THREE.MeshBasicMaterial({
        color: 0x39ff70,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

// BUILD SHARED LIGHTNING GEOMETRY

function createBoltOutlineGeometry(radius) {

    const shape = new THREE.Shape();

    boltPoints.forEach(([x, y], index) => {

        if (index === 0) {
            shape.moveTo(x, y);
        } else {
            shape.lineTo(x, y);
        }
    });

    shape.closePath();

    return boltPoints.map(([x, y], index) => {

        const next =
            boltPoints[(index + 1) % boltPoints.length];

        const start =
            new THREE.Vector3(x, y, 0);

        const end =
            new THREE.Vector3(next[0], next[1], 0);

        const direction =
            end.clone().sub(start);

        return {
            geometry: new THREE.CylinderGeometry(
                radius,
                radius,
                direction.length(),
                8
            ),

            position: start.clone()
                .add(end)
                .multiplyScalar(0.5),

            rotation: new THREE.Quaternion()
                .setFromUnitVectors(
                    new THREE.Vector3(0, 1, 0),
                    direction.normalize()
                )
        };
    });
}

const energyCoreGeometry =
    createBoltOutlineGeometry(0.035);

const energyGlowGeometry =
    createBoltOutlineGeometry(0.095);

function createEnergyBolt() {

    const bolt = new THREE.Group();

    for (const [segments, material] of [
        [energyCoreGeometry, energyCoreMaterial],
        [energyGlowGeometry, energyGlowMaterial]
    ]) {

        for (const segment of segments) {

            const mesh = new THREE.Mesh(
                segment.geometry,
                material
            );

            mesh.position.copy(segment.position);
            mesh.quaternion.copy(segment.rotation);

            bolt.add(mesh);
        }
    }

    return bolt;
}

function createEnergyPickup(x, z) {

    const root = new THREE.Group();

    const bolt = createEnergyBolt();

    bolt.position.y = 1.25;

    root.add(bolt);

    // PULSING GREEN GROUND RING

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 0.94, 64),

        new THREE.MeshBasicMaterial({
            color: 0x39ff70,
            transparent: true,
            opacity: 0.65,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );

    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;

    root.add(ring);

    root.position.set(
        x,
        getGroundHeight(x, z),
        z
    );

    scene.add(root);

    energyPickups.push({
        root: root,
        bolt: bolt,
        ring: ring,
        collected: false,
        respawnTimer: 0
    });
}

function initializeEnergyPickups() {

    if (selectedDifficulty !== "burnt") return;

    if (energyPickups.length > 0) return;

    const spawnLocations = [

        // RESIDENTIAL DISTRICT

        [-35, 6],
        [49, -30],
        [-91, 60],
        [7, 60],

        // COMMERCIAL DISTRICT

        [-69, -152.5],
        [0, -129],
        [49.5, -139],
        [77, -121.5],

        // DOWNTOWN DISTRICT

        [-77, -194.5],
        [0, -181],
        [49.5, -180],
        [69, -194.5]
    ];

    for (const [x, z] of spawnLocations) {

        if (
            isOutsideWorld(x, z, 1) ||
            collidesWithBuilding(x, z, 1) ||
            collidesWithStopSign(x, z, 1)
        ) {

            console.warn(
                "OBSTRUCTED ENERGY SPAWN:",
                x, z
            );

            continue;
        }

        createEnergyPickup(x, z);
    }

    console.log(
        "Energy pickups spawned:",
        energyPickups.length
    );
}

function updateEnergyPickups(time, delta) {

    if (
        !gameStarted ||
        gameOver ||
        selectedDifficulty !== "burnt"
    ) {
        return;
    }

    for (const pickup of energyPickups) {

        // RESPAWN COUNTDOWN

        if (pickup.collected) {

            pickup.respawnTimer -= delta;

            if (pickup.respawnTimer <= 0) {

                pickup.collected = false;
                pickup.root.visible = true;

            } else {
                continue;
            }
        }

        // ROTATING LIGHTNING BOLT

        pickup.bolt.rotation.y =
            time * Math.PI * 2 / 6;

        // GENTLE FLOATING

        pickup.bolt.position.y =
            1.25 +
            Math.sin(time * Math.PI * 2 / 3.5)
                * 0.15;

        // PULSING GREEN RING

        const pulse = (time % 2) / 2;

        const ringScale =
            0.65 + pulse * 1.65;

        pickup.ring.scale.set(
            ringScale,
            ringScale,
            1
        );

        pickup.ring.material.opacity =
            0.65 * (1 - pulse);

        // COLLECTION REQUIREMENTS

        if (
            bowlStunned ||
            stamina >= maxStamina
        ) {
            continue;
        }

        const distance = Math.hypot(
            bowl.position.x -
                pickup.root.position.x,

            bowl.position.z -
                pickup.root.position.z
        );

        const heightDifference = Math.abs(
            bowl.position.y -
                pickup.root.position.y
        );

        if (
            distance <= energyPickupRadius &&
            heightDifference <= 1.5
        ) {

            // FULL ENERGY RESTORATION

            stamina = maxStamina;
            exhausted = false;

            // HIDE PICKUP AND START TIMER

            pickup.collected = true;
            pickup.root.visible = false;

            pickup.respawnTimer =
                energyRespawnTime;

            console.log(
                "ENERGY COLLECTED: STAMINA RESTORED!"
            );
        }
    }
}

// =========================
// CIRCULAR MINIMAP
// =========================

const minimapSize = 220;
const minimapRadius = 30;
const minimapScale =
    minimapSize / (minimapRadius * 2);

const minimap = document.createElement("canvas");

minimap.id = "minimap";
minimap.width = minimapSize * 2;
minimap.height = minimapSize * 2;

Object.assign(minimap.style, {
    position: "fixed",
    top: "20px",
    left: "20px",
    width: `${minimapSize}px`,
    height: `${minimapSize}px`,
    borderRadius: "50%",
    border: "3px solid #303438",
    boxShadow: "0 3px 12px #0008",
    pointerEvents: "none",
    zIndex: "10",
    display: "none"
});

document.body.appendChild(minimap);

const minimapContext =
    minimap.getContext("2d");

minimapContext.scale(2, 2);

let minimapWorld = null;
let lastMinimapUpdate = -Infinity;

function buildMinimapWorld() {

    const pixelsPerUnit = 4;

    minimapWorld =
        document.createElement("canvas");

    minimapWorld.width =
        worldWidth * pixelsPerUnit;

    minimapWorld.height =
        worldLength * pixelsPerUnit;

    const ctx =
        minimapWorld.getContext("2d");

    ctx.scale(pixelsPerUnit, pixelsPerUnit);

    ctx.translate(
        -worldBounds.minX,
        -worldBounds.minZ
    );

    // GRASS

    ctx.fillStyle = "#638c50";

    ctx.fillRect(
        worldBounds.minX,
        worldBounds.minZ,
        worldWidth,
        worldLength
    );

    // SIDEWALKS AND WALKABLE SURFACES

    ctx.fillStyle = "#c9c7bd";

    for (const surface of walkableSurfaces) {

        ctx.fillRect(
            surface.minX,
            surface.minZ,
            surface.maxX - surface.minX,
            surface.maxZ - surface.minZ
        );
    }

    // ROADS AND ALLEYS

    scene.updateMatrixWorld(true);

    scene.traverse(object => {

        if (!object.isMesh) return;

        const isRoad =
            object.material === roadMaterial;

        const isAlley =
            object.material === urbanAlleyMaterial;

        if (!isRoad && !isAlley) return;

        const bounds =
            new THREE.Box3().setFromObject(object);

        ctx.fillStyle = isRoad
            ? "#45494d"
            : "#777c80";

        ctx.fillRect(
            bounds.min.x,
            bounds.min.z,
            bounds.max.x - bounds.min.x,
            bounds.max.z - bounds.min.z
        );
    });

    // BUILDINGS AND SOLID OBSTACLES

    for (const bounds of buildingColliders) {

        const width =
            bounds.max.x - bounds.min.x;

        const length =
            bounds.max.z - bounds.min.z;

        ctx.fillStyle = "#969da0";

        ctx.fillRect(
            bounds.min.x,
            bounds.min.z,
            width,
            length
        );

        ctx.strokeStyle = "#60676a";
        ctx.lineWidth = 0.25;

        ctx.strokeRect(
            bounds.min.x,
            bounds.min.z,
            width,
            length
        );
    }

    console.log("Minimap world generated!");
}

function updateMinimap(time) {

    if (
        !gameStarted ||
        gameOver ||
        victoryReached ||
        selectedDifficulty === "burnt"
    ) {

        minimap.style.display = "none";
        return;
    }

    // LIMIT UPDATES TO 20 FPS

    if (time - lastMinimapUpdate < 0.05) {
        return;
    }

    lastMinimapUpdate = time;

    if (!minimapWorld) {
        buildMinimapWorld();
    }

    minimap.style.display = "block";

    const ctx = minimapContext;
    const center = minimapSize / 2;

    const playerX = bowl.position.x;
    const playerZ = bowl.position.z;

    ctx.clearRect(
        0, 0,
        minimapSize,
        minimapSize
    );

    ctx.save();

    // CIRCULAR CLIPPING

    ctx.beginPath();

    ctx.arc(
        center,
        center,
        center,
        0,
        Math.PI * 2
    );

    ctx.clip();

    // OUTSIDE WORLD COLOR

    ctx.fillStyle = "#25292c";

    ctx.fillRect(
        0, 0,
        minimapSize,
        minimapSize
    );

    // SCROLL WORLD AROUND PLAYER

    ctx.drawImage(
        minimapWorld,

        center -
            (playerX - worldBounds.minX)
            * minimapScale,

        center -
            (playerZ - worldBounds.minZ)
            * minimapScale,

        worldWidth * minimapScale,
        worldLength * minimapScale
    );

    // WORLD POSITION TO MINIMAP POSITION

    function mapPosition(position) {

        return {
            x: center +
                (position.x - playerX)
                * minimapScale,

            y: center +
                (position.z - playerZ)
                * minimapScale
        };
    }

    function drawMarker(position, color, radius) {

        const point = mapPosition(position);

        if (
            Math.hypot(
                point.x - center,
                point.y - center
            ) > center
        ) {
            return;
        }

        ctx.beginPath();

        ctx.arc(
            point.x,
            point.y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = color;
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // UNCOLLECTED INGREDIENTS

    for (const ingredient of ingredients) {

        if (ingredient.collected) continue;

        drawMarker(
            ingredient.root.position,
            "#ffdb62",
            4
        );
    }

    // CHEF LOCATIONS

    for (const chef of chefs) {

        drawMarker(
            chef.npc.position,
            "#ef4444",
            5
        );
    }

    // PLAYER DIRECTION ARROW

    ctx.save();

    ctx.translate(center, center);

    ctx.rotate(
        Math.PI - bowl.rotation.y
    );

    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();

    ctx.fillStyle = "#61baff";
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // NORTH INDICATOR

    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";

    ctx.strokeStyle = "#25292c";
    ctx.lineWidth = 3;

    ctx.strokeText("N", center, 15);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("N", center, 15);

    ctx.restore();
}

// INGREDIENT HUD ICON GENERATION

function generateIngredientIcons() {

    const icons = {};

    const iconRenderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true
    });

    iconRenderer.setSize(128, 128);
    iconRenderer.setPixelRatio(1);
    iconRenderer.setClearColor(0x000000, 0);
    iconRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const iconScene = new THREE.Scene();

    const iconCamera = new THREE.OrthographicCamera(
        -1, 1, 1, -1, 0.1, 100
    );

    // MATCH THE GAME'S LIGHTING

    iconScene.add(
        new THREE.HemisphereLight(
            0xffffff,
            0x776655,
            2
        )
    );

    const iconLight = new THREE.DirectionalLight(
        0xffffff,
        3
    );

    iconLight.position.set(-5, 10, 7);
    iconScene.add(iconLight);

    for (const type of Object.keys(ingredientRequirements)) {

        const ingredient = ingredients.find(
            item => item.type === type
        );

        if (!ingredient) continue;

        // COPY THE MODEL WITHOUT ITS BLUE RING

        const model = ingredient.model.clone(true);

        model.position.set(0, 0, 0);
        model.rotation.set(0, 0, 0);

        iconScene.add(model);

        // CENTER THE MODEL

        const bounds = new THREE.Box3().setFromObject(model);

        const center = bounds.getCenter(
            new THREE.Vector3()
        );

        const size = bounds.getSize(
            new THREE.Vector3()
        );

        model.position.sub(center);

        // AUTOMATICALLY FIT THE MODEL INSIDE THE ICON

        const extent = size.length() * 0.58;

        iconCamera.left = -extent;
        iconCamera.right = extent;
        iconCamera.top = extent;
        iconCamera.bottom = -extent;

        iconCamera.position.set(3, 2, 5);
        iconCamera.lookAt(0, 0, 0);
        iconCamera.updateProjectionMatrix();

        // CAPTURE THE TRANSPARENT IMAGE

        iconRenderer.render(iconScene, iconCamera);

        icons[type] = iconRenderer.domElement.toDataURL(
            "image/png"
        );

        iconScene.remove(model);
    }

    // RELEASE THE TEMPORARY RENDERER

    iconRenderer.dispose();
    iconRenderer.forceContextLoss();

    return icons;
}

// INGREDIENT HUD

const ingredientIcons = generateIngredientIcons();

const ingredientHUD = document.createElement("div");

ingredientHUD.id = "ingredientHUD";
ingredientHUD.hidden = true;

ingredientHUD.innerHTML = `
    <div id="ingredientHeader">
        <span id="ingredientTitle">INGREDIENTS</span>
        <span id="ingredientTotal">0 / 14</span>
    </div>

    <div id="ingredientProgressTrack">
        <div id="ingredientProgressFill"></div>
    </div>

    <div id="ingredientGrid"></div>
`;

document.body.appendChild(ingredientHUD);

const ingredientGrid = document.getElementById(
    "ingredientGrid"
);

const ingredientTotal = document.getElementById(
    "ingredientTotal"
);

const ingredientProgressFill = document.getElementById(
    "ingredientProgressFill"
);

const ingredientSlots = {};

const ingredientDisplayNames = {
    flour: "Flour",
    sugar: "Sugar",
    milk: "Milk",
    eggs: "Eggs",
    butter: "Butter",
    icing: "Icing",
    strawberries: "Strawberries",
    creamCheese: "Cream Cheese"
};

for (const type of Object.keys(ingredientDisplayNames)) {

    const slot = document.createElement("div");

    slot.className = "ingredientSlot empty";

    slot.title = ingredientDisplayNames[type];

    slot.innerHTML = `
        <img
            class="ingredientIcon"
            src="${ingredientIcons[type]}"
            alt="${ingredientDisplayNames[type]}"
        >

        <span class="ingredientQuantity">
            0/${ingredientRequirements[type]}
        </span>

        <span class="ingredientCheck">&#10003;</span>
    `;

    ingredientGrid.appendChild(slot);

    ingredientSlots[type] = {
        element: slot,
        quantity: slot.querySelector(
            ".ingredientQuantity"
        )
    };
}

function updateIngredientHUD() {

    ingredientTotal.textContent =
        `${collectedCount} / ${totalIngredients}`;

    const progress =
        (collectedCount / totalIngredients) * 100;

    ingredientProgressFill.style.width =
        `${progress}%`;

    for (const type of Object.keys(ingredientSlots)) {

        const slot = ingredientSlots[type];

        const collected = collectedIngredients[type];

        const required = ingredientRequirements[type];

        slot.quantity.textContent =
            `${collected}/${required}`;

        slot.element.classList.toggle(
            "empty",
            collected === 0
        );

        slot.element.classList.toggle(
            "complete",
            collected >= required
        );
    }
}

updateIngredientHUD();

// =========================
// BOWL BATTER
// =========================

const batterMaterial = new THREE.MeshStandardMaterial({
    color: 0xefcf91,
    roughness: 0.65,
    metalness: 0
});

const batter = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    batterMaterial
);

batter.visible = false;
batter.receiveShadow = true;

bowl.add(batter);

let batterFill = 0;

function updateBatter(delta) {

    const targetFill =
        collectedCount / totalIngredients;

    batterFill = THREE.MathUtils.damp(
        batterFill,
        targetFill,
        8,
        delta
    );

    if (batterFill <= 0.001) {

        batter.visible = false;
        return;
    }

    batter.visible = true;

    const fillHeight = THREE.MathUtils.lerp(
        0.18,
        0.76,
        batterFill
    );

    const radius =
        getBowlRadius(fillHeight) - 0.025;

    batter.position.set(
        0,
        body.position.y +
        fillHeight * body.scale.y,
        0
    );

    batter.scale.set(
        radius * body.scale.x,
        0.045,
        radius * body.scale.z
    );
}

// =========================
// RETURN HOME OBJECTIVE
// =========================

const homePosition = new THREE.Vector3(
    7, 0.14, 6
);

const homeMarker = new THREE.Group();

const homeMarkerRadius = 1.25;

const homeMarkerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(
        homeMarkerRadius, 64
    ),
    new THREE.MeshBasicMaterial({
        color: 0x33ff66,
        transparent: true,
        opacity: 0.30,
        side: THREE.DoubleSide,
        depthWrite: false
    })
);

homeMarkerDisc.rotation.x = -Math.PI / 2;

homeMarker.add(homeMarkerDisc);

const homeMarkerRing = new THREE.Mesh(
    new THREE.RingGeometry(
        1.12, 1.25, 64
    ),
    new THREE.MeshBasicMaterial({
        color: 0x33ff66,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false
    })
);

homeMarkerRing.rotation.x = -Math.PI / 2;
homeMarkerRing.position.y = 0.005;

homeMarker.add(homeMarkerRing);

homeMarker.position.copy(homePosition);

homeMarker.visible = false;

scene.add(homeMarker);

let returnHomeActive = false;
let victoryReached = false;

const returnHomeMessage =
    document.createElement("div");

returnHomeMessage.textContent =
    "NOW RETURN HOME";

Object.assign(returnHomeMessage.style, {
    position: "fixed",
    top: "25px",
    left: "50%",
    transform: "translateX(-50%)",
    fontFamily: '"GubyBamBam", Impact, sans-serif',
    fontSize: "36px",
    color: "#ffcf61",
    textShadow: "3px 3px 0 #49352a",
    textAlign: "center",
    pointerEvents: "none",
    zIndex: "1000",
    display: "none"
});

document.body.appendChild(returnHomeMessage);

function updateHomeObjective(time) {

    if (!gameStarted || gameOver || victoryReached) {
        homeMarker.visible = false;
        returnHomeMessage.style.display = "none";
        return;
    }

    const inventoryComplete =
        collectedCount === totalIngredients;

    // ACTIVATE RETURN HOME OBJECTIVE

    if (inventoryComplete && !returnHomeActive) {

        returnHomeActive = true;

        homeMarker.visible = true;

        returnHomeMessage.style.display = "block";

        console.log("OBJECTIVE: NOW RETURN HOME");
    }

    // CANCEL OBJECTIVE IF INGREDIENTS ARE LOST

    if (!inventoryComplete && returnHomeActive) {

        returnHomeActive = false;

        homeMarker.visible = false;

        returnHomeMessage.style.display = "none";

        console.log("OBJECTIVE: RECOVER INGREDIENTS");
    }

    if (!returnHomeActive) return;

    // GENTLE MARKER PULSE

const markerPulse =
    (Math.sin(time * 3) + 1) / 2;

homeMarkerDisc.material.opacity =
    0.20 + markerPulse * 0.35;

homeMarkerRing.material.opacity =
    0.45 + markerPulse * 0.55;

    // CHECK WHETHER PLAYER HAS RETURNED HOME

    const distanceToHome = Math.hypot(
        bowl.position.x - homePosition.x,
        bowl.position.z - homePosition.z
    );

    if (
        distanceToHome <= homeMarkerRadius &&
        bowl.position.y <= 0.5 &&
        !bowlStunned
    ) {

        triggerVictory();
    }
}

function triggerVictory() {

    if (
        victoryReached ||
        gameOver ||
        collectedCount !== totalIngredients
    ) return;

    victoryReached = true;
minimap.style.display = "none";
    gameStarted = false;

    returnHomeActive = false;

    homeMarker.visible = false;

    document.exitPointerLock();

    gameAnnouncement.hidden = true;

    // STOP GAMEPLAY AUDIO

stopGameplayAudio();

// HIDE GAMEPLAY HUD

staminaHUD.style.display = 'none';

ingredientHUD.hidden = true;

returnHomeMessage.style.display = 'none';

// SAVE COMPLETED DIFFICULTY

completedDifficulties.add(selectedDifficulty);

try {

    localStorage.setItem(
        'dddCompletedDifficulties',
        JSON.stringify([...completedDifficulties])
    );

} catch (error) {

    console.warn(
        'Could not save completion star',
        error
    );

}

// CREATE VICTORY SCREEN

const screen = document.createElement('div');

screen.id = 'victory-screen';

Object.assign(screen.style, {

    position: 'fixed',
    inset: '0',
    zIndex: '99999',
    background: '#000000',
    color: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '32px',
    fontFamily: 'GubyBamBam, Impact, sans-serif'

});

// VICTORY HEADING

const heading = document.createElement('h1');

heading.textContent = 'YOU WIN!';

Object.assign(heading.style, {

    fontSize: 'clamp(64px, 12vw, 160px)',
    margin: '0'

});

// MAIN MENU BUTTON

const button = document.createElement('button');

button.textContent = 'MAIN MENU';

Object.assign(button.style, {

    font: 'inherit',
    fontSize: '32px',
    padding: '16px 32px',
    cursor: 'pointer'

});

button.addEventListener('click', () => {

    sessionStorage.removeItem(
        'retryDifficulty'
    );

    sessionStorage.removeItem(
        retrySnapshotKey
    );

    sessionStorage.setItem(
        'returnToMenu',
        'true'
    );

    window.location.reload();

});

screen.append(heading, button);

document.body.appendChild(screen);

    console.log(
        "VICTORY:",
        selectedDifficulty
    );
}

function animate() {
    requestAnimationFrame(animate);
    if (gameOver || victoryReached) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    // RESPAWN CAPTURE IMMUNITY

if (gameStarted && captureImmunity > 0) {

    captureImmunity = Math.max(
        0,
        captureImmunity - delta
    );

}
    if (gameStarted) {
    updateIngredients(time);
}

// NPC MOVEMENT
if (gameStarted) {
    for (const civilian of civilians) {

        const npc = civilian.npc;
       const nearbyCharacters = [

    { object: bowl, radius: 0.75 },

    ...[...civilians, ...chefs]
        .filter(other =>
            other !== civilian &&
            other.state !== "stunned"
        )
        .map(other => ({
            object: other.npc,
            radius: 0.55
        }))
];
        // STUNNED CIVILIAN

if (civilian.state === "stunned") {

    civilian.stunTimer -= delta;

    if (npc.position.y > 0.12 ||
        civilian.impactVelocity.y > 0) {

        civilian.impactVelocity.y -= 18 * delta;

        moveWithCollision(
    npc,
    civilian.impactVelocity.x * delta,
    civilian.impactVelocity.z * delta,
    0.55
);

        npc.position.y +=
            civilian.impactVelocity.y * delta;

        npc.rotation.x +=
            civilian.impactSpin.x * delta;

        npc.rotation.y +=
            civilian.impactSpin.y * delta;

        npc.rotation.z +=
            civilian.impactSpin.z * delta;

        if (npc.position.y <= 0.12) {

            npc.position.y = 0.12;

            civilian.impactVelocity.set(0, 0, 0);
            civilian.impactSpin.set(0, 0, 0);

            npc.rotation.x = Math.PI / 2;
            npc.rotation.z = 0;
        }
    }

    if (civilian.stunTimer <= 0) {

        npc.rotation.x = 0;
        npc.rotation.z = 0;

        npc.position.y = 0.12;

        civilian.state = "recover";
        civilian.fearTimer = 0;

        civilian.currentWaypoint =
            findNearestWaypoint(npc.position);

        civilian.previousWaypoint = -1;
    }

    continue;
}
const distanceToBowl = Math.hypot(
    npc.position.x - bowl.position.x,
    npc.position.z - bowl.position.z
);

const canSeeBowl =
    distanceToBowl < civilian.detectionRadius &&
    hasLineOfSight(npc, bowl);

if (canSeeBowl) {

    civilian.state = "flee";
    civilian.fearTimer = civilian.fearDuration;

} else {

    civilian.fearTimer = Math.max(
        0,
        civilian.fearTimer - delta
    );
}

if (
    civilian.state === "flee" &&
    (
        distanceToBowl > civilian.safeDistance ||
        civilian.fearTimer <= 0
    )
) {
    civilian.state = "recover";

    civilian.currentWaypoint =
        findNearestWaypoint(npc.position);

    civilian.previousWaypoint = -1;
}
if (civilian.state === "flee") {

    const desiredDirection = new THREE.Vector3(
    npc.position.x - bowl.position.x,
    0,
    npc.position.z - bowl.position.z
).normalize();

const escapeDirection = findEscapeDirection(
    npc,
    desiredDirection
);

    moveWithCollision(
    npc,
    escapeDirection.x * civilian.runSpeed * delta,
    escapeDirection.z * civilian.runSpeed * delta,
    0.55,
    nearbyCharacters
);

    npc.rotation.y = Math.atan2(
        escapeDirection.x,
        escapeDirection.z
    );

    // Running animation
    const swing = Math.sin(time * 18) * 0.85;

    npc.userData.leftLeg.rotation.x = swing;
    npc.userData.rightLeg.rotation.x = -swing;

    npc.userData.leftArm.rotation.x = -swing * 0.8;
    npc.userData.rightArm.rotation.x = swing * 0.8;

    continue;
}
// WAIT FOR INTERSECTION TO CLEAR

const activeCrosswalk =
    getCivilianCrosswalk(civilian);

if (activeCrosswalk) {

    const junction =
        getCrosswalkJunction(activeCrosswalk);

    if (junction && junction.occupiedBy !== null) {

        // Stop walking animation

        npc.userData.leftLeg.rotation.x = 0;
        npc.userData.rightLeg.rotation.x = 0;

        npc.userData.leftArm.rotation.x = 0;
        npc.userData.rightArm.rotation.x = 0;

        continue;
    }
}
const previousPosition = npc.position.clone();
        const target =
            npcWaypoints[civilian.currentWaypoint].position;

        const direction = new THREE.Vector3()
            .subVectors(target, npc.position);
            direction.y = 0;

        const distance = direction.length();
        const step = civilian.walkSpeed * delta;

        if (distance > 0.001) {
            direction.normalize();

            const travel = Math.min(step, distance);
const steeredDirection =
    avoidNearbyCivilians(civilian, direction);

            moveWithCollision(
    npc,
    steeredDirection.x * travel,
    steeredDirection.z * travel,
    0.55,
    nearbyCharacters
);

            npc.rotation.y = Math.atan2(
    steeredDirection.x,
    steeredDirection.z
);
        }

if (
    Math.hypot(
        npc.position.x - target.x,
        npc.position.z - target.z
    ) < 0.001
) {
civilian.state = "wander";
            const neighbors =
                npcWaypoints[civilian.currentWaypoint].neighbors;

            const options = neighbors.filter(
                index => index !== civilian.previousWaypoint
            );

            const nextWaypoint = randomChoice(
                options.length > 0 ? options : neighbors
            );

            civilian.previousWaypoint =
                civilian.currentWaypoint;

            civilian.currentWaypoint = nextWaypoint;
        }

        // Walking animation
        const actuallyMoving =
    npc.position.distanceToSquared(
        previousPosition
    ) > 0.000001;

const swing = actuallyMoving
    ? Math.sin(
        time * 8 * (civilian.walkSpeed / 2)
      ) * 0.5
    : 0;

        npc.userData.leftLeg.rotation.x = swing;
        npc.userData.rightLeg.rotation.x = -swing;

        npc.userData.leftArm.rotation.x = -swing * 0.7;
        npc.userData.rightArm.rotation.x = swing * 0.7;
    }
}

// CHEF MOVEMENT

if (gameStarted) {

    for (const chef of chefs) {

        updateChef(chef, delta, time);
    }
}

// UPDATE NPC GROUND ELEVATION

if (gameStarted) {

    for (const character of [...civilians, ...chefs]) {

        if (character.state === "stunned") {
            continue;
        }

        const npc = character.npc;

        npc.position.y = getGroundHeight(
            npc.position.x,
            npc.position.z
        );
    }
}

// VEHICLE MOVEMENT

if (gameStarted) {

    for (const vehicle of vehicles) {
updateTrafficVehicle(vehicle, delta);
        
        // VEHICLE IMPACT DETECTION

if (
    vehicle.speed > 2 &&
    !bowlStunned &&
    bowlImpactImmunity <= 0 &&
    vehicleHitsNPC(vehicle, bowl)
) {
    hitBowl(vehicle);
}

resolveVehicleOverlap(vehicle, bowl, 0.75);

for (const civilian of [...civilians, ...chefs]) {

    if (
        vehicle.speed > 2 &&
        civilian.state !== "stunned" &&
        vehicleHitsNPC(vehicle, civilian.npc)
    ) {
        hitCivilian(civilian, vehicle);
    }

    resolveVehicleOverlap(
        vehicle,
        civilian.npc,
        0.55
    );
}
    }
}
if (gameStarted) {
    updateBowlImpact(delta);
}

const move = new THREE.Vector3();

if (!bowlStunned) {
    if (keys.KeyW || keys.ArrowUp) move.z -= 1;
    if (keys.KeyS || keys.ArrowDown) move.z += 1;
    if (keys.KeyA || keys.ArrowLeft) move.x -= 1;
    if (keys.KeyD || keys.ArrowRight) move.x += 1;
}

// ROTATE MOVEMENT RELATIVE TO CAMERA

move.applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    cameraYaw
);

const moving = move.lengthSq() > 0;
const stepStartX = bowl.position.x;
const stepStartZ = bowl.position.z;
if (moving) {
        move.normalize();
const wantsToSprint =
    keys["ShiftLeft"] || keys["ShiftRight"];

const isSprinting = wantsToSprint && (
    selectedDifficulty === "undercooked" ||
    (!exhausted && stamina > 0)
);

const currentSpeed = isSprinting
    ? bowlSprintSpeed
    : bowlWalkSpeed;

moveWithCollision(
    bowl,
    move.x * currentSpeed * delta,
    move.z * currentSpeed * delta,
    0.75,
    [...civilians, ...chefs].map(character => ({
        object: character.npc,
        radius: 0.55
    }))
);
        bowl.rotation.y = Math.atan2(move.x, move.z);
        walkTime += delta * (isSprinting ? 21.6 : 12);
    }
const isMoving = move.lengthSq() > 0;

if (gameStarted) {
    if (selectedDifficulty === "undercooked") {
        stamina = maxStamina;
        exhausted = false;
    } else {
        const sprintHeld =
            keys["ShiftLeft"] || keys["ShiftRight"];

        const canSprint =
            !exhausted && stamina > 0;

        if (isMoving && sprintHeld && canSprint) {
            stamina -=
    staminaDrainByDifficulty[selectedDifficulty] * delta;

            if (stamina <= 0) {
                stamina = 0;
                exhausted = true;
            }
        } else {
            const canRegenerate =
                selectedDifficulty === "baked" ||
                (selectedDifficulty === "burnt" && !isMoving);

            if (canRegenerate) {
                stamina += staminaRegen * delta;
            }
        }

        stamina = THREE.MathUtils.clamp(
            stamina, 0, maxStamina
        );

        if (stamina >= staminaRecoveryThreshold) {
            exhausted = false;
        }
    }
}

staminaHUD.style.display = gameStarted
    ? "block"
    : "none";
    updateEnergyPickups(time, delta);

const staminaPercent = (stamina / maxStamina) * 100;

staminaFill.style.width = `${staminaPercent}%`;

staminaLabel.textContent =
    selectedDifficulty === "undercooked"
        ? "STAMINA ∞"
        : `STAMINA ${Math.ceil(staminaPercent)}%`;

if (staminaPercent > 50) {
    staminaFill.style.backgroundColor = "#39d353";
} else if (staminaPercent > 20) {
    staminaFill.style.backgroundColor = "#ffbf00";
} else {
    staminaFill.style.backgroundColor = "#ff3333";
}

    // GRAVITY AND JUMPING
    if (!bowlStunned) {

    const groundHeight = getGroundHeight(
        bowl.position.x,
        bowl.position.z
    );

    if (isGrounded) {

        bowl.position.y = groundHeight;
        velocityY = 0;

    } else {

        velocityY -= 18 * delta;
        bowl.position.y += velocityY * delta;

        if (bowl.position.y <= groundHeight) {

            bowl.position.y = groundHeight;
            velocityY = 0;
            isGrounded = true;
        }
    }

    // WALKING ANIMATION
    const stride = moving && isGrounded
        ? Math.sin(walkTime) * 0.55
        : 0;

    leftLeg.rotation.x = stride;
    rightLeg.rotation.x = -stride;

    bowl.rotation.z =
        moving && isGrounded
            ? Math.sin(walkTime * 2) * 0.045
            : Math.sin(time * 2) * 0.012;

    bowl.position.y += moving && isGrounded
        ? Math.abs(Math.sin(walkTime)) * 0.035
        : 0;
    }
    // UPDATE PLAYER FOOTSTEPS

updatePlayerFootsteps(

    gameStarted &&
    moving &&
    isGrounded &&
    !bowlStunned &&

    Math.hypot(
        bowl.position.x - stepStartX,
        bowl.position.z - stepStartZ
    ) > 0.0001

);
// UPDATE ENVIRONMENTAL AUDIO

if (gameStarted) {

    const residential = THREE.MathUtils.clamp(
        (bowl.position.z + 150) / 70,
        0,
        1
    );

    neighborhoodAudio.volume =
        0.18 * residential;

    birdsAudio.volume =
        0.12 * Math.max(
            0.15,
            residential
        );

}

// THIRD-PERSON ORBIT CAMERA

const cameraTarget = bowl.position.clone();

cameraTarget.y += 0.8;

const orbitOffset = new THREE.Vector3(

    Math.sin(cameraYaw) *
    Math.cos(cameraPitch) *
    cameraDistance,

    Math.sin(cameraPitch) *
    cameraDistance,

    Math.cos(cameraYaw) *
    Math.cos(cameraPitch) *
    cameraDistance
);

// CAMERA COLLISION

const rayDirection = orbitOffset.clone().normalize();

cameraRay.set(cameraTarget, rayDirection);

let allowedDistance = cameraDistance;

for (const box of buildingColliders) {

    const intersection = cameraRay.intersectBox(
        box,
        cameraHitPoint
    );

    if (intersection) {

        const distance =
            cameraTarget.distanceTo(intersection);

        allowedDistance = Math.min(
            allowedDistance,
            Math.max(0.1, distance - 0.4)
        );
    }
}

const desiredCameraPosition = cameraTarget.clone()
    .addScaledVector(rayDirection, allowedDistance);

// Immediately move closer when obstructed.
// Smoothly move outward when space becomes available.

const currentDistance =
    camera.position.distanceTo(cameraTarget);

const smoothedDistance =
    allowedDistance < currentDistance
        ? allowedDistance
        : THREE.MathUtils.lerp(
            currentDistance,
            allowedDistance,
            1 - Math.exp(-8 * delta)
        );

camera.position.copy(cameraTarget)
    .addScaledVector(rayDirection, smoothedDistance);

camera.lookAt(cameraTarget);

    statusText.textContent = moving
        ? 'THE BOWL IS ON THE MOVE!'
        : 'A bowl. A dream. Two Danishes.';

        // INGREDIENT COLLECTION

if (gameStarted) {
    checkIngredientCollection();
    updateBatter(delta);
    updateHomeObjective(time);
}
updateMinimap(time);
    renderer.render(scene, camera);
    // CHEF CAPTURE DETECTION

if (gameStarted && !gameOver) {

    for (const chef of chefs) {

        if (chef.state !== "chase") continue;

        const distanceToBowl = Math.hypot(
            chef.npc.position.x - bowl.position.x,
            chef.npc.position.z - bowl.position.z
        );

        const heightDifference = Math.abs(
            chef.npc.position.y - bowl.position.y
        );

        if (
            distanceToBowl <= 1.5 &&
            heightDifference <= 1.2 &&
            hasLineOfSight(chef.npc, bowl)
        ) {

            triggerGameOver("chef");

            break;
        }
    }
}
}

// WINDOW RESIZING
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
});

// GAME START BUTTON
const playButton = document.getElementById('play-button');
const gameAnnouncement = document.getElementById('game-announcement');

let gameStarted = false;

function startGame(requestMouseLock = true) {
    if (gameStarted) return;

    gameStarted = true;
    syncGameAudio();
    initializeEnergyPickups();
    ingredientHUD.hidden = false;
    updateIngredientHUD();
    playButton.disabled = true;
    if (requestMouseLock) {
    renderer.domElement.requestPointerLock();
}
    console.log('Starting Double Danish Dash!');
    console.log('Selected difficulty:', selectedDifficulty);

    // Hide the main menu.
    mainMenu.hidden = true;

    // Display the announcement.
    gameAnnouncement.hidden = false;

    // Hide the announcement after three seconds.
    setTimeout(() => {
        gameAnnouncement.hidden = true;
    }, 3000);
}

playButton.addEventListener('click', () => {
    startGame();
});

// =========================
// RETRY PROGRESS SYSTEM
// =========================

function saveRetryProgress() {

    sessionStorage.removeItem(retrySnapshotKey);

    // BURNT REQUIRES A COMPLETE RESTART

    if (selectedDifficulty === "burnt") return;

    const snapshot = {

        difficulty: selectedDifficulty,

        checkpoint: lastIngredientCheckpoint,

        ingredients: ingredients.map(ingredient => ({

            type: ingredient.type,

            collected: ingredient.collected,

            x: ingredient.root.position.x,

            z: ingredient.root.position.z

        }))

    };

    sessionStorage.setItem(
        retrySnapshotKey,
        JSON.stringify(snapshot)
    );

    console.log(
        "Retry progress saved:",
        collectedCount + "/" + totalIngredients
    );
}


function restoreRetryProgress() {

    const savedProgress =
        sessionStorage.getItem(retrySnapshotKey);

    // SNAPSHOT CAN ONLY BE USED ONCE

    sessionStorage.removeItem(retrySnapshotKey);

    if (
        !savedProgress ||
        selectedDifficulty === "burnt"
    ) return;

    let snapshot;

    try {

        snapshot = JSON.parse(savedProgress);

    } catch {

        console.warn("Invalid retry snapshot.");
        return;

    }

    // VALIDATE SAVED PROGRESS

    if (
        !snapshot ||
        snapshot.difficulty !== selectedDifficulty ||
        !Array.isArray(snapshot.ingredients) ||
        snapshot.ingredients.length !== ingredients.length
    ) return;

    const validSnapshot = snapshot.ingredients.every(
        (saved, index) =>
            saved &&
            saved.type === ingredients[index].type &&
            typeof saved.collected === "boolean" &&
            Number.isFinite(saved.x) &&
            Number.isFinite(saved.z)
    );

    if (!validSnapshot) return;

    // RESET INVENTORY COUNTERS

    collectedCount = 0;

    for (const type of Object.keys(collectedIngredients)) {

        collectedIngredients[type] = 0;

    }

    // RESTORE INDIVIDUAL INGREDIENTS

    ingredients.forEach((ingredient, index) => {

        const saved = snapshot.ingredients[index];

        ingredient.collected = saved.collected;

        ingredient.root.position.set(
            saved.x,
            0,
            saved.z
        );

        ingredient.root.visible = !saved.collected;

        if (saved.collected) {

            collectedIngredients[ingredient.type]++;
            collectedCount++;

        }

    });

    // RESTORE CHECKPOINT

    lastIngredientCheckpoint = null;

    if (
        collectedCount > 0 &&
        snapshot.checkpoint &&
        Number.isFinite(snapshot.checkpoint.x) &&
        Number.isFinite(snapshot.checkpoint.z)
    ) {

        lastIngredientCheckpoint = snapshot.checkpoint;

    }

    // RESTORE INVENTORY HUD AND BATTER

    updateIngredientHUD();

    batterFill = collectedCount / totalIngredients;

    updateBatter(0);

    console.log(
        "Retry progress restored:",
        collectedCount + "/" + totalIngredients
    );

}

// =========================
// CHECKPOINT RESPAWNING
// =========================

function respawnAtCheckpoint() {

    if (
        selectedDifficulty !== "undercooked" ||
        !lastIngredientCheckpoint
    ) return;

    const checkpoint = lastIngredientCheckpoint;

    function isSafeRespawn(x, z) {

        const radius = 0.75;

        return (

            !isOutsideWorld(x, z, radius) &&

            !collidesWithBuilding(x, z, radius) &&

            !collidesWithStopSign(x, z, radius) &&

            !collidesWithVehicle(x, 0, z, radius) &&

            ![...civilians, ...chefs].some(character =>

                collidesWithCharacter(
                    x,
                    z,
                    radius,
                    character.npc,
                    0.55
                )

            )

        );

    }

    // CHECK ORIGINAL CHECKPOINT FIRST,
    // THEN SEARCH THE SURROUNDING AREA

    for (const distance of [0, 1.5, 3, 4.5, 6]) {

        for (let i = 0; i < 16; i++) {

            const angle = i * Math.PI / 8;

            const x =
                checkpoint.x + Math.cos(angle) * distance;

            const z =
                checkpoint.z + Math.sin(angle) * distance;

            if (!isSafeRespawn(x, z)) continue;

            const previousPosition = bowl.position.clone();

            bowl.position.set(
                x,
                getGroundHeight(x, z),
                z
            );

            camera.position.add(
                bowl.position.clone().sub(previousPosition)
            );

            console.log(
                "Respawned at checkpoint:",
                x,
                z
            );

            return;

        }

    }

    // FALL BACK TO ORIGINAL START LOCATION

    console.warn(
        "Checkpoint obstructed. Using original spawn."
    );

}

// RESTORE GAME STATE AFTER RELOAD

const retryDifficulty =
    sessionStorage.getItem("retryDifficulty");

const returnToMenu =
    sessionStorage.getItem("returnToMenu") === "true";

sessionStorage.removeItem("retryDifficulty");
sessionStorage.removeItem("returnToMenu");

if (retryDifficulty || returnToMenu) {

    // SKIP THE INTRODUCTION SCREEN

    introStarted = true;
    introScreen.style.display = "none";

    // REVEAL THE MAIN MENU ELEMENTS

    titleWords.forEach((word) => {
        word.style.opacity = "1";
        word.style.transform = "none";
    });

    menuTagline.style.opacity = "1";
    menuOptions.style.opacity = "1";
    menuFooter.style.opacity = "1";

    if (retryDifficulty) {

        // RESTORE THE PREVIOUS DIFFICULTY

        selectedDifficulty = retryDifficulty;

        difficultyButtons.forEach((button) => {

            const isSelected =
                button.dataset.difficulty ===
                selectedDifficulty;

            button.classList.toggle(
                "selected",
                isSelected
            );

            button.setAttribute(
                "aria-pressed",
                String(isSelected)
            );
        });

        // RESTORE DIFFICULTY-SPECIFIC PROGRESS

if (selectedDifficulty !== "burnt") {

    restoreRetryProgress();

    if (selectedDifficulty === "undercooked") {

        respawnAtCheckpoint();

    }

    captureImmunity = 3;

}

// RESTORE STAMINA

stamina = maxStamina;
exhausted = false;

// IMMEDIATELY RESTART GAMEPLAY

startGame(false);

        } else {

        // RETURN TO DIFFICULTY SELECTION

mainMenu.hidden = false;
syncGameAudio();
    }
}

animate();

// REVEAL PAGE AFTER GAME INITIALIZATION

requestAnimationFrame(() => {

    document.documentElement.style.visibility = "";
    document.documentElement.style.background = "";

});