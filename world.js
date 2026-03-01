import { NPC } from './entity.js';
import { Item } from './item.js';

export class World {
  constructor() {
    this.width = 80;
    this.height = 60;
    this.tiles = [];
    this.locations = [];
    this.npcs = [];
    this.items = [];
    this.containers = [];
    this.doors = [];
    this.interactiveObjects = [];
    this.currentZone = 'enchanted_beginnings';
    this.zones = new Map();
    this.zoneTransitions = [];
  }

  init() {
    this.initZone('enchanted_beginnings');
  }
  
  initZone(zoneName) {
    this.currentZone = zoneName;
    
    if (this.zones.has(zoneName)) {
      this.loadZone(zoneName);
    } else {
      if (zoneName === 'enchanted_beginnings') {
        this.generateEnchantedBeginnings();
      } else {
        this.generateProceduralCity(zoneName);
      }
      this.saveZone(zoneName);
    }
  }
  
  saveZone(zoneName) {
    this.zones.set(zoneName, {
      tiles: JSON.parse(JSON.stringify(this.tiles)),
      locations: [...this.locations],
      npcs: [...this.npcs],
      items: [...this.items],
      containers: [...this.containers],
      doors: [...this.doors],
      interactiveObjects: [...this.interactiveObjects],
      transitions: [...this.zoneTransitions]
    });
  }
  
  loadZone(zoneName) {
    const zone = this.zones.get(zoneName);
    this.tiles = JSON.parse(JSON.stringify(zone.tiles));
    this.locations = [...zone.locations];
    this.npcs = [...zone.npcs];
    this.items = [...zone.items];
    this.containers = [...zone.containers];
    this.doors = [...zone.doors];
    this.interactiveObjects = [...zone.interactiveObjects];
    this.zoneTransitions = [...zone.transitions];
  }
  
  generateEnchantedBeginnings() {
    this.generateTerrain();
    this.defineLocations();
    this.populateNPCs();
    this.populateItems();
    this.populateContainers();
    this.populateDoors();
    this.populateInteractiveObjects();
    this.addZoneTransitions();
  }
  
  generateProceduralCity(zoneName) {
    const seed = this.hashCode(zoneName);
    // Road-first generation
    this.generateRoadNetwork(seed);
    this.generateCityTerrain(seed);
    this.generateCityLocations(seed);
    this.generateCityNPCs(seed);
    this.generateCityItems(seed);
    this.generateCityContainers(seed);
    this.generateCityDoors(seed);
    this.generateCityObjects(seed);
    this.addZoneTransitions();
  }
  
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
  
  seededRandom(seed) {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  }
  
  generateRoadNetwork(seed) {
    // Initialize road map and intersections
    this.roadMap = Array(this.height).fill(null).map(() => Array(this.width).fill(false));
    this.intersections = [];
    
    let rng = seed;
    
    // Generate 2-4 main arterial roads (highways/boulevards)
    const numMainRoads = 2 + Math.floor(this.seededRandom(rng++) * 3);
    
    for (let i = 0; i < numMainRoads; i++) {
      const isVertical = this.seededRandom(rng++) > 0.5;
      
      if (isVertical) {
        // Vertical main road
        const x = Math.floor(this.seededRandom(rng++) * (this.width - 20)) + 10;
        const width = 1 + Math.floor(this.seededRandom(rng++) * 2); // 1-2 tiles wide
        
        for (let y = 0; y < this.height; y++) {
          for (let w = 0; w < width; w++) {
            if (x + w < this.width) {
              this.roadMap[y][x + w] = 'main';
            }
          }
        }
      } else {
        // Horizontal main road
        const y = Math.floor(this.seededRandom(rng++) * (this.height - 20)) + 10;
        const width = 1 + Math.floor(this.seededRandom(rng++) * 2);
        
        for (let x = 0; x < this.width; x++) {
          for (let w = 0; w < width; w++) {
            if (y + w < this.height) {
              this.roadMap[y + w][x] = 'main';
            }
          }
        }
      }
    }
    
    // Generate secondary roads branching from main roads
    const numSecondaryRoads = 8 + Math.floor(this.seededRandom(rng++) * 12);
    
    for (let i = 0; i < numSecondaryRoads; i++) {
      // Find a point on a main road
      let startX, startY;
      let attempts = 0;
      
      do {
        startX = Math.floor(this.seededRandom(rng++) * this.width);
        startY = Math.floor(this.seededRandom(rng++) * this.height);
        attempts++;
      } while (attempts < 50 && this.roadMap[startY][startX] !== 'main');
      
      if (attempts >= 50) continue;
      
      // Branch perpendicular to main road
      const isVertical = this.seededRandom(rng++) > 0.5;
      const length = 10 + Math.floor(this.seededRandom(rng++) * 30);
      
      if (isVertical) {
        for (let y = startY; y < Math.min(this.height, startY + length); y++) {
          if (this.roadMap[y][startX] === false) {
            this.roadMap[y][startX] = 'secondary';
          }
        }
      } else {
        for (let x = startX; x < Math.min(this.width, startX + length); x++) {
          if (this.roadMap[startY][x] === false) {
            this.roadMap[startY][x] = 'secondary';
          }
        }
      }
    }
    
    // Generate connector roads (grid between secondary roads)
    const gridSpacing = 8 + Math.floor(this.seededRandom(rng++) * 7);
    
    for (let x = gridSpacing; x < this.width; x += gridSpacing) {
      for (let y = 0; y < this.height; y++) {
        if (this.roadMap[y][x] === false) {
          this.roadMap[y][x] = 'street';
        }
      }
    }
    
    for (let y = gridSpacing; y < this.height; y += gridSpacing) {
      for (let x = 0; x < this.width; x++) {
        if (this.roadMap[y][x] === false) {
          this.roadMap[y][x] = 'street';
        }
      }
    }
    
    // Mark intersections
    this.intersections = [];
    for (let y = 1; y < this.height - 1; y++) {
      for (let x = 1; x < this.width - 1; x++) {
        if (this.roadMap[y][x]) {
          const neighbors = [
            this.roadMap[y - 1][x],
            this.roadMap[y + 1][x],
            this.roadMap[y][x - 1],
            this.roadMap[y][x + 1]
          ].filter(n => n).length;
          
          if (neighbors >= 3) {
            this.intersections.push({ x, y, type: this.roadMap[y][x] });
          }
        }
      }
    }
  }

