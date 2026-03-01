export class Renderer {
  constructor() {
    this.worldView = null;
    this.infoBar = null;
    this.messageLog = null;
    this.messages = [];
    this.maxMessages = 50;
  }

  init() {
    this.worldView = document.getElementById('world-view');
    this.infoBar = document.getElementById('info-bar');
    this.messageLog = document.getElementById('message-log');
  }

  render(world, player, timeSystem) {
    this.renderWorld(world, player, timeSystem);
    this.renderInfo(player, timeSystem);
  }

  renderWorld(world, player, timeSystem) {
    const viewWidth = window.innerWidth < 768 ? 40 : 60;
    const viewHeight = window.innerWidth < 768 ? 20 : 30;
    
    const startX = Math.max(0, Math.min(player.x - Math.floor(viewWidth / 2), world.width - viewWidth));
    const startY = Math.max(0, Math.min(player.y - Math.floor(viewHeight / 2), world.height - viewHeight));
    
    let output = '';
    
    for (let y = startY; y < startY + viewHeight; y++) {
      for (let x = startX; x < startX + viewWidth; x++) {
        if (x === player.x && y === player.y) {
          output += '@';
        } else {
          const npc = world.npcs.find(n => n.x === x && n.y === y);
          if (npc) {
            output += npc.hostile ? 'B' : 'N';
          } else {
            const container = world.getContainerAt(x, y);
            if (container) {
              const chars = { chest: '⌂', barrel: 'Ω', crate: '□' };
              output += chars[container.type] || 'C';
            } else {
              const door = world.getDoorAt(x, y);
              if (door) {
                output += door.open ? '/' : '+';
              } else {
                const obj = world.getInteractiveObjectAt(x, y);
                if (obj) {
                  const chars = { sign: '†', bench: '▬' };
                  output += chars[obj.type] || '?';
                } else {
                  const item = world.items.find(i => i.x === x && i.y === y);
                  if (item) {
                    output += 'i';
                  } else {
                    const tile = world.getTile(x, y);
                    let char = tile.char;
                    
                    // Use seasonal appearance
                    const season = timeSystem.getSeason();
                    if (tile.properties && tile.properties.seasonal) {
                      char = world.getSeasonalTileChar(tile, season);
                    }
                    
                    // Modify display based on time/weather
                    if (timeSystem.isDark()) {
                      if (Math.abs(x - player.x) > 5 || Math.abs(y - player.y) > 5) {
                        char = ' ';
                      } else if ((tile.type === 'flowers' || tile.type === 'grass') && Math.abs(x - player.x) <= 3 && Math.abs(y - player.y) <= 3) {
                        // Bioluminescent plants glow at night when nearby
                        char = char;
                      }
                    }
                    output += char;
                  }
                }
              }
            }
          }
        }
      }
      output += '\n';
    }
    
    this.worldView.textContent = output;
  }

  renderInfo(player, timeSystem) {
    const healthBar = '█'.repeat(Math.floor(player.health / 5)) + 
                     '░'.repeat(20 - Math.floor(player.health / 5));
    const info = `HP: ${healthBar} ${player.health}/${player.maxHealth} | ` +
                `${timeSystem.getFullDescription()}`;
    this.infoBar.textContent = info;
  }

  addMessage(text, type = 'normal') {
    this.messages.push({ text, type });
    if (this.messages.length > this.maxMessages) {
      this.messages.shift();
    }
    this.updateMessageLog();
  }

  updateMessageLog() {
    this.messageLog.innerHTML = this.messages
      .map(msg => `<div class="msg msg-${msg.type}">${msg.text}</div>`)
      .join('');
    this.messageLog.scrollTop = this.messageLog.scrollHeight;
  }
}