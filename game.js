import { World } from './world.js';
import { TimeSystem } from './time.js';
import { Player } from './player.js';
import { Renderer } from './renderer.js';
import { InputHandler } from './input.js';
import { Item } from './item.js';

class Game {
  constructor() {
    this.world = new World();
    this.timeSystem = new TimeSystem();
    this.player = new Player(this.world.getStartPosition());
    this.renderer = new Renderer();
    this.inputHandler = new InputHandler(this);
    
    this.running = false;
    this.lastUpdate = Date.now();
  }

  init() {
    this.world.init();
    this.renderer.init();
    this.inputHandler.init();
    this.addMessage('Welcome to the realm. Type "help" for commands.', 'system');
    this.running = true;
    this.gameLoop();
  }

  gameLoop() {
    if (!this.running) return;
    
    const now = Date.now();
    const delta = now - this.lastUpdate;
    
    if (delta >= 1000) {
      this.update();
      this.lastUpdate = now;
    }
    
    this.render();
    requestAnimationFrame(() => this.gameLoop());
  }

  update() {
    this.timeSystem.update();
    this.world.update(this.timeSystem, this.player);
  }

  render() {
    this.renderer.render(this.world, this.player, this.timeSystem);
  }

  handleCommand(cmd) {
    const parts = cmd.toLowerCase().trim().split(' ');
    const action = parts[0];
    const target = parts.slice(1).join(' ');

    switch(action) {
      case 'look':
      case 'l':
        this.look(target);
        break;
      case 'go':
      case 'move':
        if (target) this.move(target);
        break;
      case 'take':
      case 'get':
        if (target) this.take(target);
        break;
      case 'drop':
        if (target) this.drop(target);
        break;
      case 'inventory':
      case 'inv':
      case 'i':
        this.showInventory();
        break;
      case 'talk':
      case 'speak':
        if (target) this.talk(target);
        break;
      case 'attack':
      case 'kill':
        if (target) this.attack(target);
        break;
      case 'use':
        if (target) this.use(target);
        break;
      case 'wait':
        this.wait();
        break;
      case 'open':
        if (target) this.open(target);
        break;
      case 'close':
        if (target) this.close(target);
        break;
      case 'loot':
      case 'search':
        if (target) this.loot(target);
        else this.loot();
        break;
      case 'read':
        if (target) this.read(target);
        break;
      case 'give':
        this.give(target);
        break;
      case 'wear':
      case 'equip':
        if (target) this.wear(target);
        break;
      case 'remove':
      case 'unequip':
        if (target) this.removeClothing(target);
        break;
      case 'examine':
      case 'inspect':
        this.examine(target);
        break;
      case 'harvest':
      case 'gather':
        this.harvest();
        break;
      case 'touch':
      case 'feel':
        this.touch();
        break;
      case 'save':
        this.saveGame();
        break;
      case 'load':
        this.loadGame();
        break;
      case 'help':
      case '?':
        this.showHelp();
        break;
      default:
        this.addMessage('Unknown command. Type "help" for available commands.');
    }
  }

  move(direction) {
    const dirs = {
      'north': { x: 0, y: -1 }, 'n': { x: 0, y: -1 },
      'south': { x: 0, y: 1 }, 's': { x: 0, y: 1 },
      'east': { x: 1, y: 0 }, 'e': { x: 1, y: 0 },
      'west': { x: -1, y: 0 }, 'w': { x: -1, y: 0 },
      'up': { x: 0, y: -1 }, 'down': { x: 0, y: 1 },
      'left': { x: -1, y: 0 }, 'right': { x: 1, y: 0 }
    };

    const dir = dirs[direction];
    if (!dir) {
      this.addMessage('Invalid direction.');
      return;
    }

    // Check for fumble when overloaded
    const fumbledItem = this.player.checkFumble();
    if (fumbledItem) {
      this.player.removeItem(fumbledItem);
      this.world.addItem(fumbledItem, this.player.x, this.player.y);
      this.addMessage(`Your pockets are too full! You fumble and drop the ${fumbledItem.name}!`, 'combat');
    }

    const newPos = {
      x: this.player.x + dir.x,
      y: this.player.y + dir.y
    };

    // Check for zone transition
    const transition = this.world.checkZoneTransition(newPos.x, newPos.y);
    if (transition) {
      this.addMessage(`Traveling ${transition.name}...`, 'system');
      this.world.saveZone(this.world.currentZone);
      this.world.initZone(transition.targetZone);
      this.player.x = transition.targetX;
      this.player.y = transition.targetY;
      this.addMessage(`You arrive in a new district.`, 'system');
      this.look();
      return;
    }

    if (this.world.canMoveTo(newPos.x, newPos.y)) {
      this.player.x = newPos.x;
      this.player.y = newPos.y;
      this.addMessage(`You move ${direction}.`);
      this.look();
    } else {
      this.addMessage('You cannot go that way.');
    }
  }

