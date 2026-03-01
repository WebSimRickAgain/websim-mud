export class InputHandler {
  constructor(game) {
    this.game = game;
  }

  init() {
    // Button controls
    document.querySelectorAll('#controls button').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        this.handleAction(action);
      });
    });

    // Command input
    const input = document.getElementById('command-input');
    const sendBtn = document.getElementById('send-btn');
    
    sendBtn.addEventListener('click', () => {
      const cmd = input.value.trim();
      if (cmd) {
        this.game.addMessage(`> ${cmd}`, 'system');
        this.game.handleCommand(cmd);
        input.value = '';
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        sendBtn.click();
      }
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (document.activeElement === input) return;
      
      const keyMap = {
        'ArrowUp': 'up', 'w': 'up', 'W': 'up',
        'ArrowDown': 'down', 's': 'down', 'S': 'down',
        'ArrowLeft': 'left', 'a': 'left', 'A': 'left',
        'ArrowRight': 'right', 'd': 'right', 'D': 'right',
        'l': 'look', 'L': 'look',
        'i': 'inventory', 'I': 'inventory'
      };

      const action = keyMap[e.key];
      if (action) {
        e.preventDefault();
        this.handleAction(action);
      }
    });
  }

  handleAction(action) {
    switch(action) {
      case 'up':
        this.game.move('north');
        break;
      case 'down':
        this.game.move('south');
        break;
      case 'left':
        this.game.move('west');
        break;
      case 'right':
        this.game.move('east');
        break;
      case 'look':
        this.game.look();
        break;
      case 'inventory':
        this.game.showInventory();
        break;
      case 'wait':
        this.game.wait();
        break;
      case 'interact':
        this.game.addMessage('Use the command input to interact with things.');
        break;
      case 'help':
        this.game.showHelp();
        break;
    }
  }
}