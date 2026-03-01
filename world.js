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
  }

  init() {
    this.generateTerrain();
    this.defineLocations();
    this.populateNPCs();
    this.populateItems();
    this.populateContainers();
    this.populateDoors();
    this.populateInteractiveObjects();
  }

  generateTerrain() {
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        let type = 'grass';
        
        // Town square area
        if (x >= 35 && x <= 45 && y >= 25 && y <= 35) {
          type = 'stone';
        }
        // Road
        else if (y === 30 || x === 40) {
          type = 'road';
        }
        // Forest
        else if (x < 20 || x > 60 || y < 10 || y > 50) {
          type = Math.random() < 0.4 ? 'tree' : 'grass';
        }
        // River
        else if (x >= 25 && x <= 28 && y > 10 && y < 50) {
          type = 'water';
        }
        // Buildings
        else if (this.isBuilding(x, y)) {
          type = 'floor';
        }
        
        this.tiles[y][x] = { type, char: this.getTileChar(type) };
      }
    }
  }

  isBuilding(x, y) {
    // Tavern
    if (x >= 42 && x <= 48 && y >= 27 && y <= 32) return true;
    // Shop
    if (x >= 36 && x <= 41 && y >= 27 && y <= 30) return true;
    // Temple
    if (x >= 42 && x <= 48 && y >= 20 && y <= 25) return true;
    return false;
  }

  getTileChar(type) {
    const chars = {
      grass: '.',
      stone: '▒',
      road: '░',
      tree: '♣',
      water: '≈',
      floor: '·',
      wall: '█'
    };
    return chars[type] || ' ';
  }

  defineLocations() {
    this.locations = [
      { x: 40, y: 30, name: 'Town Square', description: 'A bustling town square with cobblestone paths.' },
      { x: 45, y: 29, name: 'The Prancing Pony Tavern', description: 'A warm tavern filled with the smell of ale and roasted meat.' },
      { x: 38, y: 28, name: 'General Store', description: 'A shop stocked with various goods and supplies.' },
      { x: 45, y: 22, name: 'Temple of Light', description: 'A serene temple with high vaulted ceilings.' },
      { x: 15, y: 15, name: 'Western Forest', description: 'Dense trees block out much of the sunlight.' },
      { x: 27, y: 30, name: 'River Crossing', description: 'Clear water flows swiftly over smooth stones.' }
    ];
  }

  getLocation(x, y) {
    const nearby = this.locations.find(loc => 
      Math.abs(loc.x - x) <= 5 && Math.abs(loc.y - y) <= 5
    );
    
    if (nearby) return nearby;
    
    const tile = this.getTile(x, y);
    if (tile.type === 'tree') {
      return { name: 'Forest', description: 'Tall trees surround you.' };
    } else if (tile.type === 'water') {
      return { name: 'River', description: 'Water flows here.' };
    }
    return { name: 'Wilderness', description: 'Open countryside.' };
  }

  populateNPCs() {
    this.npcs = [
      new NPC('Innkeeper Tom', 45, 29, 'A jovial man with a red face', {
        morning: 'preparing breakfast',
        afternoon: 'serving customers',
        evening: 'cleaning tables',
        night: 'sleeping in the back room'
      }),
      new NPC('Merchant Sarah', 38, 28, 'A shrewd trader with keen eyes', {
        morning: 'opening the shop',
        afternoon: 'organizing inventory',
        evening: 'counting coins',
        night: 'gone home'
      }),
      new NPC('Priest Aldric', 45, 22, 'An elderly cleric in white robes', {
        morning: 'conducting morning prayers',
        afternoon: 'tending to visitors',
        evening: 'evening meditation',
        night: 'sleeping in the temple'
      }),
      new NPC('Guard Marcus', 40, 30, 'A stern-looking town guard', {
        morning: 'patrolling the square',
        afternoon: 'watching for trouble',
        evening: 'lighting street lamps',
        night: 'making night rounds'
      }),
      new NPC('Wandering Bard', 42, 31, 'A cheerful musician with a lute', {
        morning: 'practicing songs',
        afternoon: 'performing in the square',
        evening: 'entertaining at the tavern',
        night: 'resting at the inn'
      })
    ];

    // Add some forest bandits
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(Math.random() * 15) + 5;
      const y = Math.floor(Math.random() * 15) + 5;
      const bandit = new NPC('Bandit', x, y, 'A dangerous-looking outlaw', {
        morning: 'lurking',
        afternoon: 'searching for victims',
        evening: 'counting stolen goods',
        night: 'sleeping under trees'
      });
      bandit.hostile = true;
      bandit.addItem(new Item('Rusty Dagger', 'A worn blade', false));
      this.npcs.push(bandit);
    }
  }

  populateItems() {
    this.items = [
      new Item('Bread', 'Fresh baked bread', true, 45, 29),
      new Item('Gold Coin', 'Shiny currency', false, 40, 30),
    ];
  }
  
  populateContainers() {
    this.containers = [
      { x: 38, y: 28, type: 'chest', name: 'Merchant\'s Chest', locked: false, opened: false, contents: [
        new Item('Health Potion', 'Restores 20 health', true),
        new Item('Iron Sword', 'A sturdy weapon', false),
        new Item('Gold Coin', 'Shiny currency', false)
      ]},
      { x: 45, y: 29, type: 'barrel', name: 'Ale Barrel', locked: false, opened: false, contents: [
        new Item('Ale', 'Strong brew', true),
        new Item('Bread', 'Stale bread', true)
      ]},
      { x: 45, y: 22, type: 'chest', name: 'Offering Box', locked: false, opened: false, contents: [
        new Item('Mysterious Amulet', 'Glows faintly', false),
        new Item('Gold Coin', 'Shiny currency', false),
        new Item('Gold Coin', 'Shiny currency', false)
      ]},
      { x: 15, y: 15, type: 'chest', name: 'Hidden Cache', locked: false, opened: false, contents: [
        new Item('Rusty Dagger', 'Worn blade', false),
        new Item('Health Potion', 'Restores 20 health', true),
        new Item('Lockpick', 'Useful tool', false)
      ]},
      { x: 42, y: 31, type: 'crate', name: 'Supply Crate', locked: false, opened: false, contents: [
        new Item('Rope', 'Sturdy rope', false),
        new Item('Torch', 'Provides light', false)
      ]}
    ];
  }
  
  populateDoors() {
    this.doors = [
      { x: 42, y: 27, dir: 'south', open: false, name: 'Tavern Door' },
      { x: 36, y: 27, dir: 'south', open: false, name: 'Shop Door' },
      { x: 42, y: 20, dir: 'south', open: false, name: 'Temple Door' }
    ];
  }
  
  populateInteractiveObjects() {
    this.interactiveObjects = [
      { x: 40, y: 29, type: 'sign', name: 'Town Sign', text: 'Welcome to Millhaven - Population 47' },
      { x: 44, y: 30, type: 'sign', name: 'Tavern Sign', text: 'The Prancing Pony - Food & Lodging' },
      { x: 37, y: 29, type: 'sign', name: 'Shop Sign', text: 'General Store - All Your Needs' },
      { x: 27, y: 30, type: 'sign', name: 'River Sign', text: 'Caution: Swift Current' },
      { x: 41, y: 31, type: 'bench', name: 'Wooden Bench', text: 'A comfortable place to rest.' }
    ];
  }

  update(timeSystem, player) {
    // NPCs react to time and player
    this.npcs.forEach(npc => {
      npc.update(timeSystem, this, player);
    });
  }

  getTile(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return { type: 'void', char: ' ' };
    }
    return this.tiles[y][x];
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