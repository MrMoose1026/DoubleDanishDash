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

// GROUND
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x73b85b })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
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
const connectorLength =
    streetSpacing * (streetCount - 1) + roadWidth + 24;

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

function createSidewalk(x, z, width, length) {
    const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.16, length),
        sidewalkMaterial
    );

    sidewalk.position.set(x, 0.04, z);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);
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

// SIDEWALKS ACROSS THE FAR ENDS OF THE CONNECTOR ROADS
for (const connectorZ of connectorPositions) {
    createSidewalk(
        0,
        connectorZ + Math.sign(connectorZ) * connectorSidewalkOffset,
        connectorLength,
        sidewalkWidth
    );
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

// SIDEWALKS ACROSS THE FAR ENDS OF THE CONNECTOR ROADS
for (const connectorZ of connectorPositions) {
    createSidewalk(
        0,
        connectorZ + Math.sign(connectorZ) * connectorSidewalkOffset,
        connectorLength,
        sidewalkWidth
    );
}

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
    door.position.set(0, 0.9, 2.31);
    house.add(door);

// Front windows
    for (const windowX of [-1.55, 1.55]) {
        const window = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, 1.05, 0.12),
            houseMaterials.window
        );
        window.position.set(windowX, 2, 2.31);
        house.add(window);

// Window trim above
        const trim = new THREE.Mesh(
            new THREE.BoxGeometry(1.2, 0.1, 0.16),
            houseMaterials.trim
        );
        trim.position.set(windowX, 2.58, 2.34);
        house.add(trim);
    }

    house.position.set(x, 0, z);
    house.rotation.y = rotation;
    scene.add(house);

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

// CAMERA FOLLOW
const cameraOffset = new THREE.Vector3(0, 4, 8);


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
});


// GAME LOOP
function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    const move = new THREE.Vector3();

    if (keys.KeyW || keys.ArrowUp) move.z -= 1;
    if (keys.KeyS || keys.ArrowDown) move.z += 1;
    if (keys.KeyA || keys.ArrowLeft) move.x -= 1;
    if (keys.KeyD || keys.ArrowRight) move.x += 1;

    const moving = move.lengthSq() > 0;

    if (moving) {
        move.normalize();

        bowl.position.x += move.x * 5 * delta;
        bowl.position.z += move.z * 5 * delta;

        bowl.rotation.y = Math.atan2(move.x, move.z);
        walkTime += delta * 12;
    }

    // GRAVITY AND JUMPING
    velocityY -= 18 * delta;
    bowl.position.y += velocityY * delta;

    if (bowl.position.y <= 0) {
        bowl.position.y = 0;
        velocityY = 0;
        isGrounded = true;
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

    // CAMERA TRACKING
    const desiredCameraPosition = bowl.position.clone().add(cameraOffset);

    camera.position.lerp(desiredCameraPosition, 1 - Math.exp(-4 * delta));

    camera.lookAt(
        bowl.position.x,
        bowl.position.y + 0.8,
        bowl.position.z
    );

    statusText.textContent = moving
        ? 'THE BOWL IS ON THE MOVE!'
        : 'A bowl. A dream. Two Danishes.';

    renderer.render(scene, camera);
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

playButton.addEventListener('click', () => {
    if (gameStarted) return;

    gameStarted = true;
    playButton.disabled = true;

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
});

animate();