  look(target) {
    if (!target) {
      const tile = this.world.getTile(this.player.x, this.player.y);
      const location = this.world.getLocation(this.player.x, this.player.y);
      
      this.addMessage(`${location.name} [${this.world.currentZone.replace(/_/g, ' ')}]`, 'system');
      this.addMessage(location.description);
      
      const transition = this.world.checkZoneTransition(this.player.x, this.player.y);
      if (transition) {
        this.addMessage(`Exit ${transition.name}`, 'system');
      }
      
      // Look in a 3-tile radius
      const lookRadius = 3;
      const nearbyItems = this.world.items.filter(item => 
        Math.abs(item.x - this.player.x) <= lookRadius && 
        Math.abs(item.y - this.player.y) <= lookRadius
      );
      
      const nearbyNPCs = this.world.npcs.filter(npc => 
        Math.abs(npc.x - this.player.x) <= lookRadius && 
        Math.abs(npc.y - this.player.y) <= lookRadius
      );
      
      const nearbyContainers = this.world.containers.filter(c => 
        Math.abs(c.x - this.player.x) <= lookRadius && 
        Math.abs(c.y - this.player.y) <= lookRadius
      );
      
      const nearbyDoors = this.world.doors.filter(d => 
        Math.abs(d.x - this.player.x) <= lookRadius && 
        Math.abs(d.y - this.player.y) <= lookRadius
      );
      
      const nearbyObjects = this.world.interactiveObjects.filter(o => 
        Math.abs(o.x - this.player.x) <= lookRadius && 
        Math.abs(o.y - this.player.y) <= lookRadius
      );
      
      // Items on current tile
      const itemsHere = nearbyItems.filter(item => item.x === this.player.x && item.y === this.player.y);
      if (itemsHere.length > 0) {
        this.addMessage(`At your feet: ${itemsHere.map(i => i.name).join(', ')}`);
      }
      
      // Nearby items
      const itemsNearby = nearbyItems.filter(item => !(item.x === this.player.x && item.y === this.player.y));
      if (itemsNearby.length > 0) {
        this.addMessage(`Nearby items: ${itemsNearby.map(i => i.name).join(', ')}`);
      }

      // NPCs
      if (nearbyNPCs.length > 0) {
        nearbyNPCs.forEach(npc => {
          const dist = Math.abs(npc.x - this.player.x) + Math.abs(npc.y - this.player.y);
          const proximity = dist === 0 ? 'right here' : dist === 1 ? 'very close' : 'nearby';
          const activity = npc.getCurrentActivity(this.timeSystem);
          this.addMessage(`${npc.name} (${proximity}) - ${activity}`, 'interaction');
        });
      }
      
      // Containers
      nearbyContainers.forEach(c => {
        const dist = Math.abs(c.x - this.player.x) + Math.abs(c.y - this.player.y);
        const proximity = dist === 0 ? 'here' : 'nearby';
        const status = c.opened ? '(opened)' : '(closed)';
        this.addMessage(`${c.name} ${status} (${proximity})`);
      });
      
      // Doors
      nearbyDoors.forEach(d => {
        const dist = Math.abs(d.x - this.player.x) + Math.abs(d.y - this.player.y);
        const proximity = dist === 0 ? 'here' : 'nearby';
        const status = d.open ? '(open)' : '(closed)';
        this.addMessage(`${d.name} ${status} (${proximity})`);
      });
      
      // Objects
      nearbyObjects.forEach(o => {
        const dist = Math.abs(o.x - this.player.x) + Math.abs(o.y - this.player.y);
        const proximity = dist === 0 ? 'here' : 'nearby';
        this.addMessage(`${o.name} (${proximity})`);
      });
    } else {
      const npc = this.world.findNPCNear(this.player.x, this.player.y, target);
      if (npc) {
        this.addMessage(`${npc.name} - ${npc.description}`);
        this.addMessage(`${npc.name} is ${npc.getCurrentActivity(this.timeSystem)}.`);
        if (npc.relationship > 20) {
          this.addMessage(`${npc.name} seems friendly toward you.`, 'interaction');
        } else if (npc.relationship < -20) {
          this.addMessage(`${npc.name} appears hostile.`, 'interaction');
        }
      } else {
        this.addMessage(`You don't see "${target}" here.`);
      }
    }
  }

