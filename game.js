import { World } from './world.js';
import { TimeSystem } from './time.js';
import { Player } from './player.js';
import { Renderer } from './renderer.js';
import { InputHandler } from './input.js';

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

    const newPos = {
      x: this.player.x + dir.x,
      y: this.player.y + dir.y
    };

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
      
      this.addMessage(`${location.name}`, 'system');
      this.addMessage(location.description);
      
      const items = this.world.getItemsAt(this.player.x, this.player.y);
      if (items.length > 0) {
        this.addMessage(`You see: ${items.map(i => i.name).join(', ')}`);
      }

      const npcs = this.world.getNPCsAt(this.player.x, this.player.y);
      if (npcs.length > 0) {
        this.addMessage(`Present: ${npcs.map(n => n.name).join(', ')}`, 'interaction');
      }
    } else {
      const npc = this.world.findNPCNear(this.player.x, this.player.y, target);
      if (npc) {
        this.addMessage(`${npc.name} - ${npc.description}`);
        this.addMessage(`${npc.name} is ${npc.getCurrentActivity(this.timeSystem)}.`);
      } else {
        this.addMessage(`You don't see "${target}" here.`);
      }
    }
  }

  take(itemName) {
    const items = this.world.getItemsAt(this.player.x, this.player.y);
    const item = items.find(i => i.name.toLowerCase().includes(itemName));
    
    if (item) {
      this.world.removeItem(item);
      this.player.addItem(item);
      this.addMessage(`You take the ${item.name}.`);
    } else {
      this.addMessage(`You don't see "${itemName}" here.`);
    }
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
    if (this.player.inventory.length === 0) {
      this.addMessage('Your inventory is empty.');
    } else {
      this.addMessage('You are carrying:');
      this.player.inventory.forEach(item => {
        this.addMessage(`  ${item.name} - ${item.description}`);
      });
    }
  }

  talk(npcName) {
    const npc = this.world.findNPCNear(this.player.x, this.player.y, npcName);
    if (npc) {
      const dialogue = npc.getDialogue(this.timeSystem, this.player);
      this.addMessage(`${npc.name}: "${dialogue}"`, 'interaction');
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

  showHelp() {
    this.addMessage('=== COMMANDS ===', 'system');
    this.addMessage('Movement: north/n, south/s, east/e, west/w (or arrow buttons)');
    this.addMessage('Actions: look [target], take [item], drop [item]');
    this.addMessage('Interaction: talk [npc], attack [npc], use [item]');
    this.addMessage('Info: inventory/inv, wait, help');
  }

  addMessage(text, type = 'normal') {
    this.renderer.addMessage(text, type);
  }
}

const game = new Game();
game.init();