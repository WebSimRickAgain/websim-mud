export class TimeSystem {
  constructor() {
    this.minute = 0;
    this.hour = 8; // Start at 8 AM
    this.day = 1;
    this.month = 3; // Spring
    this.year = 1;
    
    this.monthNames = [
      'Deepwinter', 'Latewinter', 'Thawing',
      'Sprouting', 'Blooming', 'Summertide',
      'Highsun', 'Harvest', 'Leaffall',
      'Fading', 'Coldening', 'Deepfreeze'
    ];
    
    this.weather = this.generateWeather();
  }

  update() {
    this.minute += 5;
    
    if (this.minute >= 60) {
      this.minute = 0;
      this.hour++;
      
      if (this.hour >= 24) {
        this.hour = 0;
        this.day++;
        this.weather = this.generateWeather();
        
        if (this.day > 30) {
          this.day = 1;
          this.month++;
          
          if (this.month > 11) {
            this.month = 0;
            this.year++;
          }
        }
      }
    }
  }

  generateWeather() {
    const season = this.getSeason();
    const rand = Math.random();
    
    const weatherBySeasons = {
      winter: ['snowing', 'snowing', 'clear and cold', 'overcast'],
      spring: ['raining', 'clear', 'clear', 'cloudy'],
      summer: ['clear', 'clear', 'clear', 'hot and humid'],
      autumn: ['foggy', 'clear', 'raining', 'windy']
    };
    
    const options = weatherBySeasons[season];
    return options[Math.floor(rand * options.length)];
  }

  getSeason() {
    if (this.month <= 2) return 'winter';
    if (this.month <= 5) return 'spring';
    if (this.month <= 8) return 'summer';
    return 'autumn';
  }

  getTimeOfDay() {
    if (this.hour >= 5 && this.hour < 12) return 'morning';
    if (this.hour >= 12 && this.hour < 17) return 'afternoon';
    if (this.hour >= 17 && this.hour < 21) return 'evening';
    return 'night';
  }

  isDark() {
    return this.hour < 6 || this.hour >= 20;
  }

  getTimeString() {
    const period = this.hour >= 12 ? 'PM' : 'AM';
    const displayHour = this.hour % 12 || 12;
    return `${displayHour}:${this.minute.toString().padStart(2, '0')} ${period}`;
  }

  getDateString() {
    return `${this.monthNames[this.month]} ${this.day}, Year ${this.year}`;
  }

  getFullDescription() {
    return `${this.getTimeString()} - ${this.getDateString()} - ${this.weather}`;
  }
}