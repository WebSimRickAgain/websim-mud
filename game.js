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
    const original = cmd.trim();
    const lower = original.toLowerCase();
    
    // Parse command with prepositions
    const parsed = this.parseCommand(lower);
    
    switch(parsed.action) {
      // Movement
      case 'go':
      case 'move':
      case 'walk':
      case 'run':
      case 'travel':
        if (parsed.target) this.move(parsed.target);
        break;
      case 'enter':
        this.enter();
        break;
      case 'exit':
      case 'leave':
        this.exit();
        break;
      case 'north': case 'n': this.move('north'); break;
      case 'south': case 's': this.move('south'); break;
      case 'east': case 'e': this.move('east'); break;
      case 'west': case 'w': this.move('west'); break;
      
      // Observation
      case 'look':
      case 'l':
        this.look(parsed.target);
        break;
      case 'examine':
      case 'inspect':
      case 'x':
        this.examine(parsed.target);
        break;
      case 'search':
        this.search(parsed.target);
        break;
      case 'listen':
        this.listen();
        break;
      case 'smell':
      case 'sniff':
        this.smell();
        break;
      
      // Manipulation
      case 'take':
      case 'get':
      case 'grab':
      case 'pick':
      case 'pickup':
        if (parsed.preposition === 'from' && parsed.object) {
          this.takeFrom(parsed.target, parsed.object);
        } else if (parsed.target === 'all') {
          this.takeAll();
        } else if (parsed.target) {
          this.take(parsed.target);
        }
        break;
      case 'drop':
      case 'discard':
        if (parsed.target === 'all') {
          this.dropAll();
        } else if (parsed.target) {
          this.drop(parsed.target);
        }
        break;
      case 'put':
      case 'place':
        if (parsed.preposition === 'in' || parsed.preposition === 'into') {
          this.putIn(parsed.target, parsed.object);
        } else if (parsed.preposition === 'on') {
          this.putOn(parsed.target, parsed.object);
        } else {
          this.drop(parsed.target);
        }
        break;
      case 'open':
        this.open(parsed.target);
        break;
      case 'close':
      case 'shut':
        this.close(parsed.target);
        break;
      
      // Interaction
      case 'talk':
      case 'speak':
        if (parsed.preposition === 'to' || parsed.preposition === 'with') {
          this.talk(parsed.object || parsed.target);
        } else {
          this.talk(parsed.target);
        }
        break;
      case 'ask':
        if (parsed.object) {
          this.ask(parsed.target, parsed.object);
        } else {
          this.addMessage('Ask whom about what? (ask [person] about [topic])');
        }
        break;
      case 'tell':
        if (parsed.object) {
          this.tell(parsed.target, parsed.object);
        } else {
          this.addMessage('Tell whom about what? (tell [person] about [topic])');
        }
        break;
      case 'give':
      case 'offer':
        if (parsed.preposition === 'to' && parsed.object) {
          this.give(`${parsed.target} to ${parsed.object}`);
        } else {
          this.give(parsed.target);
        }
        break;
      case 'show':
        if (parsed.preposition === 'to' && parsed.object) {
          this.show(parsed.target, parsed.object);
        } else {
          this.addMessage('Show what to whom? (show [item] to [person])');
        }
        break;
      case 'greet':
      case 'wave':
      case 'hello':
      case 'hi':
        this.greet(parsed.target);
        break;
      
      // Items
      case 'use':
      case 'activate':
        if (parsed.preposition === 'on' && parsed.object) {
          this.useOn(parsed.target, parsed.object);
        } else {
          this.use(parsed.target);
        }
        break;
      case 'read':
        this.read(parsed.target);
        break;
      case 'drink':
      case 'sip':
        this.drink(parsed.target);
        break;
      case 'eat':
        this.eat(parsed.target);
        break;
      case 'wear':
      case 'equip':
      case 'don':
        this.wear(parsed.target);
        break;
      case 'remove':
      case 'unequip':
      case 'doff':
      case 'takeoff':
        this.removeClothing(parsed.target);
        break;
      
      // Environment
      case 'harvest':
      case 'gather':
      case 'collect':
        this.harvest();
        break;
      case 'touch':
      case 'feel':
        this.touch(parsed.target);
        break;
      case 'sit':
      case 'rest':
        this.sit();
        break;
      
      // Combat
      case 'attack':
      case 'kill':
      case 'hit':
      case 'fight':
      case 'strike':
        if (parsed.preposition === 'with' && parsed.object) {
          this.attackWith(parsed.target, parsed.object);
        } else {
          this.attack(parsed.target);
        }
        break;
      
      // Inventory
      case 'inventory':
      case 'inv':
      case 'i':
        this.showInventory();
        break;
      case 'loot':
        this.loot(parsed.target);
        break;
      
      // System
      case 'wait':
      case 'z':
        this.wait();
        break;
      case 'save':
        this.saveGame();
        break;
      case 'load':
        this.loadGame();
        break;
      case 'help':
      case '?':
      case 'commands':
        this.showHelp();
        break;
      case 'time':
        this.showTime();
        break;
      case 'status':
      case 'stats':
        this.showStatus();
        break;
      
      default:
        this.addMessage('Unknown command. Type "help" for available commands.');
    }
  }
  
  parseCommand(cmd) {
    // Handle multi-word commands with prepositions
    const prepositions = ['at', 'to', 'from', 'in', 'into', 'on', 'with', 'about', 'for'];
    
    // Remove articles for cleaner parsing
    cmd = cmd.replace(/\b(the|a|an)\b/g, '').replace(/\s+/g, ' ').trim();
    
    const words = cmd.split(' ');
    let action = words[0];
    
    // Handle two-word actions
    if (words.length > 1 && ['pick', 'take', 'look'].includes(words[0])) {
      if (words[1] === 'up' && words[0] === 'pick') {
        action = 'pickup';
        words.splice(1, 1);
      } else if (words[1] === 'off' && words[0] === 'take') {
        action = 'takeoff';
        words.splice(1, 1);
      } else if (words[1] === 'at' && words[0] === 'look') {
        action = 'look';
        words.splice(1, 1);
      }
    }
    
    let target = '';
    let preposition = '';
    let object = '';
    
    // Find preposition
    let prepIndex = -1;
    for (let i = 1; i < words.length; i++) {
      if (prepositions.includes(words[i])) {
        prepIndex = i;
        preposition = words[i];
        break;
      }
    }
    
    if (prepIndex > 0) {
      target = words.slice(1, prepIndex).join(' ');
      object = words.slice(prepIndex + 1).join(' ');
    } else {
      target = words.slice(1).join(' ');
    }
    
    return { action, target, preposition, object };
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

  touch(target) {
    if (target) {
      const npc = this.world.findNPCNear(this.player.x, this.player.y, target);
      if (npc) {
        this.addMessage(`You shouldn't touch ${npc.name} without permission.`);
        return;
      }
      this.addMessage(`You can't touch that from here.`);
      return;
    }
    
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
  
  listen() {
    const tile = this.world.getTile(this.player.x, this.player.y);
    const nearbyNPCs = this.world.npcs.filter(npc => 
      Math.abs(npc.x - this.player.x) <= 3 && 
      Math.abs(npc.y - this.player.y) <= 3
    );
    
    const sounds = [];
    
    if (nearbyNPCs.length > 0) {
      sounds.push('voices murmuring nearby');
    }
    
    if (tile.type === 'fountain') {
      sounds.push('water splashing gently');
    } else if (tile.type === 'water') {
      sounds.push('water flowing through the canal');
    } else if (tile.type === 'street') {
      sounds.push('occasional vehicles passing');
    } else if (tile.type === 'tree' || tile.type === 'bush') {
      sounds.push('leaves rustling in the breeze');
    }
    
    const weather = this.timeSystem.weather;
    if (weather.includes('rain')) {
      sounds.push('rain pattering on surfaces');
    } else if (weather.includes('wind')) {
      sounds.push('wind whistling through the city');
    }
    
    if (sounds.length > 0) {
      this.addMessage(`You hear: ${sounds.join(', ')}.`, 'interaction');
    } else {
      this.addMessage('The city hums with distant ambient noise.');
    }
  }
  
  smell() {
    const tile = this.world.getTile(this.player.x, this.player.y);
    const location = this.world.getLocation(this.player.x, this.player.y);
    
    if (location.name.includes('Café') || location.name.includes('Coffee')) {
      this.addMessage('The rich aroma of freshly brewed coffee fills the air.', 'interaction');
    } else if (tile.type === 'flowers') {
      this.addMessage('A sweet, slightly electric scent emanates from the neon flora.', 'interaction');
    } else if (tile.type === 'tree' || tile.type === 'grass') {
      this.addMessage('The smell of nature mixed with ozone and city air.', 'interaction');
    } else if (tile.type === 'water') {
      this.addMessage('The water smells clean with a faint metallic hint from the nanobots.', 'interaction');
    } else if (tile.type === 'street') {
      this.addMessage('Urban smells: exhaust, food vendors, and synthetic materials.', 'interaction');
    } else {
      this.addMessage('You smell the typical scents of the modern city.');
    }
  }
  
  search(target) {
    if (target) {
      this.loot(target);
    } else {
      // Search current location
      const items = this.world.getItemsAt(this.player.x, this.player.y);
      const container = this.world.getContainerAt(this.player.x, this.player.y);
      
      if (items.length > 0) {
        this.addMessage(`You find: ${items.map(i => i.name).join(', ')}`);
      } else if (container) {
        this.loot();
      } else {
        this.addMessage('You find nothing of interest.');
      }
    }
  }
  
  takeFrom(itemName, containerName) {
    const container = this.world.getContainerAt(this.player.x, this.player.y);
    if (!container || !container.name.toLowerCase().includes(containerName)) {
      this.addMessage(`You don't see a ${containerName} here.`);
      return;
    }
    
    if (!container.opened) {
      this.addMessage(`The ${container.name} is closed.`);
      return;
    }
    
    const item = container.contents.find(i => i.name.toLowerCase().includes(itemName));
    if (item) {
      const index = container.contents.indexOf(item);
      container.contents.splice(index, 1);
      this.player.addItem(item);
      this.addMessage(`You take the ${item.name} from the ${container.name}.`);
    } else {
      this.addMessage(`There's no ${itemName} in the ${container.name}.`);
    }
  }
  
  takeAll() {
    const items = this.world.getItemsAt(this.player.x, this.player.y);
    if (items.length === 0) {
      this.addMessage('There\'s nothing to take here.');
      return;
    }
    
    let taken = 0;
    items.forEach(item => {
      const newWeight = this.player.getInventoryWeight() + (item.weight || 1);
      if (newWeight <= this.player.getPocketCapacity()) {
        this.world.removeItem(item);
        this.player.addItem(item);
        taken++;
      }
    });
    
    if (taken > 0) {
      this.addMessage(`You take ${taken} item(s).`);
    } else {
      this.addMessage('Your pockets are too full!');
    }
  }
  
  dropAll() {
    if (this.player.inventory.length === 0) {
      this.addMessage('You have nothing to drop.');
      return;
    }
    
    const count = this.player.inventory.length;
    while (this.player.inventory.length > 0) {
      const item = this.player.inventory[0];
      this.player.removeItem(item);
      this.world.addItem(item, this.player.x, this.player.y);
    }
    
    this.addMessage(`You drop ${count} item(s).`);
  }
  
  putIn(itemName, containerName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    if (!item) {
      this.addMessage(`You don't have "${itemName}".`);
      return;
    }
    
    const container = this.world.getContainerAt(this.player.x, this.player.y);
    if (!container || !container.name.toLowerCase().includes(containerName)) {
      this.addMessage(`You don't see a ${containerName} here.`);
      return;
    }
    
    if (!container.opened) {
      this.addMessage(`The ${container.name} is closed.`);
      return;
    }
    
    this.player.removeItem(item);
    container.contents.push(item);
    this.addMessage(`You put the ${item.name} in the ${container.name}.`);
  }
  
  putOn(itemName, target) {
    this.addMessage(`You can't put things on that.`);
  }
  
  ask(npcName, topic) {
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    if (!npc) {
      this.addMessage(`You don't see "${npcName}" nearby.`);
      return;
    }
    
    this.addMessage(`You ask ${npc.name} about ${topic}.`, 'interaction');
    
    // Context-aware responses
    if (topic.includes('time') || topic.includes('hour')) {
      this.addMessage(`${npc.name}: "It's ${this.timeSystem.getTimeString()}."`, 'interaction');
    } else if (topic.includes('weather')) {
      this.addMessage(`${npc.name}: "Looks like ${this.timeSystem.weather} to me."`, 'interaction');
    } else if (topic.includes('location') || topic.includes('where')) {
      const loc = this.world.getLocation(this.player.x, this.player.y);
      this.addMessage(`${npc.name}: "This is ${loc.name}."`, 'interaction');
    } else if (topic.includes('job') || topic.includes('work')) {
      this.addMessage(`${npc.name}: "I'm ${npc.getCurrentActivity(this.timeSystem)}."`, 'interaction');
    } else {
      this.addMessage(`${npc.name}: "I don't know much about that."`, 'interaction');
    }
    
    npc.rememberInteraction('ask', { topic });
    npc.changeRelationship(2);
  }
  
  tell(npcName, topic) {
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    if (!npc) {
      this.addMessage(`You don't see "${npcName}" nearby.`);
      return;
    }
    
    this.addMessage(`You tell ${npc.name} about ${topic}.`, 'interaction');
    this.addMessage(`${npc.name}: "Interesting, thanks for telling me."`, 'interaction');
    npc.rememberInteraction('told', { topic });
    npc.changeRelationship(1);
  }
  
  show(itemName, npcName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    if (!item) {
      this.addMessage(`You don't have "${itemName}".`);
      return;
    }
    
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    if (!npc) {
      this.addMessage(`You don't see "${npcName}" nearby.`);
      return;
    }
    
    this.addMessage(`You show the ${item.name} to ${npc.name}.`, 'interaction');
    this.addMessage(`${npc.name}: "That's quite something!"`, 'interaction');
    npc.rememberInteraction('shown', { item: item.name });
    npc.changeRelationship(1);
  }
  
  greet(npcName) {
    if (!npcName) {
      const nearbyNPCs = this.world.npcs.filter(npc => 
        Math.abs(npc.x - this.player.x) <= 3 && 
        Math.abs(npc.y - this.player.y) <= 3
      );
      
      if (nearbyNPCs.length === 0) {
        this.addMessage('There\'s no one nearby to greet.');
        return;
      }
      
      nearbyNPCs.forEach(npc => {
        const greeting = npc.getTimeGreeting(this.timeSystem.getTimeOfDay());
        this.addMessage(`${npc.name}: "${greeting}!"`, 'interaction');
        npc.changeRelationship(1);
      });
    } else {
      const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
      if (npc) {
        const greeting = npc.getTimeGreeting(this.timeSystem.getTimeOfDay());
        this.addMessage(`${npc.name}: "${greeting}!"`, 'interaction');
        npc.changeRelationship(1);
      } else {
        this.addMessage(`You don't see "${npcName}" nearby.`);
      }
    }
  }
  
  useOn(itemName, targetName) {
    const item = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    if (!item) {
      this.addMessage(`You don't have "${itemName}".`);
      return;
    }
    
    const npc = this.world.findNPCNear(this.player.x, this.player.y, targetName);
    if (npc) {
      this.addMessage(`You use the ${item.name} on ${npc.name}.`);
      
      if (item.name.includes('Heal') && npc.health < npc.maxHealth) {
        npc.health = Math.min(npc.maxHealth, npc.health + 20);
        this.addMessage(`${npc.name} is healed!`, 'interaction');
        npc.changeRelationship(15);
        if (item.consumable) this.player.removeItem(item);
      } else {
        this.addMessage(`Nothing happens.`);
      }
    } else {
      this.addMessage(`You can't use that on "${targetName}".`);
    }
  }
  
  drink(itemName) {
    if (!itemName) {
      const tile = this.world.getTile(this.player.x, this.player.y);
      if (tile.type === 'water') {
        this.addMessage('You drink from the canal. The nanobots taste... clean?', 'interaction');
        this.player.heal(5);
      } else if (tile.type === 'fountain') {
        this.addMessage('You sip from the fountain. Refreshing!', 'interaction');
        this.player.heal(3);
      } else {
        this.addMessage('There\'s nothing to drink here.');
      }
      return;
    }
    
    const item = this.player.inventory.find(i => 
      i.name.toLowerCase().includes(itemName) && 
      (i.name.includes('Drink') || i.name.includes('Espresso') || i.name.includes('Water'))
    );
    
    if (item) {
      this.use(item.name);
    } else {
      this.addMessage(`You can't drink the ${itemName}.`);
    }
  }
  
  eat(itemName) {
    const item = this.player.inventory.find(i => 
      i.name.toLowerCase().includes(itemName) && 
      (i.name.includes('Bar') || i.name.includes('Pastry') || i.name.includes('Food'))
    );
    
    if (item) {
      this.use(item.name);
    } else {
      this.addMessage(`You can't eat that.`);
    }
  }
  
  attackWith(targetName, itemName) {
    const weapon = this.player.inventory.find(i => i.name.toLowerCase().includes(itemName));
    if (!weapon) {
      this.addMessage(`You don't have "${itemName}".`);
      return;
    }
    
    this.addMessage(`You attack with the ${weapon.name}!`, 'combat');
    this.attack(targetName);
  }
  
  sit() {
    const obj = this.world.getInteractiveObjectAt(this.player.x, this.player.y);
    if (obj && obj.type === 'bench') {
      this.addMessage('You sit on the bench and rest for a moment.', 'interaction');
      this.player.heal(5);
      this.wait();
    } else {
      this.addMessage('You sit on the ground for a moment.');
      this.wait();
    }
  }
  
  enter() {
    const door = this.world.getDoorAt(this.player.x, this.player.y);
    if (door) {
      if (!door.open) {
        this.addMessage('The door is closed. Try opening it first.');
      } else {
        this.addMessage(`You enter through the ${door.name}.`);
      }
    } else {
      this.addMessage('There\'s no entrance here.');
    }
  }
  
  exit() {
    this.addMessage('You look for an exit...');
    const transition = this.world.checkZoneTransition(this.player.x, this.player.y);
    if (transition) {
      this.addMessage(`You can ${transition.name}.`);
    } else {
      this.addMessage('No obvious exits nearby.');
    }
  }
  
  showTime() {
    this.addMessage(this.timeSystem.getFullDescription(), 'system');
  }
  
  showStatus() {
    this.addMessage('=== STATUS ===', 'system');
    this.addMessage(`Health: ${this.player.health}/${this.player.maxHealth}`);
    this.addMessage(`Location: ${this.world.getLocation(this.player.x, this.player.y).name}`);
    this.addMessage(`Zone: ${this.world.currentZone.replace(/_/g, ' ')}`);
    this.addMessage(`Carrying: ${this.player.getInventoryWeight().toFixed(1)}/${this.player.getPocketCapacity()} weight`);
  }

  showHelp() {
    this.addMessage('=== COMMANDS ===', 'system');
    this.addMessage('MOVEMENT: n/s/e/w, go [dir], enter, exit');
    this.addMessage('LOOK: look, look at [thing], examine [thing], search');
    this.addMessage('SENSES: listen, smell, touch [thing]');
    this.addMessage('ITEMS: take [item], take all, drop [item], put [item] in [container]');
    this.addMessage('         use [item], use [item] on [target], eat/drink [item]');
    this.addMessage('CLOTHING: wear [item], remove [slot], inventory/inv');
    this.addMessage('PEOPLE: talk to [npc], ask [npc] about [topic], tell [npc] about [topic]');
    this.addMessage('        give [item] to [npc], show [item] to [npc], greet [npc]');
    this.addMessage('CONTAINERS: open/close [thing], loot [thing], take [item] from [container]');
    this.addMessage('COMBAT: attack [npc], attack [npc] with [item]');
    this.addMessage('ENVIRONMENT: harvest, sit/rest, read [sign]');
    this.addMessage('SYSTEM: save, load, wait, time, status, help');
  }

  addMessage(text, type = 'normal') {
    this.renderer.addMessage(text, type);
  }
}

const game = new Game();
game.init();