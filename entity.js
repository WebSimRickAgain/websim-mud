export class NPC {
  constructor(name, x, y, description, schedule) {
    this.name = name;
    this.x = x;
    this.y = y;
    this.description = description;
    this.schedule = schedule;
    this.inventory = [];
    this.health = 50;
    this.maxHealth = 50;
    this.hostile = false;
    this.homeX = x;
    this.homeY = y;
  }

  update(timeSystem, world, player) {
    // Simple movement based on time
    const timeOfDay = timeSystem.getTimeOfDay();
    
    if (timeOfDay === 'night' && !this.hostile) {
      // Return home at night
      if (this.x !== this.homeX) this.x += this.x < this.homeX ? 1 : -1;
      if (this.y !== this.homeY) this.y += this.y < this.homeY ? 1 : -1;
    } else if (this.hostile) {
      // Bandits chase player if nearby
      const dist = Math.abs(this.x - player.x) + Math.abs(this.y - player.y);
      if (dist < 10 && Math.random() < 0.3) {
        if (this.x < player.x && world.canMoveTo(this.x + 1, this.y)) this.x++;
        else if (this.x > player.x && world.canMoveTo(this.x - 1, this.y)) this.x--;
        else if (this.y < player.y && world.canMoveTo(this.x, this.y + 1)) this.y++;
        else if (this.y > player.y && world.canMoveTo(this.x, this.y - 1)) this.y--;
      }
    } else {
      // Random wandering during day
      if (Math.random() < 0.1) {
        const dx = Math.floor(Math.random() * 3) - 1;
        const dy = Math.floor(Math.random() * 3) - 1;
        const newX = this.x + dx;
        const newY = this.y + dy;
        
        // Stay near home
        if (Math.abs(newX - this.homeX) <= 3 && 
            Math.abs(newY - this.homeY) <= 3 &&
            world.canMoveTo(newX, newY)) {
          this.x = newX;
          this.y = newY;
        }
      }
    }
  }

  getCurrentActivity(timeSystem) {
    return this.schedule[timeSystem.getTimeOfDay()] || 'doing something';
  }

  getDialogue(timeSystem, player) {
    const timeOfDay = timeSystem.getTimeOfDay();
    const weather = timeSystem.weather;
    
    const greetings = {
      morning: 'Good morning!',
      afternoon: 'Good afternoon!',
      evening: 'Good evening!',
      night: 'Shouldn\'t you be asleep?'
    };
    
    const weatherComments = {
      raining: 'Terrible weather we\'re having.',
      snowing: 'Cold enough for you?',
      clear: 'Beautiful day, isn\'t it?'
    };
    
    if (this.hostile) {
      return 'Your coin or your life!';
    }
    
    const greeting = greetings[timeOfDay];
    const weatherComment = weatherComments[weather] || '';
    
    return `${greeting} ${weatherComment}`.trim();
  }

  addItem(item) {
    this.inventory.push(item);
  }

  takeDamage(amount) {
    this.health -= amount;
    if (this.health < 0) this.health = 0;
  }
}