  take(itemName) {
    // Check ground items
    const items = this.world.getItemsAt(this.player.x, this.player.y);
    const groundItem = items.find(i => i.name.toLowerCase().includes(itemName));
    
    if (groundItem) {
      // Check if it's clothing
      if (groundItem.slot) {
        this.player.addItem(groundItem);
        this.world.removeItem(groundItem);
        this.addMessage(`You pick up the ${groundItem.name}.`);
        return;
      }
      
      // Check pocket capacity
      const newWeight = this.player.getInventoryWeight() + (groundItem.weight || 1);
      if (newWeight > this.player.getPocketCapacity()) {
        this.addMessage(`Your pockets are full! (${newWeight.toFixed(1)}/${this.player.getPocketCapacity()})`, 'combat');
        this.addMessage('Wear clothes with pockets or drop items first.');
        return;
      }
      
      this.world.removeItem(groundItem);
      this.player.addItem(groundItem);
      this.addMessage(`You take the ${groundItem.name}.`);
      return;
    }
    
    // Check container
    const container = this.world.getContainerAt(this.player.x, this.player.y);
    if (container && container.opened) {
      const containerItem = container.contents.find(i => i.name.toLowerCase().includes(itemName));
      if (containerItem) {
        const index = container.contents.indexOf(containerItem);
        container.contents.splice(index, 1);
        this.player.addItem(containerItem);
        this.addMessage(`You take the ${containerItem.name} from the ${container.name}.`);
        return;
      }
    }
    
    this.addMessage(`You don't see "${itemName}" here.`);
  }

  drop(itemName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    
    if (item) {
      this.player.removeItem(item);
      this.world.addItem(item, this.player.x, this.player.y);
      this.addMessage(`You drop the ${item.name}.`);
    } else {
      this.addMessage(`You don't have "${itemName}".`);
    }
  }

  showInventory() {
    const capacity = this.player.getPocketCapacity();
    const weight = this.player.getInventoryWeight();
    
    this.addMessage('=== EQUIPMENT ===', 'system');
    Object.entries(this.player.equipment).forEach(([slot, item]) => {
      if (item) {
        const pockets = item.pockets ? ` (${item.pockets} capacity)` : '';
        this.addMessage(`  ${slot}: ${item.name}${pockets}`);
      } else {
        this.addMessage(`  ${slot}: (empty)`);
      }
    });
    
    this.addMessage(`\n=== POCKETS (${weight.toFixed(1)}/${capacity} weight) ===`, weight > capacity ? 'combat' : 'system');
    if (this.player.inventory.length === 0) {
      this.addMessage('  (empty)');
    } else {
      this.player.inventory.forEach(item => {
        this.addMessage(`  ${item.name} (${item.weight || 1}) - ${item.description}`);
      });
    }
    
    if (this.player.isOverloaded()) {
      this.addMessage('⚠ OVERLOADED! You might drop items while moving!', 'combat');
    }
  }

