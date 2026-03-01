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
    this.relationship = 0; // -100 to 100
    this.memory = []; // Remember interactions
    this.timesSpokenTo = 0;
    this.lastInteractionTime = null;
    this.knowsPlayer = false;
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
    this.timesSpokenTo++;
    this.lastInteractionTime = { hour: timeSystem.hour, day: timeSystem.day };
    this.knowsPlayer = true;
    
    const timeOfDay = timeSystem.getTimeOfDay();
    const weather = timeSystem.weather;
    
    if (this.hostile) {
      if (this.health < this.maxHealth * 0.5) {
        return 'Please, mercy!';
      }
      return 'Your coin or your life!';
    }
    
    // Relationship-based greetings
    let greeting = '';
    if (this.relationship > 50) {
      greeting = `${this.getTimeGreeting(timeOfDay)}, dear friend! `;
    } else if (this.relationship > 20) {
      greeting = `${this.getTimeGreeting(timeOfDay)}! Good to see you. `;
    } else if (this.relationship < -20) {
      greeting = `What do you want? `;
    } else if (this.timesSpokenTo === 1) {
      greeting = `${this.getTimeGreeting(timeOfDay)}! I don't believe we've met. `;
    } else {
      greeting = `${this.getTimeGreeting(timeOfDay)}. `;
    }
    
    // Context-aware responses
    const responses = [];
    
    // Weather commentary
    if (weather.includes('rain')) {
      responses.push('This rain is relentless.');
    } else if (weather.includes('snow')) {
      responses.push('Bitter cold today.');
    } else if (weather === 'clear') {
      responses.push('Lovely weather, isn\'t it?');
    }
    
    // Time-based comments
    if (timeOfDay === 'night' && this.schedule.night !== 'making night rounds') {
      responses.push('I should be getting home soon.');
    } else if (timeOfDay === 'morning') {
      responses.push('Early start today.');
    }
    
    // Activity-based
    const activity = this.getCurrentActivity(timeSystem);
    responses.push(`I'm ${activity}.`);
    
    // Random additional context
    if (Math.random() < 0.3 && this.relationship > 0) {
      const extras = [
        'Business has been slow lately.',
        'Have you heard the news from the capital?',
        'Strange times we live in.',
        'The roads aren\'t as safe as they used to be.'
      ];
      responses.push(extras[Math.floor(Math.random() * extras.length)]);
    }
    
    return greeting + responses.join(' ');
  }
  
  getTimeGreeting(timeOfDay) {
    const greetings = {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
      night: 'Up late'
    };
    return greetings[timeOfDay] || 'Hello';
  }
  
  rememberInteraction(type, details) {
    this.memory.push({
      type,
      details,
      timestamp: Date.now()
    });
    if (this.memory.length > 10) {
      this.memory.shift();
    }
  }
  
  changeRelationship(amount) {
    this.relationship += amount;
    this.relationship = Math.max(-100, Math.min(100, this.relationship));
  }

  addItem(item) {
    this.inventory.push(item);
  }

  takeDamage(amount) {
    this.health -= amount;
    if (this.health < 0) this.health = 0;
  }
}