  generateTerrain() {
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        let type = 'sidewalk';
        
        // Central plaza with fountain
        if (x >= 35 && x <= 45 && y >= 25 && y <= 35) {
          if (x === 40 && y === 30) {
            type = 'fountain';
          } else {
            type = 'plaza';
          }
        }
        // Main streets
        else if (y === 30 || x === 40) {
          type = 'street';
        }
        // Park area with varied vegetation
        else if (x < 20 || x > 60 || y < 10 || y > 50) {
          const rand = Math.random();
          if (rand < 0.3) {
            type = 'tree';
          } else if (rand < 0.5) {
            type = 'bush';
          } else if (rand < 0.6) {
            type = 'flowers';
          } else {
            type = 'grass';
          }
        }
        // Canal
        else if (x >= 25 && x <= 28 && y > 10 && y < 50) {
          type = 'water';
          // Moss near water
          if ((x === 24 || x === 29) && Math.random() < 0.3) {
            type = 'moss';
          }
        }
        // Buildings with occasional vines
        else if (this.isBuilding(x, y)) {
          if (Math.random() < 0.05) {
            type = 'vine';
          } else {
            type = 'floor';
          }
        }
        // Occasional parked cars
        else if (Math.random() < 0.02) {
          type = 'car';
        }
        
        this.tiles[y][x] = { 
          type, 
          char: this.getTileChar(type),
          properties: this.getTileProperties(type),
          lastHarvested: null
        };
      }
    }
  }
  
  generateCityTerrain(seed) {
    let rng = seed;
    
    // Initialize with default terrain
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.tiles[y][x] = { type: 'grass', char: this.getTileChar('grass'), properties: this.getTileProperties('grass') };
      }
    }
    
    // Apply roads from road network
    if (!this.roadMap) {
      this.roadMap = Array(this.height).fill(null).map(() => Array(this.width).fill(false));
    }
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.roadMap[y] && this.roadMap[y][x]) {
          const roadType = this.roadMap[y][x] === 'main' ? 'street' : 'street';
          this.tiles[y][x] = { type: roadType, char: this.getTileChar(roadType), properties: this.getTileProperties(roadType) };
          
          // Sidewalks adjacent to roads
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                if (this.roadMap[ny] && !this.roadMap[ny][nx] && this.tiles[ny][nx].type === 'grass') {
                  this.tiles[ny][nx] = { type: 'sidewalk', char: this.getTileChar('sidewalk'), properties: this.getTileProperties('sidewalk') };
                }
              }
            }
          }
        }
      }
    }
    
    // Generate city blocks between roads
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        rng++;
        const r = this.seededRandom(rng);
        
        if (this.tiles[y][x].type === 'grass') {
          // Check distance to nearest road
          let nearRoad = false;
          let minDist = Infinity;
          
          for (let dy = -5; dy <= 5; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
                if (this.roadMap[ny] && this.roadMap[ny][nx]) {
                  const dist = Math.abs(dx) + Math.abs(dy);
                  minDist = Math.min(minDist, dist);
                  if (dist <= 3) nearRoad = true;
                }
              }
            }
          }
          
          // Near roads: buildings
          if (nearRoad && r < 0.6) {
            this.tiles[y][x] = { type: 'floor', char: this.getTileChar('floor'), properties: this.getTileProperties('floor') };
            
            // Some walls
            if (r < 0.15) {
              this.tiles[y][x] = { type: 'wall', char: this.getTileChar('wall'), properties: this.getTileProperties('wall') };
            }
          }
          // Medium distance: parks and green spaces
          else if (minDist >= 4 && minDist <= 8) {
            if (r < 0.3) {
              this.tiles[y][x] = { type: 'tree', char: this.getTileChar('tree'), properties: this.getTileProperties('tree'), lastHarvested: null };
            } else if (r < 0.5) {
              this.tiles[y][x] = { type: 'flowers', char: this.getTileChar('flowers'), properties: this.getTileProperties('flowers'), lastHarvested: null };
            } else if (r < 0.7) {
              this.tiles[y][x] = { type: 'bush', char: this.getTileChar('bush'), properties: this.getTileProperties('bush'), lastHarvested: null };
            }
          }
          // Far from roads: more natural areas
          else if (minDist > 8) {
            if (r < 0.4) {
              this.tiles[y][x] = { type: 'tree', char: this.getTileChar('tree'), properties: this.getTileProperties('tree'), lastHarvested: null };
            } else if (r < 0.6) {
              this.tiles[y][x] = { type: 'bush', char: this.getTileChar('bush'), properties: this.getTileProperties('bush'), lastHarvested: null };
            }
          }
        }
        
        // Parked cars on streets occasionally
        if (this.tiles[y][x].type === 'sidewalk' && r > 0.92) {
          this.tiles[y][x] = { type: 'car', char: this.getTileChar('car'), properties: this.getTileProperties('car') };
        }
      }
    }
  }

  isBuilding(x, y) {
    // Coffee shop
    if (x >= 42 && x <= 48 && y >= 27 && y <= 32) return true;
    // Tech store
    if (x >= 36 && x <= 41 && y >= 27 && y <= 30) return true;
    // Mystical library
    if (x >= 42 && x <= 48 && y >= 20 && y <= 25) return true;
    return false;
  }

  getTileChar(type) {
    const chars = {
      grass: '.',
      plaza: '▒',
      street: '═',
      sidewalk: '░',
      tree: '♣',
      water: '≈',
      floor: '·',
      wall: '█',
      car: '■',
      flowers: '*',
      bush: '♠',
      fountain: 'Φ',
      bench: '▬',
      moss: ',',
      vine: '§'
    };
    return chars[type] || ' ';
  }

  getTileProperties(type) {
    const properties = {
      car: {
        name: 'Parked Vehicle',
        description: 'A parked hover-car',
        walkable: false,
        seasonal: false,
        interactive: true,
        harvestable: false
      },
      wall: {
        name: 'Wall',
        description: 'A solid wall',
        walkable: false,
        seasonal: false,
        interactive: false,
        harvestable: false
      },
      floor: {
        name: 'Building Interior',
        description: 'Inside a building',
        walkable: true,
        seasonal: false,
        interactive: false,
        harvestable: false
      },
      street: {
        name: 'Street',
        description: 'A paved road for vehicles',
        walkable: true,
        seasonal: false,
        interactive: false,
        harvestable: false
      },
      sidewalk: {
        name: 'Sidewalk',
        description: 'Pedestrian walkway',
        walkable: true,
        seasonal: false,
        interactive: false,
        harvestable: false
      },
      grass: {
        name: 'Grass',
        description: 'Urban grass with a faint luminescent glow at night',
        walkable: true,
        seasonal: true,
        interactive: true,
        harvestable: false
      },
      tree: {
        name: 'Bio-Enhanced Tree',
        description: 'Genetically modified tree that purifies air and generates subtle electricity',
        walkable: false,
        seasonal: true,
        interactive: true,
        harvestable: true,
        seasons: {
          winter: { char: '♧', drops: ['Frost-Touched Twig', 'Bio-Resin'] },
          spring: { char: '♣', drops: ['Quantum Leaf', 'Spring Blossom'] },
          summer: { char: '♣', drops: ['Energy Fruit', 'Charged Acorn'] },
          autumn: { char: '♧', drops: ['Golden Leaf', 'Bio-Seed'] }
        }
      },
      flowers: {
        name: 'Neon Flora',
        description: 'Flowers that glow with bioluminescent colors',
        walkable: true,
        seasonal: true,
        interactive: true,
        harvestable: true,
        seasons: {
          winter: { char: '.', drops: [] },
          spring: { char: '*', drops: ['Neon Petal', 'Glow Pollen'] },
          summer: { char: '*', drops: ['Neon Petal', 'Essence Drop'] },
          autumn: { char: '*', drops: ['Dried Petal'] }
        }
      },
      bush: {
        name: 'Smart Shrubbery',
        description: 'Bushes that respond to touch with gentle rustling',
        walkable: false,
        seasonal: true,
        interactive: true,
        harvestable: true,
        seasons: {
          winter: { char: '♤', drops: ['Winter Berry'] },
          spring: { char: '♠', drops: ['Fresh Berry', 'Green Sprig'] },
          summer: { char: '♠', drops: ['Ripe Berry', 'Herb Bundle'] },
          autumn: { char: '♤', drops: ['Preserved Berry'] }
        }
      },
      water: {
        name: 'Nano-Filtered Canal',
        description: 'Water containing microscopic cleaning bots and trace magical particles',
        walkable: false,
        seasonal: false,
        interactive: true,
        harvestable: true
      },
      fountain: {
        name: 'Memory Fountain',
        description: 'A fountain that replays holographic memories of past visitors',
        walkable: false,
        seasonal: false,
        interactive: true,
        harvestable: false
      },
      plaza: {
        name: 'Smart Plaza',
        description: 'Tiles that adjust temperature based on weather',
        walkable: true,
        seasonal: false,
        interactive: true,
        harvestable: false
      },
      moss: {
        name: 'Data Moss',
        description: 'Moss that grows on surfaces and stores ambient data',
        walkable: true,
        seasonal: true,
        interactive: true,
        harvestable: true
      },
      vine: {
        name: 'Neural Vine',
        description: 'Creeping vines that form networks and share nutrients',
        walkable: true,
        seasonal: true,
        interactive: true,
        harvestable: true
      }
    };
    return properties[type] || {
      name: type,
      description: 'An unremarkable surface',
      walkable: true,
      seasonal: false,
      interactive: false,
      harvestable: false
    };
  }

  defineLocations() {
    this.locations = [
      { x: 40, y: 30, name: 'Central Plaza', description: 'A modern plaza with holographic advertisements flickering above.' },
      { x: 45, y: 29, name: 'Quantum Grounds Café', description: 'A trendy coffee shop where drinks sometimes defy physics.' },
      { x: 38, y: 28, name: 'TechnoMart', description: 'An electronics store selling both mundane and enchanted devices.' },
      { x: 45, y: 22, name: 'The Archive of Forgotten Things', description: 'A library where books whisper secrets to those who listen.' },
      { x: 15, y: 15, name: 'Memorial Park', description: 'Ancient trees somehow thriving in the urban landscape.' },
      { x: 27, y: 30, name: 'Canal Walk', description: 'Water flows through a restored historical waterway.' }
    ];
  }
  
  generateCityLocations(seed) {
    this.locations = [];
    let rng = seed;
    const types = [
      { name: 'Coffee Shop', desc: 'Serves artisanal brews with questionable ingredients.', symbol: '☕' },
      { name: 'Convenience Store', desc: 'Open 24/7, stocks everything from snacks to spell components.', symbol: '🏪' },
      { name: 'Tech Shop', desc: 'Electronics and magical devices for sale.', symbol: '⚡' },
      { name: 'Restaurant', desc: 'Local cuisine with a fusion twist.', symbol: '🍜' },
      { name: 'Park', desc: 'Green space where nature and technology coexist.', symbol: '🌳' },
      { name: 'Plaza', desc: 'Public gathering space with digital art installations.', symbol: '🏛️' },
      { name: 'Arcade', desc: 'VR games and classic cabinets.', symbol: '🎮' },
      { name: 'Bookstore', desc: 'Both physical and digital literature.', symbol: '📚' },
      { name: 'Clinic', desc: 'Medical and cyber-enhancement services.', symbol: '🏥' },
      { name: 'Gym', desc: 'Physical and neural training available.', symbol: '💪' }
    ];
    
    // Place POIs near intersections and along roads
    const poiCount = 12 + Math.floor(this.seededRandom(rng++) * 8);
    
    // Prioritize intersections (ensure array exists)
    if (!this.intersections) this.intersections = [];
    const shuffledIntersections = [...this.intersections].sort(() => this.seededRandom(rng++) - 0.5);
    
    for (let i = 0; i < Math.min(poiCount, shuffledIntersections.length); i++) {
      const intersection = shuffledIntersections[i];
      const type = types[Math.floor(this.seededRandom(rng++) * types.length)];
      
      // Place POI near intersection (offset by 2-4 tiles)
      const offsetX = (Math.floor(this.seededRandom(rng++) * 5) + 2) * (this.seededRandom(rng++) > 0.5 ? 1 : -1);
      const offsetY = (Math.floor(this.seededRandom(rng++) * 5) + 2) * (this.seededRandom(rng++) > 0.5 ? 1 : -1);
      
      const x = Math.max(2, Math.min(this.width - 3, intersection.x + offsetX));
      const y = Math.max(2, Math.min(this.height - 3, intersection.y + offsetY));
      
      this.locations.push({
        x, y,
        name: `${type.name}`,
        description: type.desc,
        symbol: type.symbol
      });
    }
    
    // Add some POIs along main roads
    for (let i = this.locations.length; i < poiCount; i++) {
      rng++;
      const type = types[Math.floor(this.seededRandom(rng) * types.length)];
      
      // Find a random road tile
      let x, y, attempts = 0;
      do {
        x = Math.floor(this.seededRandom(rng++) * this.width);
        y = Math.floor(this.seededRandom(rng++) * this.height);
        attempts++;
      } while (attempts < 100 && (!this.roadMap[y] || !this.roadMap[y][x]));
      
      if (attempts < 100) {
        // Offset from road
        const offsetX = (Math.floor(this.seededRandom(rng++) * 4) + 2) * (this.seededRandom(rng++) > 0.5 ? 1 : -1);
        const offsetY = (Math.floor(this.seededRandom(rng++) * 4) + 2) * (this.seededRandom(rng++) > 0.5 ? 1 : -1);
        
        x = Math.max(2, Math.min(this.width - 3, x + offsetX));
        y = Math.max(2, Math.min(this.height - 3, y + offsetY));
        
        this.locations.push({
          x, y,
          name: `${type.name}`,
          description: type.desc,
          symbol: type.symbol
        });
      }
    }
  }

  getLocation(x, y) {
    const nearby = this.locations.find(loc => 
      Math.abs(loc.x - x) <= 5 && Math.abs(loc.y - y) <= 5
    );
    
    if (nearby) return nearby;
    
    const tile = this.getTile(x, y);
    if (tile.type === 'tree') {
      return { name: 'Park', description: 'Trees provide shade in the urban landscape.' };
    } else if (tile.type === 'water') {
      return { name: 'Canal', description: 'Water flows through the city.' };
    } else if (tile.type === 'street') {
      return { name: 'Street', description: 'Cars occasionally pass by.' };
    }
    return { name: 'City Streets', description: 'Urban sprawl in all directions.' };
  }
  
  checkZoneTransition(x, y) {
    return this.zoneTransitions.find(t => t.x === x && t.y === y);
  }

  populateNPCs() {
    this.npcs = [
      new NPC('Barista Luna', 45, 29, 'A purple-haired barista with glowing tattoos', {
        morning: 'brewing impossible coffee',
        afternoon: 'serving enchanted lattes',
        evening: 'experimenting with new recipes',
        night: 'closing up shop'
      }),
      new NPC('Tech Vendor Kay', 38, 28, 'A cyborg with augmented reality glasses', {
        morning: 'restocking shelves',
        afternoon: 'helping customers',
        evening: 'updating inventory database',
        night: 'charging their implants at home'
      }),
      new NPC('Librarian Sage', 45, 22, 'An androgynous figure who seems ageless', {
        morning: 'cataloging new arrivals',
        afternoon: 'assisting researchers',
        evening: 'reading ancient texts',
        night: 'communing with the books'
      }),
      new NPC('Officer Chen', 40, 30, 'A police officer with a neural interface visor', {
        morning: 'starting patrol',
        afternoon: 'monitoring the plaza',
        evening: 'filing reports',
        night: 'investigating disturbances'
      }),
      new NPC('Street Musician Kai', 42, 31, 'A performer with a holographic guitar', {
        morning: 'tuning instruments',
        afternoon: 'busking in the plaza',
        evening: 'jamming with passersby',
        night: 'packing up'
      })
    ];

    // Add some rogue AI drones
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(Math.random() * 15) + 5;
      const y = Math.floor(Math.random() * 15) + 5;
      const drone = new NPC('Rogue Drone', x, y, 'A malfunctioning delivery drone with hostile intent', {
        morning: 'scanning for targets',
        afternoon: 'patrolling aggressively',
        evening: 'low power mode',
        night: 'charging in shadows'
      });
      drone.hostile = true;
      drone.addItem(new Item('Damaged Circuit Board', 'Sparks occasionally', false, 0, 0, 0.5));
      this.npcs.push(drone);
    }
  }
  
  generateCityNPCs(seed) {
    this.npcs = [];
    let rng = seed;
    const names = ['Alex', 'Jordan', 'Sam', 'Riley', 'Casey', 'Morgan', 'Quinn', 'Taylor'];
    const jobs = [
      { title: 'Barista', desc: 'Serves coffee with mysterious properties' },
      { title: 'Vendor', desc: 'Sells tech and trinkets' },
      { title: 'Office Worker', desc: 'Always seems busy on their phone' },
      { title: 'Street Artist', desc: 'Creates AR graffiti' }
    ];
    
    for (let i = 0; i < 5; i++) {
      rng++;
      const name = names[Math.floor(this.seededRandom(rng) * names.length)];
      const job = jobs[Math.floor(this.seededRandom(rng + 1) * jobs.length)];
      const x = Math.floor(this.seededRandom(rng + 2) * (this.width - 10)) + 5;
      const y = Math.floor(this.seededRandom(rng + 3) * (this.height - 10)) + 5;
      
      this.npcs.push(new NPC(`${job.title} ${name}`, x, y, job.desc, {
        morning: 'starting the day',
        afternoon: 'working',
        evening: 'wrapping up',
        night: 'heading home'
      }));
    }
  }

  populateItems() {
    this.items = [
      new Item('Energy Bar', 'Nutritious and slightly radioactive', true, 45, 29, 0.2),
      new Item('Credit Chip', 'Digital currency card', false, 40, 30, 0.1),
      // Starting clothes
      new Item('Jeans', 'Denim pants with deep pockets', false, 40, 31, 1),
      new Item('Cargo Pants', 'Military-style with many pockets', false, 41, 31, 1.2),
      new Item('Hoodie', 'Comfortable with a front pocket', false, 42, 31, 0.8),
      new Item('Leather Jacket', 'Multiple interior pockets', false, 43, 31, 1.5),
    ];
    
    // Add clothing properties
    const jeans = this.items.find(i => i.name === 'Jeans');
    if (jeans) {
      jeans.slot = 'pants';
      jeans.pockets = 5;
    }
    const cargo = this.items.find(i => i.name === 'Cargo Pants');
    if (cargo) {
      cargo.slot = 'pants';
      cargo.pockets = 10;
    }
    const hoodie = this.items.find(i => i.name === 'Hoodie');
    if (hoodie) {
      hoodie.slot = 'jacket';
      hoodie.pockets = 3;
    }
    const jacket = this.items.find(i => i.name === 'Leather Jacket');
    if (jacket) {
      jacket.slot = 'jacket';
      jacket.pockets = 8;
    }
  }
  
  generateCityItems(seed) {
    this.items = [];
    let rng = seed;
    const items = [
      { name: 'Smartphone', desc: 'Cracked screen but still works', consumable: false, weight: 0.3 },
      { name: 'Energy Drink', desc: 'Contains unknown stimulants', consumable: true, weight: 0.5 },
      { name: 'Credit Chip', desc: 'Someone dropped this', consumable: false, weight: 0.1 }
    ];
    
    for (let i = 0; i < 3; i++) {
      rng++;
      const item = items[Math.floor(this.seededRandom(rng) * items.length)];
      const x = Math.floor(this.seededRandom(rng + 1) * this.width);
      const y = Math.floor(this.seededRandom(rng + 2) * this.height);
      this.items.push(new Item(item.name, item.desc, item.consumable, x, y, item.weight));
    }
  }
  
  populateContainers() {
    this.containers = [
      { x: 38, y: 28, type: 'chest', name: 'Storage Locker', locked: false, opened: false, contents: [
        new Item('Nano-Heal Kit', 'Restores 20 health with nanobots', true, 0, 0, 0.3),
        new Item('Plasma Cutter', 'Useful tool or weapon', false, 0, 0, 2),
        new Item('Credit Chip', 'Worth 50 credits', false, 0, 0, 0.1)
      ]},
      { x: 45, y: 29, type: 'barrel', name: 'Coffee Bean Container', locked: false, opened: false, contents: [
        new Item('Espresso Shot', 'Triple strength', true, 0, 0, 0.2),
        new Item('Pastry', 'Slightly stale', true, 0, 0, 0.3)
      ]},
      { x: 45, y: 22, type: 'chest', name: 'Donation Box', locked: false, opened: false, contents: [
        new Item('Strange Pendant', 'Hums with energy', false, 0, 0, 0.5),
        new Item('Credit Chip', 'Worth 30 credits', false, 0, 0, 0.1),
        new Item('Old Book', 'Written in code', false, 0, 0, 1.5)
      ]},
      { x: 15, y: 15, type: 'chest', name: 'Hidden Stash', locked: false, opened: false, contents: [
        new Item('Multitool', 'Swiss army knife 2.0', false, 0, 0, 0.4),
        new Item('Nano-Heal Kit', 'Emergency medical', true, 0, 0, 0.3),
        new Item('Skeleton Key Card', 'Universal access', false, 0, 0, 0.1)
      ]},
      { x: 42, y: 31, type: 'crate', name: 'Delivery Box', locked: false, opened: false, contents: [
        new Item('Smart Rope', 'Self-coiling', false, 0, 0, 0.6),
        new Item('LED Flashlight', 'Never needs batteries', false, 0, 0, 0.3)
      ]}
    ];
  }
  
  generateCityContainers(seed) {
    this.containers = [];
    let rng = seed;
    const types = [
      { type: 'chest', name: 'Storage Unit' },
      { type: 'crate', name: 'Supply Box' },
      { type: 'barrel', name: 'Trash Can' }
    ];
    
    for (let i = 0; i < 4; i++) {
      rng++;
      const container = types[Math.floor(this.seededRandom(rng) * types.length)];
      const x = Math.floor(this.seededRandom(rng + 1) * this.width);
      const y = Math.floor(this.seededRandom(rng + 2) * this.height);
      
      this.containers.push({
        x, y,
        type: container.type,
        name: container.name,
        locked: false,
        opened: false,
        contents: [
          new Item('Random Item', 'Something useful', false)
        ]
      });
    }
  }
  
  populateDoors() {
    this.doors = [
      { x: 42, y: 27, dir: 'south', open: false, name: 'Café Entrance' },
      { x: 36, y: 27, dir: 'south', open: false, name: 'Store Door' },
      { x: 42, y: 20, dir: 'south', open: false, name: 'Library Door' }
    ];
  }
  
  generateCityDoors(seed) {
    this.doors = [];
    let rng = seed;
    for (let i = 0; i < 5; i++) {
      rng++;
      const x = Math.floor(this.seededRandom(rng) * this.width);
      const y = Math.floor(this.seededRandom(rng + 1) * this.height);
      this.doors.push({
        x, y,
        dir: 'south',
        open: false,
        name: 'Building Entrance'
      });
    }
  }
  
  populateInteractiveObjects() {
    this.interactiveObjects = [
      { x: 40, y: 29, type: 'sign', name: 'District Sign', text: 'Enchanted Beginnings - Where Magic Meets Modernity' },
      { x: 44, y: 30, type: 'sign', name: 'Café Sign', text: 'Quantum Grounds - Coffee Beyond Physics' },
      { x: 37, y: 29, type: 'sign', name: 'Store Sign', text: 'TechnoMart - Tech & Magic Supplies' },
      { x: 27, y: 30, type: 'sign', name: 'Canal Sign', text: 'Caution: Water contains trace arcane particles' },
      { x: 41, y: 31, type: 'bench', name: 'Smart Bench', text: 'A bench that adjusts to your comfort level.' }
    ];
  }
  
  generateCityObjects(seed) {
    this.interactiveObjects = [];
    let rng = seed;
    const objects = [
      { type: 'sign', name: 'Street Sign', text: 'You are here... probably.' },
      { type: 'bench', name: 'Park Bench', text: 'Take a rest.' }
    ];
    
    for (let i = 0; i < 6; i++) {
      rng++;
      const obj = objects[Math.floor(this.seededRandom(rng) * objects.length)];
      const x = Math.floor(this.seededRandom(rng + 1) * this.width);
      const y = Math.floor(this.seededRandom(rng + 2) * this.height);
      this.interactiveObjects.push({
        x, y,
        type: obj.type,
        name: obj.name,
        text: obj.text
      });
    }
  }
  
  addZoneTransitions() {
    if (this.currentZone === 'enchanted_beginnings') {
      this.zoneTransitions = [
        { x: 0, y: 30, direction: 'west', targetZone: 'west_district', targetX: 78, targetY: 30, name: 'to West District' },
        { x: 79, y: 30, direction: 'east', targetZone: 'east_district', targetX: 1, targetY: 30, name: 'to East District' },
        { x: 40, y: 0, direction: 'north', targetZone: 'north_quarter', targetX: 40, targetY: 58, name: 'to North Quarter' },
        { x: 40, y: 59, direction: 'south', targetZone: 'south_end', targetX: 40, targetY: 1, name: 'to South End' }
      ];
    } else {
      // Procedural zones get transitions on all edges
      const midX = Math.floor(this.width / 2);
      const midY = Math.floor(this.height / 2);
      
      this.zoneTransitions = [
        { x: 0, y: midY, direction: 'west', targetZone: `${this.currentZone}_west`, targetX: this.width - 2, targetY: midY, name: 'west' },
        { x: this.width - 1, y: midY, direction: 'east', targetZone: `${this.currentZone}_east`, targetX: 1, targetY: midY, name: 'east' },
        { x: midX, y: 0, direction: 'north', targetZone: `${this.currentZone}_north`, targetX: midX, targetY: this.height - 2, name: 'north' },
        { x: midX, y: this.height - 1, direction: 'south', targetZone: `${this.currentZone}_south`, targetX: midX, targetY: 1, name: 'south' }
      ];
    }
  }

  update(timeSystem, player) {
    // NPCs react to time and player
    this.npcs.forEach(npc => {
      npc.update(timeSystem, this, player);
    });
  }

  getTile(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return { type: 'void', char: ' ', properties: this.getTileProperties('void') };
    }
    return this.tiles[y][x];
  }

  getSeasonalTileChar(tile, season) {
    if (!tile.properties.seasonal) return tile.char;
    if (tile.properties.seasons && tile.properties.seasons[season]) {
      return tile.properties.seasons[season].char;
    }
    return tile.char;
  }

  harvestTile(x, y, season) {
    const tile = this.getTile(x, y);
    if (!tile.properties.harvestable) {
      return { success: false, message: `You can't harvest the ${tile.properties.name}.` };
    }

    const now = Date.now();
    if (tile.lastHarvested && (now - tile.lastHarvested) < 300000) { // 5 minutes
      return { success: false, message: `The ${tile.properties.name} needs time to regenerate.` };
    }

    let drops = [];
    if (tile.type === 'tree' && tile.properties.seasons && tile.properties.seasons[season]) {
      drops = tile.properties.seasons[season].drops || [];
    } else if (tile.type === 'flowers' && tile.properties.seasons && tile.properties.seasons[season]) {
      drops = tile.properties.seasons[season].drops || [];
    } else if (tile.type === 'bush' && tile.properties.seasons && tile.properties.seasons[season]) {
      drops = tile.properties.seasons[season].drops || [];
    } else if (tile.type === 'water') {
      drops = ['Nano-Bot Sample', 'Canal Water'];
    } else if (tile.type === 'moss') {
      drops = ['Data Fragment', 'Moss Sample'];
    } else if (tile.type === 'vine') {
      drops = ['Neural Fiber', 'Vine Cutting'];
    }

    if (drops.length === 0) {
      return { success: false, message: `Nothing to harvest from the ${tile.properties.name} right now.` };
    }

    tile.lastHarvested = now;
    const selectedDrop = drops[Math.floor(Math.random() * drops.length)];
    
    return {
      success: true,
      message: `You harvest ${selectedDrop} from the ${tile.properties.name}.`,
      item: selectedDrop
    };
  }

  examineTile(x, y, timeSystem) {
    const tile = this.getTile(x, y);
    const season = timeSystem.getSeason();
    let description = tile.properties.description;

    // Add contextual details
    if (tile.properties.seasonal && tile.properties.seasons && tile.properties.seasons[season]) {
      const seasonData = tile.properties.seasons[season];
      if (tile.type === 'tree') {
        if (season === 'winter') description += ' Its branches are bare but frost-covered.';
        else if (season === 'spring') description += ' New growth emerges from its branches.';
        else if (season === 'summer') description += ' It\'s in full bloom with dense foliage.';
        else if (season === 'autumn') description += ' Leaves are turning golden and falling.';
      } else if (tile.type === 'flowers') {
        if (season === 'winter') description += ' Dormant for the season.';
        else description += ' Blooming brightly with bioluminescence.';
      }
    }

    // Weather interactions
    const weather = timeSystem.weather;
    if (weather.includes('rain') && tile.type === 'grass') {
      description += ' Droplets bead on the luminescent blades.';
    } else if (weather.includes('snow') && (tile.type === 'tree' || tile.type === 'bush')) {
      description += ' Dusted with snow.';
    }

    return {
      name: tile.properties.name,
      description: description,
      harvestable: tile.properties.harvestable && (!tile.lastHarvested || (Date.now() - tile.lastHarvested) >= 300000),
      interactive: tile.properties.interactive
    };
  }

  canMoveTo(x, y) {
    const tile = this.getTile(x, y);
    return tile.type !== 'tree' && tile.type !== 'water' && tile.type !== 'wall';
  }

  getItemsAt(x, y) {
    return this.items.filter(item => item.x === x && item.y === y);
  }

  getNPCsAt(x, y) {
    return this.npcs.filter(npc => npc.x === x && npc.y === y);
  }

  findNPCNear(x, y, name) {
    return this.npcs.find(npc => 
      Math.abs(npc.x - x) <= 1 && 
      Math.abs(npc.y - y) <= 1 &&
      npc.name.toLowerCase().includes(name.toLowerCase())
    );
  }

  addItem(item, x, y) {
    item.x = x;
    item.y = y;
    this.items.push(item);
  }

  removeItem(item) {
    const index = this.items.indexOf(item);
    if (index > -1) {
      this.items.splice(index, 1);
    }
  }

  removeNPC(npc) {
    const index = this.npcs.indexOf(npc);
    if (index > -1) {
      this.npcs.splice(index, 1);
    }
  }
  
  getContainerAt(x, y) {
    return this.containers.find(c => c.x === x && c.y === y);
  }
  
  getDoorAt(x, y) {
    return this.doors.find(d => d.x === x && d.y === y);
  }
  
  getInteractiveObjectAt(x, y) {
    return this.interactiveObjects.find(o => o.x === x && o.y === y);
  }

  getStartPosition() {
    return { x: 40, y: 30 };
  }
  
  serialize() {
    return {
      npcs: this.npcs.map(npc => ({
        name: npc.name,
        x: npc.x,
        y: npc.y,
        health: npc.health,
        relationship: npc.relationship,
        memory: npc.memory,
        timesSpokenTo: npc.timesSpokenTo,
        knowsPlayer: npc.knowsPlayer,
        inventory: npc.inventory.map(item => ({
          name: item.name,
          description: item.description,
          consumable: item.consumable
        }))
      })),
      items: this.items.map(item => ({
        name: item.name,
        description: item.description,
        consumable: item.consumable,
        x: item.x,
        y: item.y
      })),
      containers: this.containers.map(c => ({
        x: c.x,
        y: c.y,
        type: c.type,
        name: c.name,
        opened: c.opened,
        contents: c.contents.map(item => ({
          name: item.name,
          description: item.description,
          consumable: item.consumable
        }))
      })),
      doors: this.doors.map(d => ({
        x: d.x,
        y: d.y,
        dir: d.dir,
        open: d.open,
        name: d.name
      }))
    };
  }
  
  deserialize(data) {
    // Restore NPCs
    data.npcs.forEach((npcData, i) => {
      if (this.npcs[i]) {
        this.npcs[i].x = npcData.x;
        this.npcs[i].y = npcData.y;
        this.npcs[i].health = npcData.health;
        this.npcs[i].relationship = npcData.relationship;
        this.npcs[i].memory = npcData.memory;
        this.npcs[i].timesSpokenTo = npcData.timesSpokenTo;
        this.npcs[i].knowsPlayer = npcData.knowsPlayer;
        this.npcs[i].inventory = npcData.inventory.map(itemData => 
          new Item(itemData.name, itemData.description, itemData.consumable)
        );
      }
    });
    
    // Restore items
    this.items = data.items.map(itemData => 
      new Item(itemData.name, itemData.description, itemData.consumable, itemData.x, itemData.y)
    );
    
    // Restore containers
    data.containers.forEach((cData, i) => {
      if (this.containers[i]) {
        this.containers[i].opened = cData.opened;
        this.containers[i].contents = cData.contents.map(itemData =>
          new Item(itemData.name, itemData.description, itemData.consumable)
        );
      }
    });
    
    // Restore doors
    data.doors.forEach((dData, i) => {
      if (this.doors[i]) {
        this.doors[i].open = dData.open;
      }
    });
  }
}