  talk(npcName) {
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    if (npc) {
      const dialogue = npc.getDialogue(this.timeSystem, this.player);
      this.addMessage(`${npc.name}: "${dialogue}"`, 'interaction');
      npc.rememberInteraction('talk', { time: this.timeSystem.hour });
      if (!npc.hostile) {
        npc.changeRelationship(1);
      }
    } else {
      this.addMessage(`You don't see "${npcName}" nearby.`);
    }
  }

  attack(targetName) {
    const npc = this.world.findNPCNear(this.player.x, this.player.y, targetName);
    if (npc) {
      if (npc.hostile || npc.health < npc.maxHealth) {
        const damage = Math.floor(Math.random() * 10) + 5;
        npc.takeDamage(damage);
        this.addMessage(`You attack ${npc.name} for ${damage} damage!`, 'combat');
        
        if (npc.health <= 0) {
          this.addMessage(`${npc.name} has been defeated!`, 'combat');
          this.world.removeNPC(npc);
          npc.inventory.forEach(item => {
            this.world.addItem(item, this.player.x, this.player.y);
          });
        } else {
          const counterDamage = Math.floor(Math.random() * 8) + 3;
          this.player.takeDamage(counterDamage);
          this.addMessage(`${npc.name} strikes back for ${counterDamage} damage!`, 'combat');
        }
      } else {
        this.addMessage(`${npc.name} doesn't want to fight.`);
      }
    } else {
      this.addMessage(`You don't see "${targetName}" nearby.`);
    }
  }

  use(itemName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    if (item) {
      const result = item.use(this.player, this);
      this.addMessage(result);
      if (item.consumable) {
        this.player.removeItem(item);
      }
    } else {
      this.addMessage(`You don't have "${itemName}".`);
    }
  }

  wait() {
    this.addMessage('Time passes...');
  }

  loot(target) {
    const container = this.world.getContainerAt(this.player.x, this.player.y);
    
    if (container) {
      if (!container.opened) {
        container.opened = true;
        this.addMessage(`You open the ${container.name}.`);
      }
      
      if (container.contents.length === 0) {
        this.addMessage('The container is empty.');
      } else {
        this.addMessage(`The ${container.name} contains:`);
        container.contents.forEach(item => {
          this.addMessage(`  ${item.name} - ${item.description}`);
        });
        this.addMessage('Use "take [item]" to loot items.');
      }
    } else if (target) {
      const npc = this.world.findNPCNear(this.player.x, this.player.y, target);
      if (npc && npc.health <= 0) {
        if (npc.inventory.length === 0) {
          this.addMessage(`${npc.name} has nothing on them.`);
        } else {
          this.addMessage(`You search ${npc.name} and find:`);
          npc.inventory.forEach(item => {
            this.world.addItem(item, this.player.x, this.player.y);
            this.addMessage(`  ${item.name}`);
          });
          npc.inventory = [];
        }
      } else {
        this.addMessage(`You can't loot that.`);
      }
    } else {
      this.addMessage('What do you want to search?');
    }
  }
  
  open(target) {
    const container = this.world.getContainerAt(this.player.x, this.player.y);
    if (container && target.includes(container.type)) {
      if (container.opened) {
        this.addMessage('It\'s already open.');
      } else {
        container.opened = true;
        this.addMessage(`You open the ${container.name}.`);
      }
      return;
    }
    
    const door = this.world.getDoorAt(this.player.x, this.player.y);
    if (door && target.includes('door')) {
      if (door.open) {
        this.addMessage('It\'s already open.');
      } else {
        door.open = true;
        this.addMessage(`You open the ${door.name}.`);
      }
      return;
    }
    
    this.addMessage(`You can't open that.`);
  }
  
  close(target) {
    const door = this.world.getDoorAt(this.player.x, this.player.y);
    if (door && target.includes('door')) {
      if (!door.open) {
        this.addMessage('It\'s already closed.');
      } else {
        door.open = false;
        this.addMessage(`You close the ${door.name}.`);
      }
      return;
    }
    
    this.addMessage(`You can't close that.`);
  }
  
