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
  }

  init() {
    this.generateTerrain();
    this.defineLocations();
    this.populateNPCs();
    this.populateItems();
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
      new Item('Health Potion', 'Restores 20 health', true, 38, 28),
      new Item('Bread', 'Fresh baked bread', true, 45, 29),
      new Item('Iron Sword', 'A sturdy weapon', false, 38, 28),
      new Item('Gold Coin', 'Shiny currency', false, 40, 30),
      new Item('Mysterious Amulet', 'Glows faintly', false, 45, 22)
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

  getStartPosition() {
    return { x: 40, y: 30 };
  }
}