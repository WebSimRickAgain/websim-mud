export class Item {
  constructor(name, description, consumable, x = 0, y = 0, weight = 1) {
    this.name = name;
    this.description = description;
    this.consumable = consumable;
    this.x = x;
    this.y = y;
    this.weight = weight;
  }

  use(player, game) {
    if (this.name.includes('Nano-Heal')) {
      player.heal(20);
      return 'Nanobots repair your injuries. (+20 HP)';
    } else if (this.name.includes('Energy') || this.name.includes('Pastry')) {
      player.heal(10);
      return 'You consume it and feel energized. (+10 HP)';
    } else if (this.name.includes('Cutter') || this.name.includes('Multitool')) {
      return 'A useful tool. It hums with power.';
    } else if (this.name.includes('Pendant') || this.name.includes('Amulet')) {
      return 'The pendant pulses with strange energy in your hand.';
    } else if (this.name.includes('Espresso')) {
      player.heal(5);
      return 'The caffeine hits instantly! (+5 HP, +Speed... for now)';
    }
    return `You use the ${this.name}.`;
  }
}