  read(target) {
    const obj = this.world.getInteractiveObjectAt(this.player.x, this.player.y);
    if (obj && obj.type === 'sign' && target.includes('sign')) {
      this.addMessage(`The sign reads: "${obj.text}"`, 'interaction');
    } else {
      this.addMessage(`You can't read that.`);
    }
  }
  
  give(target) {
    const parts = target.split(' to ');
    if (parts.length !== 2) {
      this.addMessage('Usage: give [item] to [npc]');
      return;
    }
    
    const itemName = parts[0].trim();
    const npcName = parts[1].trim();
    
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    
    if (!item) {
      this.addMessage(`You don't have "${itemName}".`);
    } else if (!npc) {
      this.addMessage(`You don't see "${npcName}" nearby.`);
    } else {
      this.player.removeItem(item);
      npc.addItem(item);
      npc.changeRelationship(10);
      this.addMessage(`You give the ${item.name} to ${npc.name}.`);
      this.addMessage(`${npc.name}: "Thank you! How kind of you."`, 'interaction');
      npc.rememberInteraction('gift', { item: item.name });
    }
  }
  
  saveGame() {
    const saveData = {
      player: {
        x: this.player.x,
        y: this.player.y,
        health: this.player.health,
        inventory: this.player.inventory.map(item => ({
          name: item.name,
          description: item.description,
          consumable: item.consumable
        }))
      },
      time: {
        minute: this.timeSystem.minute,
        hour: this.timeSystem.hour,
        day: this.timeSystem.day,
        month: this.timeSystem.month,
        year: this.timeSystem.year,
        weather: this.timeSystem.weather
      },
      world: this.world.serialize()
    };
    
    localStorage.setItem('mudSave', JSON.stringify(saveData));
    this.addMessage('Game saved!', 'system');
  }
  
  loadGame() {
    const saveData = localStorage.getItem('mudSave');
    if (!saveData) {
      this.addMessage('No save file found.', 'system');
      return;
    }
    
    try {
      const data = JSON.parse(saveData);
      
      // Restore player
      this.player.x = data.player.x;
      this.player.y = data.player.y;
      this.player.health = data.player.health;
      this.player.inventory = data.player.inventory.map(itemData =>
        new Item(itemData.name, itemData.description, itemData.consumable)
      );
      
      // Restore time
      this.timeSystem.minute = data.time.minute;
      this.timeSystem.hour = data.time.hour;
      this.timeSystem.day = data.time.day;
      this.timeSystem.month = data.time.month;
      this.timeSystem.year = data.time.year;
      this.timeSystem.weather = data.time.weather;
      
      // Restore world
      this.world.deserialize(data.world);
      
      this.addMessage('Game loaded!', 'system');
    } catch (e) {
      this.addMessage('Error loading save file.', 'system');
    }
  }
  
  wear(itemName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    
    if (!item) {
      this.addMessage(`You don't have "${itemName}".`);
      return;
    }
    
    if (!item.slot) {
      this.addMessage(`You can't wear the ${item.name}.`);
      return;
    }
    
    if (this.player.equipment[item.slot]) {
      this.addMessage(`Remove your ${this.player.equipment[item.slot].name} first.`);
      return;
    }
    
    this.player.removeItem(item);
    const result = this.player.wear(item);
    this.addMessage(result);
  }
  
  removeClothing(slotName) {
    const slot = slotName.toLowerCase();
    if (!this.player.equipment[slot]) {
      this.addMessage(`You're not wearing anything on your ${slot}.`);
      return;
    }
    
    const item = this.player.remove(slot);
    if (item) {
      this.player.addItem(item);
      this.addMessage(`You remove the ${item.name}.`);
      
      if (this.player.isOverloaded()) {
        this.addMessage('Warning: Your remaining pockets cannot hold everything!', 'combat');
      }
    }
  }

  examine(target) {
    if (!target) {
      // Examine the tile under player
      const tileInfo = this.world.examineTile(this.player.x, this.player.y, this.timeSystem);
      this.addMessage(`=== ${tileInfo.name.toUpperCase()} ===`, 'system');
      this.addMessage(tileInfo.description);
      if (tileInfo.harvestable) {
        this.addMessage('You could harvest something from here.', 'interaction');
      }
      if (tileInfo.interactive) {
        this.addMessage('You can interact with this.', 'interaction');
      }
    } else {
      // Examine NPC or item
      const npc = this.world.findNPCNear(this.player.x, this.player.y, target);
      if (npc) {
        this.addMessage(`${npc.name} - ${npc.description}`);
        this.addMessage(`Currently ${npc.getCurrentActivity(this.timeSystem)}.`);
      } else {
        const item = this.player.inventory.find(i => i.name.toLowerCase().includes(target));
        if (item) {
          this.addMessage(`${item.name} - ${item.description}`);
          this.addMessage(`Weight: ${item.weight || 1}`);
        } else {
          this.addMessage(`You don't see "${target}" to examine.`);
        }
      }
    }
  }

  harvest() {
    const season = this.timeSystem.getSeason();
    const result = this.world.harvestTile(this.player.x, this.player.y, season);
    
    this.addMessage(result.message);
    
    if (result.success) {
      const item = new Item(result.item, `Harvested from the environment`, false, 0, 0, 0.2);
      
      // Check pocket capacity
      const newWeight = this.player.getInventoryWeight() + (item.weight || 0.2);
      if (newWeight > this.player.getPocketCapacity()) {
        this.addMessage(`Your pockets are full! The ${item.name} falls to the ground.`, 'combat');
        this.world.addItem(item, this.player.x, this.player.y);
      } else {
        this.player.addItem(item);
        this.addMessage(`Added ${item.name} to inventory.`);
      }
    }
  }

  touch() {
    const tile = this.world.getTile(this.player.x, this.player.y);
    
    if (tile.type === 'fountain') {
      this.addMessage('You touch the water. Holographic memories swirl around you - fragments of conversations, laughter, a proposal...', 'interaction');
    } else if (tile.type === 'bush') {
      this.addMessage('The bush rustles gently in response to your touch, leaves quivering with artificial intelligence.', 'interaction');
    } else if (tile.type === 'tree') {
      this.addMessage('You feel a faint electric tingle from the bio-enhanced bark. The tree hums softly.', 'interaction');
    } else if (tile.type === 'grass') {
      this.addMessage('The grass glows slightly brighter where you touch it, leaving a brief luminescent footprint.', 'interaction');
    } else if (tile.type === 'flowers') {
      this.addMessage('The neon petals pulse with color, cycling through the spectrum in response to your touch.', 'interaction');
    } else if (tile.type === 'water') {
      this.addMessage('Nanobots swarm to your fingertips, analyzing and cleaning. The water ripples with faint magic.', 'interaction');
    } else if (tile.type === 'moss') {
      this.addMessage('The data moss feels cool and slightly buzzing with stored information.', 'interaction');
    } else if (tile.type === 'vine') {
      this.addMessage('The neural vine recoils slightly, then gently wraps around your finger in greeting.', 'interaction');
    } else if (tile.type === 'plaza') {
      this.addMessage('The smart tiles adjust temperature beneath your hand, finding the perfect warmth.', 'interaction');
    } else {
      this.addMessage('Nothing particularly interesting happens.');
    }
  }

  showHelp() {
    this.addMessage('=== COMMANDS ===', 'system');
    this.addMessage('Movement: north/n, south/s, east/e, west/w (or arrow buttons)');
    this.addMessage('Actions: look [target], take [item], drop [item]');
    this.addMessage('Environment: examine/inspect [target], harvest/gather, touch/feel');
    this.addMessage('Clothing: wear [item], remove [slot] (shirt/pants/jacket/shoes)');
    this.addMessage('Interaction: talk [npc], give [item] to [npc]');
    this.addMessage('Combat: attack [npc]');
    this.addMessage('World: open/close [door/chest], loot/search [container]');
    this.addMessage('Items: use [item], read [sign], inventory/inv');
    this.addMessage('System: save, load, wait, help');
  }

  addMessage(text, type = 'normal') {
    this.renderer.addMessage(text, type);
  }
}

const game = new Game();
game.init();